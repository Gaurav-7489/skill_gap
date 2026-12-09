"""Set an account password from a trusted server shell after identity verification."""

import argparse
import getpass

from sqlalchemy import select, update

from app.core.security import hash_password, revoke_refresh
from app.database.session import SessionLocal
from app.models.entities import PasswordResetToken, User, utcnow
from app.schemas.accounts import Credentials


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("email")
    args = parser.parse_args()
    password = getpass.getpass("New password: ")
    if password != getpass.getpass("Repeat password: "):
        parser.error("Passwords do not match.")
    if not 10 <= len(password) <= 128:
        parser.error("Use a password of 10 to 128 characters.")
    credentials = Credentials(email=args.email, password=password)
    with SessionLocal() as db:
        user = db.scalar(select(User).where(User.email == credentials.email.lower()).with_for_update())
        if not user:
            parser.error("Account could not be found.")
        user.password_hash = hash_password(password)
        revoke_refresh(db, user.id)
        db.execute(update(PasswordResetToken).where(
            PasswordResetToken.user_id == user.id, PasswordResetToken.used_at.is_(None),
        ).values(used_at=utcnow()))
        db.commit()
    print("Password changed and existing sessions revoked.")


if __name__ == "__main__":
    main()
