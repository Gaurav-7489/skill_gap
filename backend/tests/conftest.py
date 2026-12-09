import os

import pytest
from alembic import command
from alembic.config import Config
from fastapi.testclient import TestClient
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.database.session import create_db_engine, get_db
from app.main import app
from app.seed import seed


@pytest.fixture(scope="session")
def test_engine(tmp_path_factory):
    url = os.getenv("TEST_DATABASE_URL") or f"sqlite:///{tmp_path_factory.mktemp('database') / 'tests.sqlite3'}"
    if os.getenv("TEST_DATABASE_URL") and not url.split("?")[0].endswith("_test"):
        pytest.fail("TEST_DATABASE_URL must end in a dedicated _test database name.")
    engine = create_db_engine(url)
    env = pytest.MonkeyPatch()
    env.setenv("DATABASE_URL", url)
    from app.core.config import settings
    settings.cache_clear()
    config = Config("alembic.ini")
    command.upgrade(config, "head")
    with Session(engine) as db:
        seed(db, demo=True)
        seed(db, demo=True)
    yield engine
    engine.dispose()
    env.undo()
    settings.cache_clear()


@pytest.fixture
def db_session(test_engine):
    with Session(test_engine) as db:
        yield db


@pytest.fixture
def clients(test_engine):
    def override_db():
        with Session(test_engine, expire_on_commit=False) as session:
            yield session

    app.dependency_overrides[get_db] = override_db
    with test_engine.begin() as connection:
        connection.execute(text("DELETE FROM rate_limits"))
    opened = []

    def factory():
        client = TestClient(app)
        opened.append(client)
        return client

    yield factory
    for client in opened:
        client.close()
    app.dependency_overrides.clear()


def create_account(client, name="River Morgan"):
    from uuid import uuid4
    response = client.post("/api/auth/register", json={"name": name, "email": f"{uuid4().hex}@example.com",
                                                       "password": "TestPassphrase2026!"})
    assert response.status_code == 201, response.text
    data = response.json()
    client.headers["Authorization"] = f"Bearer {data['access_token']}"
    return data
