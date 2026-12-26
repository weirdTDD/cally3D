# Cally3D development baseline

**December 26, 2026 · Commit 01 assessment · Linux x86_64**

Tested application revision `df577e8` on `main` before any dependency changes. Both locked installations succeeded. TypeScript, pytest and Ruff passed. Expo compatibility and npm advisory checks returned findings.

## Reproduction

Follow [locked setup in the README](../../README.md#reproduce-the-locked-development-environment). Start with the tracked manifests and locks at `df577e8d6a986e85179ffad7a2468a7428ed5f1e`. No live account or database was used.

| Environment | Versions |
|---|---|
| Mobile | Node 22.22.1, npm 9.2.0, TypeScript 5.8.3, Expo 53.0.27, React Native 0.79.5 |
| API | CPython 3.14.4, uv 0.14.0, pytest 8.4.2, pytest-asyncio 0.26.0, Ruff 0.17.8 |

uv was installed temporarily under `/tmp`. Future shells need uv on PATH. The generated `apps/api/.venv` and `apps/mobile/node_modules` are local and ignored. The sandbox required additional access for registry downloads and localhost serving.

## Results

| Directory | Command | Outcome |
|---|---|---|
| `apps/mobile` | `npm ci --no-audit --no-fund` | Passed, 727 packages added. npm emitted deprecation warnings. |
| `apps/mobile` | `npm run typecheck` | Passed, no TypeScript errors. |
| `apps/mobile` | `CI=1 EXPO_NO_TELEMETRY=1 npx expo install --check` | Exit 1. Both the local map and network-enabled check expect React Native 0.79.6. The repository pins 0.79.5. |
| `apps/mobile` | `npm audit --json` | Exit 1. Six high and 18 moderate findings. No critical or low findings. |
| `apps/api` | `uv sync --locked --extra dev` | Passed, 33 packages resolved and 32 installed. |
| `apps/api` | `uv run --locked --extra dev pytest` | 17 passed with 145 warnings, including asyncio policy deprecations in pytest-asyncio. |
| `apps/api` | `uv run --locked --extra dev ruff check app tests` | Passed. |

## Follow-up decisions

- Review the React Native patch mismatch separately. Re-run Expo validation, typecheck and device smoke tests if a patch is approved.
- Review the high findings for direct dependencies `query-string` and `zod`, and transitive packages `decode-uri-component`, `image-size`, `postcss` and `tar`. Inspect dependency paths and runtime reachability before selecting fixes. The 24 package findings are a dated registry snapshot. No automatic fixes were applied.
- Recheck async test warnings when updating the Python testing stack. Keep the two-account database verification separate from the [mocked API suite](../../apps/api/tests/test_api.py).

## Verification limits

No native build, emulator, physical-device UI, configured Supabase login, session persistence, live CRUD, migration or direct RLS check was run. The mobile project has no automated test suite at this revision.

## Verification after restart

The generated environments survived the shutdown. The temporary uv executable was absent. From `apps/api`, `.venv/bin/python -m pytest -q --disable-warnings` passed all 17 tests with 145 warnings after a sandboxed run stalled. `.venv/bin/ruff check app tests` passed. From `apps/mobile`, `npm run typecheck` passed and `CI=1 EXPO_NO_TELEMETRY=1 EXPO_OFFLINE=1 npx expo install --check` repeated the React Native mismatch. The install and registry results above are from the original run.

From the repository root, `git diff --exit-code HEAD -- apps` confirmed that tracked application files, including both manifests and lockfiles, matched `df577e8`.

### Expo web startup

Run these separately from `apps/mobile` in a clean shell with no inherited public settings. Open each localhost URL in a fresh browser session and wait for the page to render.

```bash
export CI=1 EXPO_NO_TELEMETRY=1 EXPO_NO_DOTENV=1 EXPO_OFFLINE=1
npm run start -- --localhost --port 8091 --max-workers 2

EXPO_PUBLIC_SUPABASE_URL=https://baseline.invalid \
EXPO_PUBLIC_SUPABASE_ANON_KEY=public-test-key \
EXPO_PUBLIC_API_URL=http://localhost:8000 \
npm run start -- --localhost --port 8092 --max-workers 2
```

| Settings | Observed in headless Firefox |
|---|---|
| Absent on port 8091 | The page named both missing Supabase variables, pointed to `apps/mobile/.env` and offered Retry. |
| Synthetic on port 8092 | The signed-out page showed email and password fields, Sign in, password recovery and account creation. |

The second run used a placeholder URL and key. A launch with valid project settings remains open because no development credentials were available. No sign-in was attempted.
