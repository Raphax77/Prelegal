"""Authentication endpoints and current-user dependency."""

from datetime import timedelta
import re
import sqlite3

from fastapi import APIRouter, Depends, HTTPException, Request, Response

from .db import connect_db
from .schemas import AuthPayload, UserResponse
from .security import (
    SESSION_COOKIE_NAME,
    SESSION_LIFETIME,
    create_session_token,
    hash_password,
    hash_session_token,
    utc_now,
    verify_password,
)


router = APIRouter(prefix="/api/auth", tags=["auth"])
DEV_ORIGINS = (
    "http://localhost:3000",
    "http://127.0.0.1:3000",
    "http://192.168.56.1:3000",
)
EMAIL_PATTERN = re.compile(r"[^@\s]+@[^@\s]+\.[^@\s]+")


def require_same_origin(request: Request) -> None:
    origin = request.headers.get("origin")
    expected_origin = str(request.base_url).rstrip("/")
    if origin and origin not in {*DEV_ORIGINS, expected_origin}:
        raise HTTPException(status_code=403, detail="Request origin is not allowed.")


def _normalized_email(email: str) -> str:
    normalized = email.strip().casefold()
    if not EMAIL_PATTERN.fullmatch(normalized):
        raise HTTPException(status_code=422, detail="Enter a valid email address.")
    return normalized


def _password_bytes_valid(password: str) -> bool:
    return len(password.encode("utf-8")) <= 72


def _new_session(connection: sqlite3.Connection, user_id: int) -> str:
    token = create_session_token()
    now = utc_now()
    expires = now + SESSION_LIFETIME
    connection.execute(
        "INSERT INTO sessions(token_hash, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)",
        (hash_session_token(token), user_id, now.isoformat(), expires.isoformat()),
    )
    return token


def _set_session_cookie(response: Response, request: Request, token: str) -> None:
    response.set_cookie(
        SESSION_COOKIE_NAME,
        token,
        max_age=int(SESSION_LIFETIME.total_seconds()),
        httponly=True,
        secure=request.url.scheme == "https",
        samesite="lax",
        path="/",
    )


def get_current_user(request: Request) -> UserResponse:
    token = request.cookies.get(SESSION_COOKIE_NAME)
    if not token:
        raise HTTPException(status_code=401, detail="Sign in to continue.")

    now = utc_now().isoformat()
    with connect_db(request.app.state.database_path) as connection:
        row = connection.execute(
            """
            SELECT users.id, users.email
            FROM sessions
            JOIN users ON users.id = sessions.user_id
            WHERE sessions.token_hash = ? AND sessions.expires_at > ?
            """,
            (hash_session_token(token), now),
        ).fetchone()

    if row is None:
        raise HTTPException(status_code=401, detail="Sign in to continue.")
    return UserResponse(id=row["id"], email=row["email"])


@router.post("/signup", response_model=UserResponse, status_code=201)
def signup(
    payload: AuthPayload,
    request: Request,
    response: Response,
    _: None = Depends(require_same_origin),
) -> UserResponse:
    email = _normalized_email(payload.email)
    if not _password_bytes_valid(payload.password):
        raise HTTPException(
            status_code=422,
            detail="Password must be no more than 72 UTF-8 bytes.",
        )

    now = utc_now().isoformat()
    try:
        with connect_db(request.app.state.database_path) as connection:
            cursor = connection.execute(
                "INSERT INTO users(email, password_hash, created_at) VALUES (?, ?, ?)",
                (email, hash_password(payload.password), now),
            )
            user_id = cursor.lastrowid
            token = _new_session(connection, user_id)
    except sqlite3.IntegrityError as error:
        raise HTTPException(
            status_code=409,
            detail="An account with this email already exists.",
        ) from error

    _set_session_cookie(response, request, token)
    return UserResponse(id=user_id, email=email)


@router.post("/signin", response_model=UserResponse)
def signin(
    payload: AuthPayload,
    request: Request,
    response: Response,
    _: None = Depends(require_same_origin),
) -> UserResponse:
    email = _normalized_email(payload.email)
    if not _password_bytes_valid(payload.password):
        raise HTTPException(status_code=401, detail="Email or password is incorrect.")

    with connect_db(request.app.state.database_path) as connection:
        row = connection.execute(
            "SELECT id, email, password_hash FROM users WHERE email = ?",
            (email,),
        ).fetchone()
        if row is None or not verify_password(payload.password, row["password_hash"]):
            raise HTTPException(status_code=401, detail="Email or password is incorrect.")

        token = _new_session(connection, row["id"])
        user = UserResponse(id=row["id"], email=row["email"])

    _set_session_cookie(response, request, token)
    return user


@router.post("/signout", status_code=204, response_model=None)
def signout(
    request: Request,
    response: Response,
    _: None = Depends(require_same_origin),
) -> Response:
    token = request.cookies.get(SESSION_COOKIE_NAME)
    if token:
        with connect_db(request.app.state.database_path) as connection:
            connection.execute(
                "DELETE FROM sessions WHERE token_hash = ?",
                (hash_session_token(token),),
            )

    response.delete_cookie(
        SESSION_COOKIE_NAME,
        httponly=True,
        secure=request.url.scheme == "https",
        samesite="lax",
        path="/",
    )
    response.status_code = 204
    return response


@router.get("/me", response_model=UserResponse)
def current_user(user: UserResponse = Depends(get_current_user)) -> UserResponse:
    return user
