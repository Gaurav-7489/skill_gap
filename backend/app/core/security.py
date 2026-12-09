import hashlib
import secrets
import time
from datetime import timedelta

import jwt
from argon2 import PasswordHasher, exceptions
from fastapi import HTTPException, Request, Response
from sqlalchemy import delete, select, update
from sqlalchemy.dialects.postgresql import insert as pg_insert
from sqlalchemy.dialects.sqlite import insert as sqlite_insert
from sqlalchemy.orm import Session

from app.core.config import settings
from app.models.entities import RateLimit, RefreshToken, User, utcnow

COOKIE = "skillbridge_refresh"
ISSUER = "skillbridge-ai"
PASSWORD_HASHER = PasswordHasher(time_cost=3, memory_cost=65536, parallelism=2)
DUMMY_HASH = PASSWORD_HASHER.hash(secrets.token_urlsafe(32))


def hash_password(password: str):
    return PASSWORD_HASHER.hash(password)


def verify_password(password: str, encoded: str | None):
    try:
        return PASSWORD_HASHER.verify(encoded or DUMMY_HASH, password) and encoded is not None
    except (exceptions.VerificationError, exceptions.InvalidHashError):
        return False


def digest(token: str):
    return hashlib.sha256(token.encode()).hexdigest()


def issue_access(user: User, family: str):
    now = utcnow()
    return jwt.encode(
        {"sub": str(user.id), "sid": family, "iat": now, "exp": now + timedelta(minutes=settings().access_minutes),
         "iss": ISSUER, "aud": "skillbridge-web", "jti": secrets.token_hex(16), "typ": "access"},
        settings().jwt_secret, algorithm="HS256",
    )


def decode_access(token: str):
    return jwt.decode(token, settings().jwt_secret, algorithms=["HS256"], issuer=ISSUER, audience="skillbridge-web",
                      options={"require": ["exp", "iat", "sub", "sid", "typ"]})


def cookie_origin(request: Request):
    origin = request.headers.get("origin")
    # Reverse proxies can change the API host. Configured frontend origins are authoritative.
    if origin and origin not in settings().origins and origin != str(request.base_url).rstrip("/"):
        raise HTTPException(403, "This origin cannot use session cookies.")


def issue_refresh(db: Session, response: Response, user: User, family: str | None = None):
    token = secrets.token_urlsafe(48)
    family = family or secrets.token_hex(16)
    days = settings().refresh_days
    db.add(RefreshToken(user_id=user.id, token_hash=digest(token), family=family, expires_at=utcnow() + timedelta(days=days)))
    response.set_cookie(COOKIE, token, max_age=days * 86400, path="/api/auth", httponly=True,
                        secure=settings().cookie_secure, samesite=settings().cookie_samesite)
    return family


def clear_refresh(response: Response):
    response.delete_cookie(COOKIE, path="/api/auth", httponly=True,
                           secure=settings().cookie_secure, samesite=settings().cookie_samesite)


def revoke_refresh(db: Session, user_id: int, family: str | None = None):
    query = update(RefreshToken).where(RefreshToken.user_id == user_id, RefreshToken.revoked_at.is_(None))
    if family:
        query = query.where(RefreshToken.family == family)
    db.execute(query.values(revoked_at=utcnow()))


def find_refresh(db: Session, value: str):
    return db.scalar(select(RefreshToken).where(RefreshToken.token_hash == digest(value)))


def rotate_refresh(db: Session, request: Request, response: Response):
    cookie_origin(request)
    value = request.cookies.get(COOKIE)
    token = find_refresh(db, value) if value else None
    if not token:
        raise HTTPException(401, "Sign in to continue.")
    user = db.scalar(select(User).where(User.id == token.user_id).with_for_update())
    db.refresh(token)
    expiry = token.expires_at
    if expiry.tzinfo is None:
        expiry = expiry.replace(tzinfo=utcnow().tzinfo)
    if token.revoked_at or not user or not user.active or expiry <= utcnow():
        if token.revoked_at and user:
            revoke_refresh(db, user.id, token.family)
            db.commit()
        raise HTTPException(401, "Your session has ended. Sign in again.")
    token.revoked_at = utcnow()
    return user, issue_refresh(db, response, user, token.family)


def rate_limit(db: Session, request: Request, scope: str, maximum: int, seconds: int = 60):
    now = int(time.time())
    window = now // seconds
    address = request.client.host if request.client else "unknown"
    key = f"{scope}:{address}:{window}"
    insert = pg_insert if db.bind.dialect.name == "postgresql" else sqlite_insert
    statement = insert(RateLimit).values(key=key, window=window, count=1, expires_at=(window + 1) * seconds)
    count = db.scalar(statement.on_conflict_do_update(index_elements=[RateLimit.key], set_={"count": RateLimit.count + 1})
                      .returning(RateLimit.count))
    if count == 1:
        db.execute(delete(RateLimit).where(RateLimit.expires_at <= now))
    db.commit()
    if count > maximum:
        raise HTTPException(429, "Too many requests. Try again shortly.", headers={"Retry-After": str(seconds)})
