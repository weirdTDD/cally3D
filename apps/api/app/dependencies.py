import httpx
from fastapi import Depends

from app.core.config import Settings, get_settings
from app.core.security import AuthenticatedUser, get_current_user
from app.core.supabase import SupabaseGateway, get_http_client


async def get_user_gateway(
    user: AuthenticatedUser = Depends(get_current_user),
    client: httpx.AsyncClient = Depends(get_http_client),
    settings: Settings = Depends(get_settings),
) -> SupabaseGateway:
    return SupabaseGateway(client, settings, user.access_token)
