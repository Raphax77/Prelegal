"""HTTP request and response schemas."""

from typing import Literal

from pydantic import BaseModel, ConfigDict, Field


class AuthPayload(BaseModel):
    email: str = Field(min_length=3, max_length=254)
    password: str = Field(min_length=8, max_length=72)


class UserResponse(BaseModel):
    id: int
    email: str


class NdaValues(BaseModel):
    partyOneName: str = Field(max_length=200)
    partyTwoName: str = Field(max_length=200)
    effectiveDate: str = Field(min_length=10, max_length=10)
    purpose: str = Field(max_length=4000)
    governingLaw: str = Field(max_length=200)
    agreementTerm: str = Field(max_length=120)
    survivalPeriod: str = Field(max_length=120)


class DocumentPayload(BaseModel):
    values: NdaValues


class DocumentSummary(BaseModel):
    id: str
    title: str
    createdAt: str
    updatedAt: str


class DocumentResponse(DocumentSummary):
    values: NdaValues


class NdaChatMessage(BaseModel):
    model_config = ConfigDict(extra="forbid")

    role: Literal["user", "assistant"]
    content: str = Field(min_length=1, max_length=2000)


class NdaChatValues(BaseModel):
    model_config = ConfigDict(extra="forbid")

    partyOneName: str = Field(default="", max_length=200)
    partyTwoName: str = Field(default="", max_length=200)
    effectiveDate: str = Field(default="", max_length=10)
    purpose: str = Field(default="", max_length=4000)
    governingLaw: str = Field(default="", max_length=200)
    agreementTerm: str = Field(default="", max_length=120)
    survivalPeriod: str = Field(default="", max_length=120)


class NdaChatFieldUpdates(BaseModel):
    model_config = ConfigDict(extra="forbid")

    partyOneName: str | None = Field(max_length=200)
    partyTwoName: str | None = Field(max_length=200)
    effectiveDate: str | None = Field(max_length=10)
    purpose: str | None = Field(max_length=4000)
    governingLaw: str | None = Field(max_length=200)
    agreementTerm: str | None = Field(max_length=120)
    survivalPeriod: str | None = Field(max_length=120)


class NdaChatModelOutput(BaseModel):
    model_config = ConfigDict(extra="forbid")

    reply: str = Field(min_length=1, max_length=1000)
    updates: NdaChatFieldUpdates


class NdaChatRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    message: str = Field(min_length=1, max_length=2000)
    history: list[NdaChatMessage] = Field(default_factory=list, max_length=12)
    values: NdaChatValues
    aiDisclosureAccepted: bool = False


class NdaChatResponse(BaseModel):
    reply: str
    values: NdaChatValues
