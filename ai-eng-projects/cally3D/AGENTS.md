# Cally3D engineering notes

- Keep personal data private by default. Sharing must be a separate, explicit record with destination and audit context.
- Supabase Auth owns identity. FastAPI validates incoming access tokens with Supabase Auth and forwards user JWTs to PostgREST so RLS remains active.
- Never use a service-role key for user CRUD or put privileged keys in `EXPO_PUBLIC_*` variables.
- Use versioned FastAPI routes and Pydantic validation. Derive ownership from the verified user, never a request body.
- Add database changes as Supabase migrations and test RLS using separate user tokens.
- AI output, project observations, media, spatial data and reports are future work. Keep their source evidence and review states separate when introduced.
- Run backend pytest/Ruff and the mobile TypeScript check for relevant changes; record unavailable external integration checks honestly.
