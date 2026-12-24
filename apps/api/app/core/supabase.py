from collections.abc import AsyncIterator

import httpx
from fastapi import Depends

from app.core.config import Settings, get_settings
from app.core.errors import ApiError


async def get_http_client() -> AsyncIterator[httpx.AsyncClient]:
    async with httpx.AsyncClient(timeout=httpx.Timeout(10.0)) as client:
        yield client


class SupabaseGateway:
    def __init__(
        self,
        client: httpx.AsyncClient,
        settings: Settings,
        access_token: str | None = None,
    ) -> None:
        self.client = client
        self.settings = settings
        self.access_token = access_token

    def _headers(self, prefer: str | None = None) -> dict[str, str]:
        if not self.settings.supabase_url or not self.settings.supabase_anon_key:
            raise ApiError(
                503,
                "supabase_not_configured",
                "Supabase is not configured for this environment.",
            )
        headers = {
            "apikey": self.settings.supabase_anon_key,
            "Authorization": f"Bearer {self.access_token or self.settings.supabase_anon_key}",
        }
        if prefer:
            headers["Prefer"] = prefer
        return headers

    async def verify_user(self) -> dict[str, object]:
        try:
            response = await self.client.get(
                f"{self.settings.supabase_url}/auth/v1/user",
                headers=self._headers(),
            )
        except httpx.TimeoutException:
            raise ApiError(
                504, "identity_provider_timeout", "Session verification timed out."
            ) from None
        except httpx.RequestError:
            raise ApiError(
                502, "identity_provider_unavailable", "Could not verify your session."
            ) from None
        if response.status_code in (401, 403):
            raise ApiError(401, "invalid_session", "Your session is invalid or has expired.")
        if response.is_error:
            raise ApiError(502, "identity_provider_unavailable", "Could not verify your session.")
        try:
            user = response.json()
        except ValueError:
            raise ApiError(
                502, "identity_provider_unavailable", "Could not verify your session."
            ) from None
        if not isinstance(user, dict) or not user.get("id"):
            raise ApiError(401, "invalid_session", "Your session is invalid or has expired.")
        return user

    async def request(
        self,
        method: str,
        resource: str,
        *,
        params: dict[str, str | int] | None = None,
        body: dict | None = None,
        prefer: str | None = None,
    ) -> list[dict] | dict | None:
        try:
            response = await self.client.request(
                method,
                f"{self.settings.supabase_url}/rest/v1/{resource}",
                params=params,
                json=body,
                headers=self._headers(prefer),
            )
        except httpx.TimeoutException:
            raise ApiError(
                504, "data_service_timeout", "The data service did not respond in time."
            ) from None
        except httpx.RequestError:
            raise ApiError(
                502, "data_service_unavailable", "The data service could not be reached."
            ) from None
        if response.status_code in (401, 403):
            raise ApiError(
                403, "data_access_denied", "You do not have permission to access this data."
            )
        if response.status_code == 409:
            raise ApiError(
                409, "resource_conflict", "The requested change conflicts with existing data."
            )
        if response.is_error:
            raise ApiError(
                502, "data_service_error", "The data service could not complete the request."
            )
        if not response.content:
            return None
        try:
            return response.json()
        except ValueError:
            raise ApiError(
                502, "data_service_error", "The data service returned an invalid response."
            ) from None


async def get_gateway(
    client: httpx.AsyncClient = Depends(get_http_client),
    settings: Settings = Depends(get_settings),
) -> SupabaseGateway:
    return SupabaseGateway(client, settings)
