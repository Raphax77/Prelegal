"""FastAPI application entry point."""

from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .auth import DEV_ORIGINS, router as auth_router
from .db import initialize_database
from .documents import router as documents_router
from .nda_chat import router as nda_chat_router


BACKEND_ROOT = Path(__file__).resolve().parents[1]
PROJECT_ROOT = BACKEND_ROOT.parent


def create_app(
    database_path: Path | None = None,
    frontend_dir: Path | None = None,
) -> FastAPI:
    database_path = database_path or BACKEND_ROOT / "data" / "prelegal.sqlite3"
    frontend_dir = frontend_dir or PROJECT_ROOT / "frontend" / "out"

    @asynccontextmanager
    async def lifespan(_: FastAPI):
        initialize_database(database_path)
        yield

    app = FastAPI(title="Prelegal", lifespan=lifespan)
    app.state.database_path = database_path
    app.add_middleware(
        CORSMiddleware,
        allow_origins=list(DEV_ORIGINS),
        allow_credentials=True,
        allow_methods=["GET", "POST", "PUT", "DELETE"],
        allow_headers=["Content-Type"],
    )
    app.include_router(auth_router)
    app.include_router(documents_router)
    app.include_router(nda_chat_router)

    @app.get("/api/health")
    def health() -> dict[str, str]:
        return {"status": "ok"}

    app.frontend(
        "/",
        directory=str(frontend_dir),
        fallback="index.html",
        check_dir=False,
    )
    return app


app = create_app()
