"""Saved-document ownership and validation behavior."""


VALUES = {
    "partyOneName": "Northstar Labs, Inc.",
    "partyTwoName": "Cedar Works LLC",
    "effectiveDate": "2026-12-29",
    "purpose": "Evaluate a possible services relationship.",
    "governingLaw": "California",
    "agreementTerm": "Two years",
    "survivalPeriod": "Five years after termination",
}


def signup(client, email):
    response = client.post(
        "/api/auth/signup",
        json={"email": email, "password": "correct-horse-7"},
    )
    assert response.status_code == 201


def test_document_crud_is_scoped_to_owner(client):
    signup(client, "one@example.com")
    created = client.post("/api/documents", json={"values": VALUES})

    assert created.status_code == 201
    document = created.json()
    assert document["title"] == "Northstar Labs, Inc. + Cedar Works LLC"
    assert document["values"] == VALUES
    document_id = document["id"]

    listed = client.get("/api/documents")
    assert [item["id"] for item in listed.json()] == [document_id]
    assert client.get(f"/api/documents/{document_id}").status_code == 200

    updated_values = {**VALUES, "purpose": "Evaluate a pilot engagement."}
    updated = client.put(
        f"/api/documents/{document_id}",
        json={"values": updated_values},
    )
    assert updated.status_code == 200
    assert updated.json()["values"]["purpose"] == "Evaluate a pilot engagement."

    client.post("/api/auth/signout")
    signup(client, "two@example.com")
    assert client.get("/api/documents").json() == []
    assert client.get(f"/api/documents/{document_id}").status_code == 404
    assert client.put(
        f"/api/documents/{document_id}",
        json={"values": VALUES},
    ).status_code == 404
    assert client.delete(f"/api/documents/{document_id}").status_code == 404

    client.post("/api/auth/signout")
    client.post(
        "/api/auth/signin",
        json={"email": "one@example.com", "password": "correct-horse-7"},
    )
    assert client.delete(f"/api/documents/{document_id}").status_code == 204
    assert client.get("/api/documents").json() == []


def test_document_validation_rejects_incomplete_and_bad_dates(client):
    signup(client, "one@example.com")
    incomplete = {**VALUES, "purpose": " "}
    invalid_date = {**VALUES, "effectiveDate": "2026-02-30"}

    assert (
        client.post("/api/documents", json={"values": incomplete}).status_code
        == 422
    )
    assert (
        client.post("/api/documents", json={"values": invalid_date}).status_code
        == 422
    )


def test_document_routes_require_authentication(client):
    assert client.get("/api/documents").status_code == 401
    assert client.post("/api/documents", json={"values": VALUES}).status_code == 401
