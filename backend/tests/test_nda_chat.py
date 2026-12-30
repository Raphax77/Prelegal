"""Stateless NDA chat API and provider boundary behavior."""

import json
from types import SimpleNamespace
from unittest.mock import Mock

from app import nda_chat_service
from app.schemas import NdaChatModelOutput


VALUES = {
    "partyOneName": "Northstar Labs, Inc.",
    "partyTwoName": "",
    "effectiveDate": "",
    "purpose": "",
    "governingLaw": "",
    "agreementTerm": "",
    "survivalPeriod": "",
}


UPDATES = {
    "partyOneName": None,
    "partyTwoName": "Cedar Works LLC",
    "effectiveDate": "2026-12-30",
    "purpose": "Evaluate a possible services relationship.",
    "governingLaw": None,
    "agreementTerm": None,
    "survivalPeriod": None,
}


def signup(client):
    response = client.post(
        "/api/auth/signup",
        json={"email": "one@example.com", "password": "correct-horse-7"},
    )
    assert response.status_code == 201


def request_body(**overrides):
    body = {
        "message": "The other party is Cedar Works. We are evaluating services.",
        "history": [
            {"role": "user", "content": "We may work together."},
            {"role": "assistant", "content": "What is your legal name?"},
        ],
        "values": VALUES,
        "aiDisclosureAccepted": True,
    }
    body.update(overrides)
    return body


def provider_response(updates=UPDATES, reply="What effective date should I use?"):
    content = json.dumps({"reply": reply, "updates": updates})
    return SimpleNamespace(
        choices=[SimpleNamespace(message=SimpleNamespace(content=content))]
    )


def test_chat_turn_requires_authentication(client):
    response = client.post("/api/nda-chat/turn", json=request_body())

    assert response.status_code == 401


def test_chat_turn_requires_ai_disclosure(client, monkeypatch):
    signup(client)
    completion = Mock(return_value=provider_response())
    monkeypatch.setenv("OPENROUTER_API_KEY", "test-key")
    monkeypatch.setattr(nda_chat_service, "completion", completion)

    response = client.post(
        "/api/nda-chat/turn",
        json=request_body(aiDisclosureAccepted=False),
    )

    assert response.status_code == 422
    completion.assert_not_called()


def test_chat_turn_rejects_untrusted_origin(client, monkeypatch):
    signup(client)
    completion = Mock(return_value=provider_response())
    monkeypatch.setenv("OPENROUTER_API_KEY", "test-key")
    monkeypatch.setattr(nda_chat_service, "completion", completion)

    response = client.post(
        "/api/nda-chat/turn",
        json=request_body(),
        headers={"Origin": "https://untrusted.example"},
    )

    assert response.status_code == 403
    completion.assert_not_called()


def test_chat_turn_merges_structured_updates_without_clearing_fields(client, monkeypatch):
    signup(client)
    completion = Mock(return_value=provider_response())
    monkeypatch.setenv("OPENROUTER_API_KEY", "test-key")
    monkeypatch.setattr(nda_chat_service, "completion", completion)

    response = client.post("/api/nda-chat/turn", json=request_body())

    assert response.status_code == 200
    assert response.json() == {
        "reply": "What effective date should I use?",
        "values": {
            "partyOneName": "Northstar Labs, Inc.",
            "partyTwoName": "Cedar Works LLC",
            "effectiveDate": "2026-12-30",
            "purpose": "Evaluate a possible services relationship.",
            "governingLaw": "",
            "agreementTerm": "",
            "survivalPeriod": "",
        },
    }
    assert client.get("/api/documents").json() == []

    call = completion.call_args.kwargs
    assert call["model"] == "openrouter/openai/gpt-oss-120b"
    assert call["response_format"] is NdaChatModelOutput
    assert call["reasoning_effort"] == "low"
    assert call["extra_body"] == {
        "provider": {"order": ["cerebras"], "allow_fallbacks": False}
    }
    assert call["num_retries"] == 0
    assert call["messages"][-1] == {
        "role": "user",
        "content": request_body()["message"],
    }


def test_chat_turn_ignores_invalid_extracted_date(client, monkeypatch):
    signup(client)
    updates = {**UPDATES, "effectiveDate": "2026-02-31"}
    monkeypatch.setenv("OPENROUTER_API_KEY", "test-key")
    monkeypatch.setattr(
        nda_chat_service,
        "completion",
        Mock(return_value=provider_response(updates=updates)),
    )

    response = client.post("/api/nda-chat/turn", json=request_body())

    assert response.status_code == 200
    assert response.json()["values"]["effectiveDate"] == ""


def test_chat_turn_rejects_oversized_history(client, monkeypatch):
    signup(client)
    completion = Mock(return_value=provider_response())
    monkeypatch.setenv("OPENROUTER_API_KEY", "test-key")
    monkeypatch.setattr(nda_chat_service, "completion", completion)
    history = [{"role": "user", "content": "A message."}] * 13

    response = client.post(
        "/api/nda-chat/turn",
        json=request_body(history=history),
    )

    assert response.status_code == 422
    completion.assert_not_called()


def test_chat_turn_reports_missing_key_without_calling_provider(client, monkeypatch):
    signup(client)
    completion = Mock(return_value=provider_response())
    monkeypatch.delenv("OPENROUTER_API_KEY", raising=False)
    monkeypatch.setattr(nda_chat_service, "completion", completion)

    response = client.post("/api/nda-chat/turn", json=request_body())

    assert response.status_code == 503
    assert "OPENROUTER_API_KEY" in response.json()["detail"]
    completion.assert_not_called()


def test_chat_turn_hides_provider_error_details(client, monkeypatch):
    signup(client)
    completion = Mock(side_effect=RuntimeError("provider secret detail"))
    monkeypatch.setenv("OPENROUTER_API_KEY", "test-key")
    monkeypatch.setattr(nda_chat_service, "completion", completion)

    response = client.post("/api/nda-chat/turn", json=request_body())

    assert response.status_code == 502
    assert "provider secret detail" not in response.text
    assert response.json()["detail"] == (
        "The AI assistant could not respond. Try again or edit the fields manually."
    )


def test_chat_turn_rejects_invalid_structured_output(client, monkeypatch):
    signup(client)
    broken = SimpleNamespace(
        choices=[SimpleNamespace(message=SimpleNamespace(content="not-json"))]
    )
    monkeypatch.setenv("OPENROUTER_API_KEY", "test-key")
    monkeypatch.setattr(nda_chat_service, "completion", Mock(return_value=broken))

    response = client.post("/api/nda-chat/turn", json=request_body())

    assert response.status_code == 502
