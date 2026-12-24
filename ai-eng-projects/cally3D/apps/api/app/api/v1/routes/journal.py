from datetime import UTC, datetime
from uuid import UUID

from fastapi import APIRouter, Depends, Query, Response, status

from app.core.errors import ApiError
from app.core.security import AuthenticatedUser, get_current_user
from app.core.supabase import SupabaseGateway
from app.dependencies import get_user_gateway
from app.schemas import JournalEntry, JournalEntryCreate, JournalEntryPage, JournalEntryUpdate

router = APIRouter()


async def _workspace_id(gateway: SupabaseGateway, owner_id: UUID) -> UUID:
    result = await gateway.request(
        "GET",
        "personal_workspaces",
        params={"select": "id", "owner_id": f"eq.{owner_id}", "limit": 1},
    )
    if not isinstance(result, list) or not result:
        raise ApiError(
            409, "workspace_required", "Create your personal workspace before adding entries."
        )
    return UUID(result[0]["id"])


@router.get("", response_model=JournalEntryPage)
async def list_entries(
    limit: int = Query(default=25, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    user: AuthenticatedUser = Depends(get_current_user),
    gateway: SupabaseGateway = Depends(get_user_gateway),
) -> JournalEntryPage:
    result = await gateway.request(
        "GET",
        "journal_entries",
        params={
            "select": "*",
            "owner_id": f"eq.{user.id}",
            "order": "occurred_at.desc,created_at.desc",
            "limit": limit,
            "offset": offset,
        },
    )
    if not isinstance(result, list):
        raise ApiError(502, "data_service_error", "Could not retrieve journal entries.")
    return JournalEntryPage(
        items=[JournalEntry.model_validate(item) for item in result],
        limit=limit,
        offset=offset,
    )


@router.post("", response_model=JournalEntry, status_code=status.HTTP_201_CREATED)
async def create_entry(
    payload: JournalEntryCreate,
    user: AuthenticatedUser = Depends(get_current_user),
    gateway: SupabaseGateway = Depends(get_user_gateway),
) -> JournalEntry:
    now = datetime.now(UTC)
    result = await gateway.request(
        "POST",
        "journal_entries",
        params={"select": "*"},
        body={
            "workspace_id": str(await _workspace_id(gateway, user.id)),
            "owner_id": str(user.id),
            "title": payload.title,
            "body": payload.body,
            "entry_type": payload.entry_type,
            "occurred_at": (payload.occurred_at or now).isoformat(),
        },
        prefer="return=representation",
    )
    return JournalEntry.model_validate(_first(result))


@router.get("/{entry_id}", response_model=JournalEntry)
async def get_entry(
    entry_id: UUID,
    user: AuthenticatedUser = Depends(get_current_user),
    gateway: SupabaseGateway = Depends(get_user_gateway),
) -> JournalEntry:
    result = await gateway.request(
        "GET",
        "journal_entries",
        params={"select": "*", "id": f"eq.{entry_id}", "owner_id": f"eq.{user.id}", "limit": 1},
    )
    return JournalEntry.model_validate(_first(result, not_found=True))


@router.patch("/{entry_id}", response_model=JournalEntry)
async def update_entry(
    entry_id: UUID,
    payload: JournalEntryUpdate,
    user: AuthenticatedUser = Depends(get_current_user),
    gateway: SupabaseGateway = Depends(get_user_gateway),
) -> JournalEntry:
    changes = payload.model_dump(exclude_unset=True)
    if not changes:
        raise ApiError(422, "empty_update", "Provide at least one field to update.")
    result = await gateway.request(
        "PATCH",
        "journal_entries",
        params={"select": "*", "id": f"eq.{entry_id}", "owner_id": f"eq.{user.id}"},
        body=changes,
        prefer="return=representation",
    )
    return JournalEntry.model_validate(_first(result, not_found=True))


@router.delete("/{entry_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_entry(
    entry_id: UUID,
    user: AuthenticatedUser = Depends(get_current_user),
    gateway: SupabaseGateway = Depends(get_user_gateway),
) -> Response:
    result = await gateway.request(
        "DELETE",
        "journal_entries",
        params={"id": f"eq.{entry_id}", "owner_id": f"eq.{user.id}", "select": "id"},
        prefer="return=representation",
    )
    if not isinstance(result, list) or not result:
        raise ApiError(404, "journal_entry_not_found", "Journal entry not found.")
    return Response(status_code=status.HTTP_204_NO_CONTENT)


def _first(value: list[dict] | dict | None, not_found: bool = False) -> dict:
    if isinstance(value, list) and value:
        return value[0]
    if isinstance(value, dict):
        return value
    if not_found:
        raise ApiError(404, "journal_entry_not_found", "Journal entry not found.")
    raise ApiError(502, "data_service_error", "Could not save the journal entry.")
