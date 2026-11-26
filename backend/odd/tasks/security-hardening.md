# Security hardening + registro — Track Rebels backend
Objective: harden security and fix the 3 registration failures without changing core business logic (payment verification, course access by `PAID`, Supabase verified-email profile linking). Bug list: Backend was running in local profile (H2 + no JWT decoder) while frontend sends Supabase Bearer tokens; JWKS/call to Supabase Auth failing silently when JWKS is unavailable or key is not asymmetric; generic backend errors hiding the cause. Delivery: inline work units, no push/PR without user decision. Test runner: `.\mvnw.cmd test`.

## Specs
- S1: "arregla esos tres problemas" — fix (1) local profile vs JWT/Supabase mismatch, (2) JWKS failure, (3) generic errors with clear diagnostics, plus credentials and ddl-auto.
- S2: "aplica eso tambien, he estado teniendo problemas en la parte de registro a la plataforma" — apply catalog-public-in-dev / auth-in-prod and credentials cleanup.
- S3: "que tanto se podria mejores la pagina, sin modificar las cosas importantes" / "mejora esos 4 puntos" — keep core logic intact.
- S4: Core logic must stay unchanged: Mercado Pago server-side verification + HMAC, course message access gated by `PAID`, verified-email profile linking.

## Tasks
- T1 (S1, S4): Externalize/remove `spring.security.user.*` hardcoded credentials in `application.properties:31-34`, add safe env-based defaults, and document required Supabase env vars. Route: inline. Status: in-progress.
- T2 (S1, S4): Change `application-supabase.properties` `ddl-auto=update` to `validate` and keep `update` only in local H2 dev. Route: inline. Status: in-progress.
- T3 (S1): Unify JWT config so local profile with `supabase` issuer/JWKS env vars also uses the resource-server JWT decoder, or document/ enforce one profile for auth; add startup log on profile and JWKS health. Route: inline. Status: in-progress.
- T4 (S1): Replace silent `fetchJson`/`fetchCurrentUser` null handling with specific error messages (401, JWKS unreachable, profile missing) in frontend `api.ts`/`App.tsx`. Route: inline. Status: in-progress.
- T5 (S1): Restrict public GETs to explicit catalog in `SecurityConfig` (dev) and require auth in prod profile. Route: inline. Status: pending.
- T6 (S1): Add SecurityConfig tests for public GET allowed, authenticated write required, and profile endpoints protected. Route: inline. Status: pending.

## Log
- L1: "que tanto se podria mejores la pagina, sin modificar las cosas importantes" / "mejora esos 4 puntos" / "1"
- 2026-11-04: Created feature document. Scope limited to security hardening first point; payment/course-access/Supabase linking untouched. No registry `.atl/skill-registry.md` found; proceeding with defaults.
- 2026-11-04: Expanded scope per user "arregla esos tres problemas" and "he estado teniendo problemas en la parte de registro". Added T1-T6 covering credentials, ddl-auto, JWT profile mismatch, JWKS diagnostics, error messages, and tests.
