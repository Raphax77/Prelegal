"""Authenticated chat endpoint for populating a Mutual NDA draft."""

from fastapi import APIRouter, Depends, HTTPException

from .auth import get_current_user, require_same_origin
from .nda_chat_service import (
    NdaChatConfigurationError,
    NdaChatProviderError,
    generate_nda_chat_turn,
    is_valid_iso_date,
)
from .schemas import NdaChatRequest, NdaChatResponse, UserResponse


router = APIRouter(prefix="/api/nda-chat", tags=["nda-chat"])


@router.post("/turn", response_model=NdaChatResponse)
def chat_turn(
    payload: NdaChatRequest,
    _: UserResponse = Depends(get_current_user),
    __: None = Depends(require_same_origin),
) -> NdaChatResponse:
    if not payload.aiDisclosureAccepted:
        raise HTTPException(
            status_code=422,
            detail="Review and accept the AI data notice before sending a message.",
        )
    if not payload.message.strip():
        raise HTTPException(status_code=422, detail="Enter a message to continue.")
    if not is_valid_iso_date(payload.values.effectiveDate):
        raise HTTPException(status_code=422, detail="Enter a valid effective date.")

    try:
        return generate_nda_chat_turn(payload)
    except NdaChatConfigurationError as error:
        raise HTTPException(
            status_code=503,
            detail="AI chat is unavailable until OPENROUTER_API_KEY is configured.",
        ) from error
    except NdaChatProviderError as error:
        raise HTTPException(
            status_code=502,
            detail="The AI assistant could not respond. Try again or edit the fields manually.",
        ) from error
