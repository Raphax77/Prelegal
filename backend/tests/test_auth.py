"""Account, session, and origin behavior."""


def test_signup_me_signout(client):
    response = client.post(
        "/api/auth/signup",
        json={"email": "  Riley@example.com ", "password": "correct-horse-7"},
    )

    assert response.status_code == 201
    assert response.json()["email"] == "riley@example.com"
    cookie = response.headers["set-cookie"].lower()
    assert "httponly" in cookie
    assert "samesite=lax" in cookie
    assert client.get("/api/auth/me").json()["email"] == "riley@example.com"

    assert client.post("/api/auth/signout").status_code == 204
    assert client.get("/api/auth/me").status_code == 401


def test_duplicate_signup_and_invalid_signin(client):
    payload = {"email": "riley@example.com", "password": "correct-horse-7"}
    assert client.post("/api/auth/signup", json=payload).status_code == 201
    assert client.post("/api/auth/signup", json=payload).status_code == 409
    assert (
        client.post(
            "/api/auth/signin",
            json={"email": payload["email"], "password": "incorrect-password"},
        ).status_code
        == 401
    )


def test_password_byte_limit(client):
    response = client.post(
        "/api/auth/signup",
        json={"email": "riley@example.com", "password": "🙂" * 20},
    )

    assert response.status_code == 422


def test_mutating_request_rejects_untrusted_origin(client):
    response = client.post(
        "/api/auth/signup",
        json={"email": "riley@example.com", "password": "correct-horse-7"},
        headers={"Origin": "https://untrusted.example"},
    )

    assert response.status_code == 403
