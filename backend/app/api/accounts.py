import io
import secrets
import warnings
from datetime import timedelta

from fastapi import APIRouter, HTTPException, Request, Response, UploadFile
from PIL import Image, ImageOps, UnidentifiedImageError
from sqlalchemy import select, update
from sqlalchemy.exc import IntegrityError

from app.api.dependencies import CurrentUser, Db
from app.core.config import settings
from app.core.security import (
    COOKIE,
    clear_refresh,
    cookie_origin,
    digest,
    find_refresh,
    hash_password,
    issue_access,
    issue_refresh,
    rate_limit,
    revoke_refresh,
    rotate_refresh,
    verify_password,
)
from app.models.entities import (
    CareerRole,
    PasswordResetToken,
    StudentProfile,
    User,
    utcnow,
)
from app.repositories.records import exists, get_profile
from app.schemas.accounts import (
    Account,
    ChangePassword,
    Credentials,
    Forgot,
    ProfileUpdate,
    ProfileView,
    Register,
    Reset,
    SessionView,
)

auth = APIRouter(prefix="/auth", tags=["auth"])
profile = APIRouter(prefix="/profile", tags=["profile"])


def account(db: Db, user: User):
    return Account(id=user.id, email=user.email, name=get_profile(db, user.id).name, role=user.role, is_guest=user.is_guest)


def session_view(db: Db, user: User, family: str):
    view = SessionView(access_token=issue_access(user, family), user=account(db, user))
    db.commit()
    return view


@auth.post("/register", status_code=201, response_model=SessionView)
def register(payload: Register, request: Request, response: Response, db: Db):
    cookie_origin(request)
    rate_limit(db, request, "register", 10, 300)
    user = User(email=payload.email.lower(), password_hash=hash_password(payload.password))
    db.add(user)
    try:
        db.flush()
    except IntegrityError:
        db.rollback()
        raise HTTPException(409, "An account with this email already exists.") from None
    db.add(StudentProfile(user_id=user.id, name=payload.name))
    family = issue_refresh(db, response, user)
    return session_view(db, user, family)


@auth.post("/guest", status_code=201, response_model=SessionView)
def start_guest(request: Request, response: Response, db: Db):
    cookie_origin(request)
    rate_limit(db, request, "guest", 10, 300)
    user = User(
        email=f"guest.{secrets.token_hex(16)}@example.com",
        password_hash=hash_password(secrets.token_urlsafe(32)),
        is_guest=True,
    )
    db.add(user)
    db.flush()
    db.add(StudentProfile(user_id=user.id, name="Guest"))
    return session_view(db, user, issue_refresh(db, response, user))


@auth.post("/login", response_model=SessionView)
def login(payload: Credentials, request: Request, response: Response, db: Db):
    cookie_origin(request)
    rate_limit(db, request, "login", 12, 60)
    user = db.scalar(select(User).where(User.email == payload.email.lower()).with_for_update())
    if not verify_password(payload.password, user.password_hash if user else None) or not user.active or user.is_guest:
        raise HTTPException(401, "Email or password is incorrect.")
    old = request.cookies.get(COOKIE)
    prior = find_refresh(db, old) if old else None
    if prior and prior.user_id == user.id:
        revoke_refresh(db, user.id, prior.family)
    family = issue_refresh(db, response, user)
    return session_view(db, user, family)


@auth.post("/refresh", response_model=SessionView)
def refresh(request: Request, response: Response, db: Db):
    rate_limit(db, request, "refresh", 60)
    user, family = rotate_refresh(db, request, response)
    return session_view(db, user, family)


@auth.post("/logout", status_code=204)
def logout(request: Request, response: Response, db: Db):
    cookie_origin(request)
    token = request.cookies.get(COOKIE)
    prior = find_refresh(db, token) if token else None
    if prior:
        db.scalar(select(User).where(User.id == prior.user_id).with_for_update())
        revoke_refresh(db, prior.user_id, prior.family)
        db.commit()
    clear_refresh(response)


@auth.get("/me", response_model=Account)
def me(user: CurrentUser, db: Db):
    return account(db, user)


@auth.post("/forgot")
def forgot(payload: Forgot, request: Request, db: Db):
    rate_limit(db, request, "forgot", 6, 300)
    result = {"message": "If the account exists, follow the configured password recovery procedure."}
    if settings().app_env == "production":
        return {"message": "Contact your SkillBridge administrator to recover account access."}
    user = db.scalar(select(User).where(User.email == payload.email.lower(), User.active.is_(True), User.is_guest.is_(False)).with_for_update())
    if user:
        token = secrets.token_urlsafe(38)
        db.execute(update(PasswordResetToken).where(
            PasswordResetToken.user_id == user.id, PasswordResetToken.used_at.is_(None),
        ).values(used_at=utcnow()))
        db.add(PasswordResetToken(user_id=user.id, token_hash=digest(token), expires_at=utcnow() + timedelta(minutes=30)))
        db.commit()
        result["development_token"] = token
    return result


