from typing import Annotated

import jwt
from fastapi import Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.security import decode_access
from app.database.session import get_db
from app.models.entities import RefreshToken, User, utcnow

Db = Annotated[Session, Depends(get_db)]
bearer = HTTPBearer(auto_error=False)


def current_user(db: Db, credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(bearer)]):
    error = HTTPException(401, "Sign in to continue.", headers={"WWW-Authenticate": "Bearer"})
    if credentials is None:
        raise error
    try:
        payload = decode_access(credentials.credentials)
        user_id = int(payload["sub"])
        if payload["typ"] != "access":
            raise ValueError
    except (ValueError, jwt.InvalidTokenError):
        raise error from None
    user = db.get(User, user_id)
    active_session = db.scalar(select(RefreshToken.id).where(
        RefreshToken.user_id == user_id, RefreshToken.family == payload["sid"],
        RefreshToken.revoked_at.is_(None), RefreshToken.expires_at > utcnow(),
    ).limit(1))
    if user is None or not user.active or active_session is None:
        raise error
    return user


CurrentUser = Annotated[User, Depends(current_user)]


def admin_user(user: CurrentUser):
    if user.role != "admin":
        raise HTTPException(403, "Administrator access is required.")
    return user


AdminUser = Annotated[User, Depends(admin_user)]
