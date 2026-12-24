from fastapi import APIRouter, Depends

from app.core.errors import ApiError
from app.core.security import AuthenticatedUser, get_current_user
from app.core.supabase import SupabaseGateway
from app.dependencies import get_user_gateway
from app.schemas import BootstrapResponse, PersonalWorkspace, Profile

router = APIRouter()


def _one_record(value: list[dict] | dict | None, resource: str) -> dict:
    if isinstance(value, list) and value:
        return value[0]
    if isinstance(value, dict):
        return value
    raise ApiError(502, "data_service_error", f"Could not retrieve {resource}.")


@router.get("/me", response_model=Profile)
async def get_profile(
    user: AuthenticatedUser = Depends(get_current_user),
    gateway: SupabaseGateway = Depends(get_user_gateway),
) -> Profile:
    result = await gateway.request(
        "GET",
        "profiles",
        params={"select": "id,display_name,avatar_url", "id": f"eq.{user.id}", "limit": 1},
    )
    if not isinstance(result, list) or not result:
        raise ApiError(404, "profile_not_found", "Your profile has not been provisioned yet.")
    return Profile.model_validate(result[0])


@router.post("/me/bootstrap", response_model=BootstrapResponse)
async def bootstrap_workspace(
    user: AuthenticatedUser = Depends(get_current_user),
    gateway: SupabaseGateway = Depends(get_user_gateway),
) -> BootstrapResponse:
    metadata_name = user.user_metadata.get("display_name") or user.user_metadata.get("full_name")
    display_name = metadata_name if isinstance(metadata_name, str) else None
    if not display_name and user.email:
        display_name = user.email.split("@", 1)[0]
    profile_result = await gateway.request(
        "POST",
        "profiles",
        params={"on_conflict": "id", "select": "id,display_name,avatar_url"},
        body={"id": str(user.id), "display_name": display_name},
        prefer="resolution=merge-duplicates,return=representation",
    )
    workspace_result = await gateway.request(
        "POST",
        "personal_workspaces",
        params={"on_conflict": "owner_id", "select": "id,owner_id"},
        body={"owner_id": str(user.id)},
        prefer="resolution=merge-duplicates,return=representation",
    )
    return BootstrapResponse(
        profile=Profile.model_validate(_one_record(profile_result, "profile")),
        workspace=PersonalWorkspace.model_validate(
            _one_record(workspace_result, "personal workspace")
        ),
    )


@router.get("/me/workspace", response_model=PersonalWorkspace)
async def get_workspace(
    user: AuthenticatedUser = Depends(get_current_user),
    gateway: SupabaseGateway = Depends(get_user_gateway),
) -> PersonalWorkspace:
    result = await gateway.request(
        "GET",
        "personal_workspaces",
        params={"select": "id,owner_id", "owner_id": f"eq.{user.id}", "limit": 1},
    )
    if not isinstance(result, list) or not result:
        raise ApiError(404, "workspace_not_found", "Your personal workspace has not been created.")
    return PersonalWorkspace.model_validate(result[0])
