from typing import Annotated, Literal

from pydantic import BaseModel, ConfigDict, EmailStr, StringConstraints

Name = Annotated[str, StringConstraints(strip_whitespace=True, min_length=2, max_length=120)]
Password = Annotated[str, StringConstraints(min_length=10, max_length=128)]


class Credentials(BaseModel):
    email: EmailStr
    password: Annotated[str, StringConstraints(min_length=1, max_length=128)]


class Register(Credentials):
    name: Name
    password: Password


class Account(BaseModel):
    id: int
    email: EmailStr
    name: str
    role: Literal["student", "admin"]
    is_guest: bool


class SessionView(BaseModel):
    access_token: str
    user: Account


class Forgot(BaseModel):
    email: EmailStr


class Reset(BaseModel):
    token: Annotated[str, StringConstraints(min_length=30, max_length=120)]
    password: Password


class ChangePassword(BaseModel):
    current_password: Annotated[str, StringConstraints(min_length=1, max_length=128)]
    password: Password


class ProfileUpdate(BaseModel):
    name: Name
    headline: Annotated[str, StringConstraints(max_length=160)] = ""
    education: Annotated[str, StringConstraints(max_length=4000)] = ""
    experience: Annotated[str, StringConstraints(max_length=4000)] = ""
    interests: Annotated[str, StringConstraints(max_length=4000)] = ""
    weekly_hours: int = 5
    target_role_id: int | None = None


class ProfileView(ProfileUpdate):
    model_config = ConfigDict(from_attributes=True)
    has_avatar: bool = False
