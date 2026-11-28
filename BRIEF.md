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
