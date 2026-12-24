# API contracts

Base path: `/api/v1`. Protected routes require a Supabase access token: `Authorization: Bearer <access-token>`. FastAPI validates it with Supabase Auth before using its user ID.

## Endpoints

| Method | Path | Purpose |
|---|---|---|
| GET | `/health` | Public liveness response |
| GET | `/api/v1/me` | Read caller's profile |
| POST | `/api/v1/me/bootstrap` | Idempotently upsert caller's profile and one personal workspace |
| GET | `/api/v1/me/workspace` | Read caller's personal workspace |
| GET | `/api/v1/journal-entries?limit=25&offset=0` | List owner-scoped entries, newest first; limit 1–100 |
| POST | `/api/v1/journal-entries` | Create a private entry |
| GET | `/api/v1/journal-entries/{uuid}` | Read one owned entry |
| PATCH | `/api/v1/journal-entries/{uuid}` | Update title, body, or occurred_at |
| DELETE | `/api/v1/journal-entries/{uuid}` | Delete an owned entry; returns 204 |

Create body:

```json
{
  "title": "Site walk",
  "body": "Notes for my personal record",
  "entry_type": "note",
  "occurred_at": "2026-12-24T14:00:00Z"
}
```

Title/body are required, trimmed, nonblank; title max is 120 characters, body max is 20,000. `occurred_at` is optional and timezone-aware; it defaults to current UTC time. Client-supplied owner/workspace IDs are rejected as unknown fields. The server derives owner and workspace.

Journal listing response is `{ "items": [...], "limit": 25, "offset": 0 }`. Entry responses include `id`, `workspace_id`, `owner_id`, text, `entry_type`, and occurred/created/updated timestamps. A missing or non-owned entry returns 404.

Errors use:

```json
{
  "error": {
    "code": "validation_error",
    "message": "The request contains invalid data.",
    "details": [{ "field": "body.title", "message": "..." }]
  }
}
```

Status codes include 401 for missing/invalid identity, 404 for missing or non-owned resources, 409 for conflicting state, 422 for invalid input, 502 for upstream data service failures, and 503 when Supabase configuration is absent.
