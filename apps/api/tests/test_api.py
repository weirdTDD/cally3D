import json
from uuid import UUID, uuid4

import httpx
import pytest
from pydantic import ValidationError

from app.core.config import Settings, get_settings
from app.core.supabase import get_http_client
from app.main import app

USER_A = "11111111-1111-4111-8111-111111111111"
USER_B = "44444444-4444-4444-8444-444444444444"
ENTRY_ID = "22222222-2222-4222-8222-222222222222"
WORKSPACE_ID = "33333333-3333-4333-8333-333333333333"


@pytest.fixture
async def client():
    async def mock_request(request: httpx.Request) -> httpx.Response:
        token = request.headers.get("authorization", "").removeprefix("Bearer ")
        if request.url.path.endswith("/auth/v1/user"):
            if token == "network-down":
                raise httpx.ConnectError("unavailable", request=request)
            if token == "auth-timeout":
                raise httpx.ReadTimeout("timeout", request=request)
            if token == "bad-json":
                return httpx.Response(200, content=b"not-json")
            if token in {"valid-user-a", "valid-user-b"}:
                user_id = USER_A if token == "valid-user-a" else USER_B
                metadata = {"display_name": "A User"} if user_id == USER_A else {}
                return httpx.Response(
                    200,
                    json={
                        "id": user_id,
                        "email": f"{token[-1]}@example.com",
                        "user_metadata": metadata,
                    },
                )
            return httpx.Response(401, json={"message": "invalid token"})

        assert token in {"valid-user-a", "valid-user-b"}
        assert request.headers.get("apikey") == "public-test-key"
        if request.url.params.get("offset") == "99":
            raise httpx.ConnectError("unavailable", request=request)
        owner_id = USER_A if token == "valid-user-a" else USER_B
        path = request.url.path

        if path.endswith("/rest/v1/profiles"):
            if request.method == "POST":
                profile = json.loads(request.content)
                return httpx.Response(
                    200,
                    json=[
                        {
                            "id": profile["id"],
                            "display_name": profile.get("display_name"),
                            "avatar_url": None,
                        }
                    ],
                )
            if request.url.params.get("id") != f"eq.{owner_id}":
                return httpx.Response(200, json=[])
            return httpx.Response(
                200,
                json=[
                    {
                        "id": owner_id,
                        "display_name": "A User" if owner_id == USER_A else "b",
                        "avatar_url": None,
                    }
                ],
            )
        if path.endswith("/rest/v1/personal_workspaces"):
            return httpx.Response(
                200,
                json=[{"id": WORKSPACE_ID, "owner_id": owner_id}],
            )
        if path.endswith("/rest/v1/journal_entries"):
            entry = {
                "id": ENTRY_ID,
                "workspace_id": WORKSPACE_ID,
                "owner_id": USER_A,
                "title": "Site walk",
                "body": "Recorded privately",
                "entry_type": "note",
                "occurred_at": "2026-12-24T12:00:00Z",
                "created_at": "2026-12-24T12:00:00Z",
                "updated_at": "2026-12-24T12:00:00Z",
            }
            if request.method == "POST":
                payload = json.loads(request.content)
                assert payload["owner_id"] == USER_A
                assert payload["workspace_id"] == WORKSPACE_ID
                return httpx.Response(201, json=[{**entry, **payload, "id": str(uuid4())}])

            if request.url.params.get("owner_id") != f"eq.{owner_id}":
                return httpx.Response(200, json=[])
            if owner_id != USER_A:
                return httpx.Response(200, json=[])
            if request.method == "PATCH":
                return httpx.Response(200, json=[{**entry, **json.loads(request.content)}])
            if request.method == "DELETE":
                return httpx.Response(200, json=[entry])
            if request.method == "GET":
                return httpx.Response(200, json=[entry])

        return httpx.Response(200, json=[])

    async def mock_http_client():
        async with httpx.AsyncClient(transport=httpx.MockTransport(mock_request)) as test_client:
            yield test_client

    app.dependency_overrides[get_http_client] = mock_http_client
    app.dependency_overrides[get_settings] = lambda: Settings(
        supabase_url="https://unit-test.supabase.co",
        supabase_anon_key="public-test-key",
    )
    async with httpx.AsyncClient(
        transport=httpx.ASGITransport(app=app),
        base_url="http://test",
    ) as test_client:
        yield test_client
    app.dependency_overrides.clear()


def auth(token: str = "valid-user-a") -> dict[str, str]:
    return {"Authorization": f"Bearer {token}"}


