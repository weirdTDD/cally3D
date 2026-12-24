from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, field_validator


class Profile(BaseModel):
    id: UUID
    display_name: str | None = None
    avatar_url: str | None = None


class PersonalWorkspace(BaseModel):
    id: UUID
    owner_id: UUID


class BootstrapResponse(BaseModel):
    profile: Profile
    workspace: PersonalWorkspace


class JournalEntryCreate(BaseModel):
    title: str = Field(min_length=1, max_length=120)
    body: str = Field(min_length=1, max_length=20_000)
    occurred_at: datetime | None = None
    entry_type: Literal["note"] = "note"

    @field_validator("title", "body")
    @classmethod
    def must_not_be_whitespace(cls, value: str) -> str:
        if not value.strip():
            raise ValueError("This field must not be blank.")
        return value.strip()

    @field_validator("occurred_at")
    @classmethod
    def timezone_required(cls, value: datetime | None) -> datetime | None:
        if value is None:
            raise ValueError("This field must not be null.")
        if value.tzinfo is None:
            raise ValueError("A timezone is required.")
        return value

    model_config = ConfigDict(extra="forbid")


class JournalEntryUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=120)
    body: str | None = Field(default=None, min_length=1, max_length=20_000)
    occurred_at: datetime | None = None

    @field_validator("title", "body")
    @classmethod
    def optional_text_must_not_be_whitespace(cls, value: str | None) -> str | None:
        if value is None:
            raise ValueError("This field must not be null.")
        if not value.strip():
            raise ValueError("This field must not be blank.")
        return value.strip()

    @field_validator("occurred_at")
    @classmethod
    def timezone_required(cls, value: datetime | None) -> datetime | None:
        if value is None:
            raise ValueError("This field must not be null.")
        if isinstance(value, datetime) and value.tzinfo is None:
            raise ValueError("A timezone is required.")
        return value

    model_config = ConfigDict(extra="forbid")


class JournalEntry(BaseModel):
    id: UUID
    workspace_id: UUID
    owner_id: UUID
    title: str
    body: str
    entry_type: Literal["note"]
    occurred_at: datetime
    created_at: datetime
    updated_at: datetime


class JournalEntryPage(BaseModel):
    items: list[JournalEntry]
    limit: int
    offset: int
