# Briefs

## Brief 1 — Package v1 · 2026-11-28

**Handed to:** Codex (GPT-6)

**Starting point:** `7cf1398`, clean tree, tag `starter`.

**Task:** Package linkbox for criterion 1 and preserve the existing link API. Read configuration from the environment, validate the production token explicitly at server startup, and allow in-flight requests to finish at shutdown.

**Limits:**

- Edit only `Dockerfile`, `.dockerignore`, `src/config.js`, `src/server.js`, and `env/` for this part.
- Keep `tools/` and `test/app.test.js` identical to `starter`.
- Keep the app dependency-free and preserve `createApp(db, config)`, the migration CLI, the slow probe, and response version headers.
- Supply secrets only at runtime. Keep migrations as a separate command.

**Done when:**

- `npm test` passes all six existing tests.
- `node tools/check.js tools` passes T1–T3 with fingerprint `4b56096c90ea819d`.
- Build `linkbox:v1` from a clean checkout with `--build-arg APP_VERSION=1.0.0`. `npm run check -- image --new=linkbox:v1` passes I1–I15 before tagging the packaging commit.
- `git diff starter -- tools test/app.test.js` is empty.

## Brief 2 — Add link expiry · 2026-11-28

**Handed to:** Codex (GPT-6)

**Starting point:** `f6ca0a3`, clean tree, tags `starter` and `v1`.

**Task:** Add link expiry behind a database-backed flag for criteria 2 and 3. Keep v1 serving on the upgraded schema. Follow the expiry contract and verify the migration in both directions.

**Limits:**

- Edit only migration `002` up and down, `src/`, new test files, and the default `APP_VERSION` line in `Dockerfile`.
- Keep `tools/` and `test/app.test.js` identical to `starter`. Keep the service dependency-free and preserve the existing entry points.
- With the flag on, reject explicit null, strings, and values beyond the date range with HTTP 400. Keep pre-existing links readable without expiry.

**Done when:**

- `npm test` passes the existing and new tests.
- `npm run check -- tools`, `npm run check -- change`, and `npm run check -- compat` pass T1–T3, F1–F7, and C1–C4.
- `npm run check -- image --new=linkbox:v2` passes I1–I15. Rebuild `linkbox:v2` from the verified tag checkout with `--build-arg APP_VERSION=2.0.0`.
- `git diff starter -- tools test/app.test.js` and `git diff v1 -- tools test/app.test.js` are empty.