async def test_health_is_public(client):
    response = await client.get("/health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok"}


async def test_protected_route_rejects_missing_session(client):
    response = await client.get("/api/v1/journal-entries")
    assert response.status_code == 401
    assert response.json()["error"]["code"] == "authentication_required"


async def test_protected_route_rejects_invalid_session(client):
    response = await client.get("/api/v1/journal-entries", headers=auth("invalid"))
    assert response.status_code == 401


async def test_protected_route_reports_missing_supabase_configuration(client):
    app.dependency_overrides[get_settings] = lambda: Settings()
    response = await client.get("/api/v1/journal-entries", headers=auth())
    assert response.status_code == 503
    assert response.json()["error"]["code"] == "supabase_not_configured"


@pytest.mark.parametrize(
    ("token", "expected_status", "expected_code"),
    [
        ("network-down", 502, "identity_provider_unavailable"),
        ("auth-timeout", 504, "identity_provider_timeout"),
        ("bad-json", 502, "identity_provider_unavailable"),
    ],
)
async def test_auth_provider_failures_are_safe(client, token, expected_status, expected_code):
    response = await client.get(
        "/api/v1/journal-entries",
        headers=auth(token),
    )
    assert response.status_code == expected_status
    assert response.json()["error"]["code"] == expected_code
    assert "not-json" not in response.text


def test_invalid_supabase_url_is_rejected():
    with pytest.raises(ValidationError):
        Settings(supabase_url="not-a-url")


async def test_bootstrap_creates_profile_and_workspace(client):
    response = await client.post("/api/v1/me/bootstrap", headers=auth())
    assert response.status_code == 200
    assert response.json()["profile"]["display_name"] == "A User"
    assert response.json()["workspace"]["owner_id"] == USER_A


async def test_profile_and_workspace_are_retrievable(client):
    profile = await client.get("/api/v1/me", headers=auth())
    workspace = await client.get("/api/v1/me/workspace", headers=auth())
    assert profile.status_code == 200
    assert profile.json()["id"] == USER_A
    assert workspace.status_code == 200
    assert workspace.json()["owner_id"] == USER_A


async def test_create_and_list_entries(client):
    created = await client.post(
        "/api/v1/journal-entries",
        headers=auth(),
        json={"title": "Site walk", "body": "Recorded privately"},
    )
    assert created.status_code == 201
    record = created.json()
    assert UUID(record["owner_id"]) == UUID(USER_A)
    assert UUID(record["workspace_id"]) == UUID(WORKSPACE_ID)

    listed = await client.get("/api/v1/journal-entries", headers=auth())
    assert listed.status_code == 200
    assert listed.json()["items"][0]["id"] == ENTRY_ID


async def test_owner_can_read_update_and_delete_entry(client):
    url = f"/api/v1/journal-entries/{ENTRY_ID}"
    fetched = await client.get(url, headers=auth())
    assert fetched.status_code == 200

    updated = await client.patch(url, headers=auth(), json={"title": "Updated"})
    assert updated.status_code == 200
    assert updated.json()["title"] == "Updated"

    deleted = await client.delete(url, headers=auth())
    assert deleted.status_code == 204


async def test_data_service_connection_failure_is_reported(client):
    response = await client.get(
        "/api/v1/journal-entries?offset=99",
        headers=auth(),
    )
    assert response.status_code == 502
    assert response.json()["error"]["code"] == "data_service_unavailable"


@pytest.mark.parametrize(
    ("method", "body"),
    [
        ("GET", None),
        ("PATCH", {"title": "Changed"}),
        ("DELETE", None),
    ],
)
async def test_second_user_cannot_read_update_or_delete_entry(client, method, body):
    response = await client.request(
        method,
        f"/api/v1/journal-entries/{ENTRY_ID}",
        headers=auth("valid-user-b"),
        **({"json": body} if body is not None else {}),
    )
    assert response.status_code == 404


async def test_blank_or_client_owned_fields_are_rejected(client):
    blank = await client.post(
        "/api/v1/journal-entries",
        headers=auth(),
        json={"title": " ", "body": "body"},
    )
    assert blank.status_code == 422
    assert blank.json()["error"]["code"] == "validation_error"

    attempted_owner_override = await client.post(
        "/api/v1/journal-entries",
        headers=auth(),
        json={
            "title": "Note",
            "body": "Body",
            "owner_id": USER_B,
        },
    )
    assert attempted_owner_override.status_code == 422
