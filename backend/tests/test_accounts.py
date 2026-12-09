from datetime import timedelta

import jwt

from app.core.config import settings
from app.core.security import ISSUER, decode_access
from app.models.entities import utcnow
from tests.conftest import create_account


def test_registration_profile_and_login(clients):
    client = clients()
    data = create_account(client)
    email = data["user"]["email"]
    duplicate = client.post("/api/auth/register", json={"name": "Duplicate", "email": email, "password": "TestPassphrase2026!"})
    assert duplicate.status_code == 409
    assert client.put("/api/profile", json={"name": "River Bright", "weekly_hours": 7}).json()["weekly_hours"] == 7
    assert client.post("/api/auth/logout").status_code == 204
    assert client.get("/api/profile").status_code == 401
    assert client.post("/api/auth/login", json={"email": email, "password": "IncorrectPassphrase"}).status_code == 401
    assert client.post("/api/auth/login", json={"email": email, "password": "TestPassphrase2026!"}).json()["user"]["name"] == "River Bright"
    assert clients().get("/api/profile").status_code == 401
    other = clients()
    create_account(other, name="Other Student")
    assert other.get("/api/profile").json()["name"] == "Other Student"


def test_rotation_expiry_and_origin(clients):
    client = clients()
    data = create_account(client)
    old_cookie = client.cookies.get("skillbridge_refresh")
    assert client.post("/api/auth/refresh", headers={"Origin": "https://unexpected.example"}).status_code == 403
    refresh = client.post("/api/auth/refresh")
    assert refresh.status_code == 200
    assert old_cookie != client.cookies.get("skillbridge_refresh")
    claims = decode_access(data["access_token"])
    claims["exp"] = utcnow() - timedelta(seconds=10)
    expired = jwt.encode(claims, settings().jwt_secret, algorithm="HS256", headers={"kid": ISSUER})
    assert client.get("/api/profile", headers={"Authorization": f"Bearer {expired}"}).status_code == 401
    other = clients()
    other.cookies.set("skillbridge_refresh", old_cookie, path="/api/auth")
    assert other.post("/api/auth/refresh").status_code == 401
    assert client.post("/api/auth/refresh").status_code == 401


def test_dev_password_recovery_is_single_use(clients):
    client = clients()
    user = create_account(client)["user"]
    token = client.post("/api/auth/forgot", json={"email": user["email"]}).json()["development_token"]
    values = {"token": token, "password": "ReplacementPassword2026"}
    assert client.post("/api/auth/reset", json=values).status_code == 204
    assert client.post("/api/auth/reset", json=values).status_code == 400
    assert client.get("/api/auth/me").status_code == 401
    assert client.post("/api/auth/login", json={"email": user["email"], "password": values["password"]}).status_code == 200


def test_guest_sessions_are_private_and_refreshable(clients):
    first = clients()
    second = clients()
    assert first.post("/api/auth/guest", headers={"Origin": "https://unexpected.example"}).status_code == 403
    guests = []
    for client in (first, second):
        response = client.post("/api/auth/guest")
        assert response.status_code == 201
        data = response.json()
        assert data["user"]["role"] == "student"
        assert data["user"]["is_guest"]
        client.headers["Authorization"] = f"Bearer {data['access_token']}"
        guests.append(data["user"])

    assert guests[0]["id"] != guests[1]["id"]
    assert first.put("/api/profile", json={"name": "Private profile"}).status_code == 200
    assert second.get("/api/profile").json()["name"] == "Guest"
    refreshed = first.post("/api/auth/refresh")
    assert refreshed.status_code == 200
    assert refreshed.json()["user"]["name"] == "Private profile"
    assert first.get("/api/admin").status_code == 403
    assert "development_token" not in second.post("/api/auth/forgot", json={"email": guests[0]["email"]}).json()
    assert first.post("/api/auth/logout").status_code == 204
    assert first.get("/api/profile").status_code == 401
