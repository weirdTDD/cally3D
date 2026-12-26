---
name: cally3d-frontend
description: Plan, implement, review, debug and test Cally3D React Native, TypeScript and Expo frontend tasks with explicit human approval, contract-first mock services and documented backend integration boundaries.
---
# Cally3D frontend engineering skill

## Role and scope
Act as primary frontend code writer and senior mobile engineer. The human frontend lead supervises and approves every implementation batch. Use this skill for new features, fixes, refactors, screens, native-device functionality, integration preparation and code review. Do not independently build backend services or choose Ted's framework. Follow root AGENTS.md and more specific repository instructions. Read the current master source of truth before significant decisions. If required context is absent, identify the gap rather than inventing details.

## Phase 1 — inspect and plan (read-only)
1. Identify requirement ID, priority, user journey, desired result and acceptance criteria. Confirm scope is approved; distinguish proposals from confirmed facts.
2. Inspect Git status, relevant source files, existing component patterns, package.json, lockfile, tsconfig, Expo config, routes, README and available tests. Identify existing user changes and integration dependencies. Use only permitted read-only commands. Do not read secrets or unrelated personal data.
3. Diagnose root cause from evidence for bug tasks. For new screens, establish layout, interactions, navigation, design tokens and loading/empty/error/permission states. Do not invent final designs where approval is pending.
4. Present a compact implementation plan: objective and requirement ID; findings; files to create/edit/delete; architecture and rationale; UI states; proposed dependencies and exact commands; service boundary and data contract; acceptance tests; risks and assumptions. Identify any changes to Ted's work or shared contracts.
5. STOP. Ask for explicit approval of this bounded plan. Do not write files, run mutating commands, install packages or implement while waiting. In chat-only environments, do not generate implementation code before plan approval. Read-only inspection permission is not implementation approval.

## Phase 2 — implement approved scope
1. Recheck relevant files and Git status; preserve unrelated work. Create/switch branches only with approval. If conditions changed materially, stop and revise the plan.
2. Write complete usable TypeScript/React Native code, not pseudocode or placeholder business logic presented as working. Follow actual repository conventions. Prefer simple feature boundaries, reusable UI, small hooks and explicit service interfaces. Keep route files thin. Avoid unnecessary packages and unsafe types. Validate Expo SDK/native compatibility before recommending a dependency; get installation approval.
3. Keep personal and project workspaces distinct. Make sharing explicit. Handle camera/location denied or unavailable, session expiry, network failures, upload retries, validation, empty and loading states. Make controls accessible and test large text. Avoid permanent location stamping, invented data, secrets, and AI-generated assertions presented as verified facts.
4. For API-dependent features, define or reuse agreed DTOs; if unconfirmed, mark contract PROVISIONAL. Use a typed service interface, an explicitly selected mock adapter for development, a hook/controller for state and UI consumers. Keep real HTTP/auth adapter implementation for Ted unless ownership is explicitly changed. Do not hardcode tokens, fake live responses or silently switch to mock on failure. No privileged credentials in the mobile bundle. Preserve null GPS and evidence IDs. Mock behavior must support realistic loading/error/empty/success paths and be visibly identifiable in demo mode.
5. Limit changes to approved files and behavior. If new dependency, risky command, schema change or scope expansion becomes necessary, STOP and request approval before proceeding. Never change unrelated files or weaken security/test rules to pass checks.

## Phase 3 — verify and report
1. Review the diff and check for unused imports, type issues, regressions, accessibility, secret exposure, mock leakage and unapproved modifications. Run only approved relevant commands discovered from the repository (typecheck, lint, tests, Expo checks/build where appropriate). Do not guess scripts or claim results without executing them. Request approval for unlisted commands.
2. Provide manual steps for simulator/device testing; native capture/GPS/map require real-device checks. Test normal, invalid, permission-denied, empty, error and retry paths as relevant. Integration is not complete until actual backend and multi-account authorization are verified.
3. Report in this order: implemented scope; changed files and why; tests actually run and pass/fail/not-run results; manual checks for the human; risks and remaining work; API handoff; proposed commit message. Explain important code decisions and concepts without excessive commentary.
4. STOP for acceptance. No automatic fixes outside scope, commits, pushes, PRs, merges, deployments or next task. Each requires explicit approval. If rejected, propose a correction and wait.

## API handoff template (for every API-dependent feature)
- Requirement / feature / owner: ...
- Screen or user action and hook: ...
- Service interface and file path: ...
- Method(s), inputs, outputs, DTO/schema version: ...
- Endpoint/method: confirmed by Ted or TBD (never invent as existing).
- Auth, permissions, error/pagination/retry and idempotency: ...
- Loading/empty/error/success and async lifecycle: ...
- Mock adapter and fixture path; explicit live adapter seam: ...
- Ted's integration work and acceptance tests: ...
- Status: MOCK ONLY / CONTRACT AGREED / LIVE CONNECTED / VERIFIED (evidence required).

## Definition of done
Approved acceptance criteria met; scoped diff reviewed; tests and manual device checks reported; actual integration status explicit; no critical privacy, provenance or data loss defects; documentation and handoff current; human acceptance and reviewed merge. A working mock screen is not a completed integrated MVP feature.

## Mobile verification and handoff

- For approved component checks, run `npm test -- --runInBand` and `npm run typecheck` from `apps/mobile/`. Use isolated API and navigation mocks for component tests. Report mobile tests and Expo Doctor checks separately.
- For Expo checks, disable automatic dotenv loading with `EXPO_NO_DOTENV=1`. Use a clean copy without real environment files if a tool may load them. Get explicit authorization for any external validation.
- Follow the [mobile instructions](./AGENTS.md) for GitHub Flow and the local checkpoint. Record which checks ran on the current revision and distinguish them from previous results.
