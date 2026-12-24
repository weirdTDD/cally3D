# Initial ERD and data dictionary

```mermaid
erDiagram
    AUTH_USERS ||--|| PROFILES : identifies
    PROFILES ||--|| PERSONAL_WORKSPACES : owns
    PERSONAL_WORKSPACES ||--o{ JOURNAL_ENTRIES : contains
    PROFILES ||--o{ JOURNAL_ENTRIES : authors

    AUTH_USERS {
        uuid id PK
    }
    PROFILES {
        uuid id PK,FK
        text display_name
        text avatar_url
        timestamptz created_at
        timestamptz updated_at
    }
    PERSONAL_WORKSPACES {
        uuid id PK
        uuid owner_id FK,UK
        timestamptz created_at
        timestamptz updated_at
    }
    JOURNAL_ENTRIES {
        uuid id PK
        uuid workspace_id FK
        uuid owner_id FK
        text title
        text body
        text entry_type
        timestamptz occurred_at
        timestamptz created_at
        timestamptz updated_at
    }
```

## Entities and constraints

- **profiles:** one application profile per Supabase Auth user. Profile ID is the Auth UUID; no password or credential data is copied.
- **personal_workspaces:** exactly one row per owner (`owner_id` unique). Independent of project membership.
- **journal_entries:** `note` type only in the first slice; title is 1–120 trimmed characters and body is 1–20,000 trimmed characters. `(workspace_id, owner_id)` references the same workspace owner. Timeline index starts with owner then occurred/created timestamps.

All timestamps are `timestamptz`. RLS is enabled on all three public tables. Reads and changes require the matching authenticated owner; journal inserts and updates also require a workspace owned by that identity. Deleting a profile cascades through personal data in the current schema; account deletion/retention operations still need an explicit product policy.

## Future relations (not implemented)

Do not add an unconstrained polymorphic evidence ID as the only relationship. Proposed future additions include `media_assets` (private object key and metadata), `projects`, `project_members`, `project_invitations`, `shared_contributions` (source journal FK plus project/shared-space destination FK), `observations`, `processing_jobs`, `ai_processing_results`, `ai_reviews`, `reports`, `report_evidence` and `audit_logs`. Project membership and authorship remain separate. Spatial points should use PostGIS SRID 4326 with location provenance.