@auth.post("/reset", status_code=204)
def reset(payload: Reset, request: Request, db: Db):
    rate_limit(db, request, "reset", 8, 300)
    candidate = db.scalar(select(PasswordResetToken).where(PasswordResetToken.token_hash == digest(payload.token)))
    if not candidate:
        raise HTTPException(400, "This reset token is invalid or expired.")
    user = db.scalar(select(User).where(User.id == candidate.user_id).with_for_update())
    db.refresh(candidate)
    expiry = candidate.expires_at
    if not user or not user.active or candidate.used_at or expiry.replace(tzinfo=expiry.tzinfo or utcnow().tzinfo) <= utcnow():
        raise HTTPException(400, "This reset token is invalid or expired.")
    candidate.used_at = utcnow()
    user.password_hash = hash_password(payload.password)
    revoke_refresh(db, user.id)
    db.commit()


@auth.post("/change-password", status_code=204)
def change_password(payload: ChangePassword, request: Request, user: CurrentUser, db: Db):
    if user.is_guest:
        raise HTTPException(403, "Guest sessions do not have a password.")
    rate_limit(db, request, "change-password", 8, 300)
    user = db.scalar(select(User).where(User.id == user.id).with_for_update().execution_options(populate_existing=True))
    if not verify_password(payload.current_password, user.password_hash):
        raise HTTPException(400, "Current password is incorrect.")
    user.password_hash = hash_password(payload.password)
    db.execute(update(PasswordResetToken).where(
        PasswordResetToken.user_id == user.id, PasswordResetToken.used_at.is_(None),
    ).values(used_at=utcnow()))
    revoke_refresh(db, user.id)
    db.commit()


def profile_view(data: StudentProfile):
    view = ProfileView.model_validate(data)
    view.has_avatar = data.avatar_type is not None
    return view


@profile.get("", response_model=ProfileView)
def read_profile(user: CurrentUser, db: Db):
    return profile_view(get_profile(db, user.id))


@profile.put("", response_model=ProfileView)
def update_profile(payload: ProfileUpdate, user: CurrentUser, db: Db):
    if not 1 <= payload.weekly_hours <= 40:
        raise HTTPException(422, "Weekly study hours must be between 1 and 40.")
    if payload.target_role_id is not None:
        exists(db, CareerRole, payload.target_role_id)
    data = get_profile(db, user.id)
    for field, value in payload.model_dump().items():
        setattr(data, field, value)
    db.commit()
    return profile_view(data)


@profile.put("/avatar", status_code=204)
def update_avatar(file: UploadFile, user: CurrentUser, db: Db):
    raw = file.file.read(2 * 1024 * 1024 + 1)
    if len(raw) > 2 * 1024 * 1024:
        raise HTTPException(413, "Profile pictures must be 2 MB or smaller.")
    try:
        with warnings.catch_warnings():
            warnings.simplefilter("error", Image.DecompressionBombWarning)
            with Image.open(io.BytesIO(raw), formats=["JPEG", "PNG", "WEBP"]) as image:
                if image.width * image.height > 12_000_000:
                    raise ValueError
                image = ImageOps.exif_transpose(image).convert("RGB")
                image.thumbnail((480, 480))
                output = io.BytesIO()
                image.save(output, format="JPEG", quality=86)
    except (UnidentifiedImageError, OSError, ValueError, Image.DecompressionBombError, Image.DecompressionBombWarning):
        raise HTTPException(422, "Upload a valid JPEG, PNG or WebP picture.") from None
    data = get_profile(db, user.id)
    data.avatar = output.getvalue()
    data.avatar_type = "image/jpeg"
    db.commit()


@profile.get("/avatar")
def get_avatar(user: CurrentUser, db: Db):
    data = get_profile(db, user.id)
    if not data.avatar or not data.avatar_type:
        raise HTTPException(404, "No profile picture has been uploaded.")
    return Response(content=data.avatar, media_type=data.avatar_type)


@profile.delete("/avatar", status_code=204)
def delete_avatar(user: CurrentUser, db: Db):
    data = get_profile(db, user.id)
    data.avatar = None
    data.avatar_type = None
    db.commit()
