# Architecture decisions

## 1. FastAPI is the application API

FastAPI owns request validation and the personal-workspace/journal contract. The mobile app does not directly orchestrate domain writes. Versioning starts at `/api/v1`.

## 2. Supabase Auth is identity authority

The app delegates credentials and sessions to Supabase Auth. FastAPI validates each bearer token through Supabase's Auth user endpoint rather than implementing a second identity system or hard-coding JWT algorithms. Access tokens are forwarded only to Supabase services.

## 3. User-scoped PostgREST, not service-role CRUD

The API uses the Supabase public anon key plus the authenticated user's bearer token for PostgREST calls. RLS therefore executes as the caller. A privileged service-role connection is intentionally absent. This also avoids direct SQLAlchemy sessions that would need carefully scoped transaction claims.

## 4. Supabase migrations are schema authority

Database DDL, constraints, indexes and RLS live in `supabase/migrations`. Alembic and SQLAlchemy are not added because this implementation uses PostgREST and has no direct SQL access requirement. If future domain operations need direct SQL, introduce a deliberate transaction/RLS strategy before adding it.

## 5. Personal ownership is separate from sharing

`profiles` references `auth.users`; one `personal_workspaces` record belongs to each profile; each `journal_entries` row stores both owner and workspace references. A composite foreign key ensures those references identify the same workspace owner. Journal policies never allow project users to read the entry. Future sharing must add an explicit contribution association and separate project access policy without changing ownership.

## 6. AI, media and geospatial features are deferred

The current vertical slice stores text only. Future media metadata, PostGIS coordinates, asynchronous AI jobs, human reviews and evidence-linked reports should be introduced in focused migrations and APIs once the private journal and real-user RLS tests pass.
