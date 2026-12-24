from dataclasses import dataclass, field
from uuid import UUID

import httpx
from fastapi import Depends
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from app.core.config import Settings, get_settings
from app.core.errors import ApiError
from app.core.supabase import SupabaseGateway, get_http_client

bearer_scheme = HTTPBearer(auto_error=False)


@dataclass(frozen=True)
class AuthenticatedUser:
    id: UUID
    email: str | None
    access_token: str = field(repr=False)
    user_metadata: dict[str, object]


async def get_current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    client: httpx.AsyncClient = Depends(get_http_client),
    settings: Settings = Depends(get_settings),
) -> AuthenticatedUser:
    if credentials is None or credentials.scheme.lower() != "bearer":
        raise ApiError(401, "authentication_required", "Sign in to continue.")

    gateway = SupabaseGateway(client, settings, credentials.credentials)
    user = await gateway.verify_user()
    try:
        user_id = UUID(user["id"])
    except (ValueError, TypeError):
        raise ApiError(401, "invalid_session", "Your session is invalid or has expired.") from None
    metadata = user.get("user_metadata")
    return AuthenticatedUser(
        id=user_id,
        email=user.get("email"),
        access_token=credentials.credentials,
        user_metadata=metadata if isinstance(metadata, dict) else {},
    )
