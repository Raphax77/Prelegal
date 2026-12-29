"""A process startup creates an empty temporary database."""

from pathlib import Path

from fastapi.testclient import TestClient

from app.main import create_app


VALUES = {
    "partyOneName": "Northstar Labs, Inc.",
    "partyTwoName": "Cedar Works LLC",
    "effectiveDate": "2026-12-29",
    "purpose": "Evaluate a possible services relationship.",
    "governingLaw": "California",
    "agreementTerm": "Two years",
    "survivalPeriod": "Five years after termination",
}


def test_startup_resets_accounts_and_saved_documents(tmp_path: Path):
    database_path = tmp_path / "prelegal.sqlite3"
    frontend_dir = tmp_path / "frontend"
    frontend_dir.mkdir()
    (frontend_dir / "index.html").write_text("<html></html>", encoding="utf-8")
    app = create_app(database_path, frontend_dir)

    with TestClient(app) as first_run:
        assert first_run.post(
            "/api/auth/signup",
            json={"email": "one@example.com", "password": "correct-horse-7"},
        ).status_code == 201
        assert first_run.post(
            "/api/documents", json={"values": VALUES}
        ).status_code == 201

    with TestClient(app) as restarted:
        assert restarted.post(
            "/api/auth/signin",
            json={"email": "one@example.com", "password": "correct-horse-7"},
        ).status_code == 401
        assert restarted.post(
            "/api/auth/signup",
            json={"email": "one@example.com", "password": "correct-horse-7"},
        ).status_code == 201
        assert restarted.get("/api/documents").json() == []
