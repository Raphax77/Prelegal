"""Built frontend routes and API health are served by one app."""

from pathlib import Path

from fastapi.testclient import TestClient

from app.main import create_app


def test_api_and_static_routes_share_one_origin(tmp_path: Path):
    frontend_dir = tmp_path / "frontend"
    (frontend_dir / "signin").mkdir(parents=True)
    (frontend_dir / "documents").mkdir()
    (frontend_dir / "index.html").write_text("<h1>Workspace</h1>", encoding="utf-8")
    (frontend_dir / "signin" / "index.html").write_text(
        "<h1>Sign in route</h1>", encoding="utf-8"
    )
    (frontend_dir / "documents" / "index.html").write_text(
        "<h1>Draft history route</h1>", encoding="utf-8"
    )

    app = create_app(tmp_path / "prelegal.sqlite3", frontend_dir)
    with TestClient(app) as client:
        assert client.get("/api/health").json() == {"status": "ok"}
        assert "Workspace" in client.get("/").text
        assert "Sign in route" in client.get("/signin/").text
        assert "Draft history route" in client.get("/documents/").text
