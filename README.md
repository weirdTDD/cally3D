# Cally3D

Cally3D is an individual-centred platform for personal records, deliberate sharing and project collaboration. The first implementation is a private personal workspace and journal; it does not automatically share entries with any project.

## What is implemented

- Expo / React Native mobile application with email registration, sign-in, session persistence, password reset email requests and protected routes.
- FastAPI `/api/v1` backend that validates access tokens through Supabase Auth and uses the caller's token for all PostgREST data access.
- Initial Supabase migration for profiles, one personal workspace per user and private text journal entries, with Row Level Security.
- Journal create, list, read, edit and delete operations, plus mobile home/timeline screens.
- Backend tests for authentication requirements, validation, owner-derived creation and two-user read/update/delete isolation at the API boundary.

Projects, invitations, sharing, media, AI, maps and reporting are planned next phases, not implemented product features.

## Technology

- Mobile: Expo SDK 53 baseline, React Native 0.79, TypeScript, Expo Router, TanStack Query, React Hook Form, Zod, Supabase JS and SecureStore.
- Backend: Python 3.11+, FastAPI, Pydantic Settings and HTTPX.
- Data/auth: Supabase Auth, PostgreSQL and RLS; migrations managed by Supabase CLI.

The backend uses Supabase's authenticated Auth and PostgREST endpoints rather than a privileged database connection. This deliberately keeps the user's JWT in the request path so database RLS is evaluated as that user. Direct SQLAlchemy/Alembic access is not introduced for this slice.

## Repository structure

```text
apps/
  api/                 FastAPI application and tests
  mobile/              Expo Router application
supabase/
  migrations/          PostgreSQL schema and RLS
docs/
  architecture/        System design and decisions
  database/            ERD and data dictionary
  api/                 Endpoint contracts
```

## Prerequisites

- Python 3.11 or newer.
- uv.
- Node.js compatible with Expo SDK 53 and npm.
- Supabase CLI (local Supabase CLI is optional when using a hosted project).
- A Supabase project with Auth enabled. Local development uses Docker through `supabase start`.

## Reproduce the locked development environment

Run each block from the repository root. These checks need no Supabase credentials. Use a clean shell without live Supabase settings for the mocked backend tests.

Install backend development dependencies and check the API against `apps/api/uv.lock`.

```bash
cd apps/api
uv sync --locked --extra dev
uv run --locked --extra dev pytest
uv run --locked --extra dev ruff check app tests
```

Install mobile dependencies from `apps/mobile/package-lock.json`, run the component tests and check TypeScript and Expo compatibility.

```bash
cd apps/mobile
npm ci --no-audit --no-fund
npm test -- --runInBand
npm run typecheck
EXPO_NO_DOTENV=1 npx expo install --check
```

The journal form tests exercise validation, saving and editing with a fresh query cache per test. They mock API requests and navigation, so they require no account, running backend or device. Run just this suite with `npm test -- --runInBand EntryForm` from `apps/mobile`.

`npm ci` replaces the local `node_modules` directory. Run `npm audit` separately for a registry advisory report. If a lockfile check fails, investigate the mismatch before changing versions. Review intentional dependency updates together with their manifest and lockfile diffs.

See the [development baseline](docs/testing/baseline.md) for recorded results and outstanding checks. The API tests use a mocked Supabase HTTP boundary. Verify RLS separately with two real user tokens against an isolated local or staging database.

## Environment for running the app

Copy `.env.example` to `.env` at the project root and provide the Supabase project URL and public anon/publishable key. These are client-public values; do not put a service-role key or OpenAI key in the mobile environment.

For local Supabase, start the stack and check its status. Use an isolated development database with the [workspace migration](supabase/migrations/20261224000100_personal_workspace_journal.sql) applied. A database reset can erase local data and is unnecessary for the mocked checks.

```bash
supabase start
supabase status
```

Use the local API URL and anon key printed by `supabase status` in `.env`. For a physical device, use your development machine's LAN address for `EXPO_PUBLIC_API_URL` (and the reachable local Supabase URL); `localhost` on a phone refers to the phone.

## Run the backend

```bash
cd apps/api
set -a
source ../../.env
set +a
uv run --locked --extra dev uvicorn app.main:app --reload
```

The API listens on `http://localhost:8000`. Health: `GET /health`; OpenAPI: `http://localhost:8000/docs`.

## Run the mobile app

After the locked setup, create `apps/mobile/.env` if absent. Use only the three `EXPO_PUBLIC_*` variables listed in the root example. Set the public Supabase URL, public anon key and reachable API URL before starting Expo.

```bash
cd apps/mobile
npm run start
```

Use the Expo Go-compatible features for this first slice; SecureStore may require a development build depending on the target Expo client and environment. Native builds persist Supabase sessions in Expo SecureStore. Web builds use the Supabase SDK’s default storage.

## Data privacy and next milestone

All journal operations require Supabase Auth. FastAPI validates the bearer token against Supabase Auth, derives the owner from the verified identity, and forwards that bearer token to PostgREST. The migration applies owner-specific RLS policies and ties every entry's workspace and owner together with foreign keys. A future project contribution must be a separate explicit relation; changing a journal entry's visibility is not part of this design.

Recommended next milestone: finish the two-account Supabase integration verification, then add project membership and explicit contribution records in a separate migration before building project-scoped observations or media.
