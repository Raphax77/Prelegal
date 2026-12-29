"""HTTP request and response schemas."""

from pydantic import BaseModel, Field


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
