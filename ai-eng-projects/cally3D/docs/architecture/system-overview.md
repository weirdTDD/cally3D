# System overview

## Current components

- **Expo mobile app:** owns presentation, local form state and session-aware navigation. TanStack Query handles API state; Supabase JS handles Auth.
- **FastAPI:** versioned application boundary for profile/workspace bootstrap and journal operations. It validates inputs, derives the user identity, and does not contain a second password system.
- **Supabase Auth:** registration, email confirmation, sign-in, refresh and sign-out. The API asks the Auth `/user` endpoint to validate every protected request's access token.
- **PostgreSQL / PostgREST:** relational data access. FastAPI forwards the verified user's bearer token and public anon key, so PostgREST applies the caller's RLS policies.
- **Supabase Storage, PostGIS and AI providers:** not yet wired into this foundation.

## Request and identity flow

1. The mobile app signs up or signs in using Supabase JS. Supabase session persistence uses Expo SecureStore.
2. The app requests the versioned FastAPI endpoint with the access token in the `Authorization: Bearer` header.
3. FastAPI validates the token with Supabase Auth `/auth/v1/user`. The user UUID is taken only from that verified response.
4. The FastAPI data gateway forwards the original user's token plus the public Supabase anon key to PostgREST.
5. PostgreSQL RLS independently scopes operations to `auth.uid()`. The migration additionally validates workspace ownership for journal writes.

The backend does not use a Supabase service-role key or connect directly to PostgreSQL in this slice. This avoids bypassing RLS and avoids transaction-local JWT claim plumbing. The trade-off is an extra Supabase Auth network request per protected API request and dependence on Supabase Auth/Data API availability.

## Error, configuration and logging

Configuration is read from environment variables and does not contain checked-in credentials. API errors use `{ "error": { "code", "message", "details" } }`. Upstream Supabase error details are not returned to callers. CORS is restricted to configured origins. The API currently logs startup-level information only and does not log tokens or journal contents.

## Boundaries for future capabilities

Keep original journal records distinct from project contributions, project-native observations and AI results. Media files belong in private object storage with metadata in PostgreSQL. Geographic coordinates need provenance and a declared SRID. FastAPI should own complex invitation, AI job, review and report workflows; Postgres RLS remains the database safety layer. AI outputs must be evidence-linked and remain separate from any professional conclusion.
