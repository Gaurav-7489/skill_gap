from fastapi import HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.entities import StudentProfile


def owned(db: Session, model, record_id: int, user_id: int, *, lock: bool = False):
    statement = select(model).where(model.id == record_id, model.user_id == user_id)
    if lock:
        statement = statement.with_for_update()
    row = db.scalar(statement)
    if row is None:
        raise HTTPException(404, "This record could not be found.")
    return row


def exists(db: Session, model, record_id: int):
    row = db.get(model, record_id)
    if row is None:
        raise HTTPException(404, "This record could not be found.")
    return row


def get_profile(db: Session, user_id: int):
    return db.scalar(select(StudentProfile).where(StudentProfile.user_id == user_id))


def rows(db: Session, model, *conditions):
    return list(db.scalars(select(model).where(*conditions).order_by(model.id)))


def serialize(row, *fields):
    return {field: getattr(row, field) for field in fields}


def save(db: Session, row):
    db.add(row)
    db.commit()
    return row
