"""Authenticated saved-NDA endpoints."""

from datetime import date
import json
import uuid

from fastapi import APIRouter, Depends, HTTPException, Request, Response

from .auth import get_current_user, require_same_origin
from .db import connect_db
from .schemas import DocumentPayload, DocumentResponse, DocumentSummary, NdaValues, UserResponse
from .security import utc_now


router = APIRouter(prefix="/api/documents", tags=["documents"])


def _validated_values(values: NdaValues) -> NdaValues:
    data = values.model_dump()
    if any(not value.strip() for value in data.values()):
        raise HTTPException(status_code=422, detail="Complete every field before saving.")

    try:
        effective_date = date.fromisoformat(values.effectiveDate)
    except ValueError as error:
        raise HTTPException(status_code=422, detail="Enter a valid effective date.") from error

    if effective_date.isoformat() != values.effectiveDate:
        raise HTTPException(status_code=422, detail="Enter a valid effective date.")
    return values


def _title(values: NdaValues) -> str:
    return f"{values.partyOneName.strip()} + {values.partyTwoName.strip()}"


def _document_response(row) -> DocumentResponse:
    return DocumentResponse(
        id=row["id"],
        title=row["title"],
        createdAt=row["created_at"],
        updatedAt=row["updated_at"],
        values=NdaValues.model_validate(json.loads(row["values_json"])),
    )


def _owned_document(connection, document_id: str, user_id: int):
    row = connection.execute(
        """
        SELECT id, title, values_json, created_at, updated_at
        FROM documents
        WHERE id = ? AND user_id = ?
        """,
        (document_id, user_id),
    ).fetchone()
    if row is None:
        raise HTTPException(status_code=404, detail="Saved draft not found.")
    return row


@router.get("", response_model=list[DocumentSummary])
def list_documents(
    request: Request,
    user: UserResponse = Depends(get_current_user),
) -> list[DocumentSummary]:
    with connect_db(request.app.state.database_path) as connection:
        rows = connection.execute(
            """
            SELECT id, title, created_at, updated_at
            FROM documents
            WHERE user_id = ?
            ORDER BY updated_at DESC
            LIMIT 100
            """,
            (user.id,),
        ).fetchall()

    return [
        DocumentSummary(
            id=row["id"],
            title=row["title"],
            createdAt=row["created_at"],
            updatedAt=row["updated_at"],
        )
        for row in rows
    ]


@router.post("", response_model=DocumentResponse, status_code=201)
def create_document(
    payload: DocumentPayload,
    request: Request,
    user: UserResponse = Depends(get_current_user),
    _: None = Depends(require_same_origin),
) -> DocumentResponse:
    values = _validated_values(payload.values)
    now = utc_now().isoformat()
    document_id = str(uuid.uuid4())
    title = _title(values)

    with connect_db(request.app.state.database_path) as connection:
        connection.execute(
            """
            INSERT INTO documents(id, user_id, title, values_json, created_at, updated_at)
            VALUES (?, ?, ?, ?, ?, ?)
            """,
            (document_id, user.id, title, values.model_dump_json(), now, now),
        )
        row = _owned_document(connection, document_id, user.id)

    return _document_response(row)


@router.get("/{document_id}", response_model=DocumentResponse)
def get_document(
    document_id: str,
    request: Request,
    user: UserResponse = Depends(get_current_user),
) -> DocumentResponse:
    with connect_db(request.app.state.database_path) as connection:
        row = _owned_document(connection, document_id, user.id)
    return _document_response(row)


@router.put("/{document_id}", response_model=DocumentResponse)
def update_document(
    document_id: str,
    payload: DocumentPayload,
    request: Request,
    user: UserResponse = Depends(get_current_user),
    _: None = Depends(require_same_origin),
) -> DocumentResponse:
    values = _validated_values(payload.values)
    now = utc_now().isoformat()
    with connect_db(request.app.state.database_path) as connection:
        row = _owned_document(connection, document_id, user.id)
        connection.execute(
            """
            UPDATE documents
            SET title = ?, values_json = ?, updated_at = ?
            WHERE id = ? AND user_id = ?
            """,
            (_title(values), values.model_dump_json(), now, document_id, user.id),
        )
        updated = _owned_document(connection, document_id, user.id)

    return _document_response(updated)


@router.delete("/{document_id}", status_code=204, response_model=None)
def delete_document(
    document_id: str,
    request: Request,
    user: UserResponse = Depends(get_current_user),
    _: None = Depends(require_same_origin),
) -> Response:
    with connect_db(request.app.state.database_path) as connection:
        _owned_document(connection, document_id, user.id)
        connection.execute(
            "DELETE FROM documents WHERE id = ? AND user_id = ?",
            (document_id, user.id),
        )
    return Response(status_code=204)
