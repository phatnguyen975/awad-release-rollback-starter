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

## Brief 3 — Release and roll back · 2026-11-28

**Handed to:** Codex (GPT-6)

**Starting point:** `3838ec4`, clean tree, tags `starter`, `v1`, and `v2`.

**Task:** Implement the release and rollback commands for criteria 4 and 5. Wait for Docker health before using the idle slot. Observe 10% and 20% canaries for at least 15 seconds each, polling router counter deltas every 500 ms. Require an observed request per stage and return traffic to the stable slot on the first new canary error.

**Limits:**

- Edit only `deploy/release.js`, `deploy/rollback.js`, new helpers under `deploy/`, and new tests for pure logic. Keep `deploy/migrate.js`, `tools/`, and `test/app.test.js` unchanged.
- Keep both slots running. Only replace the idle slot. At full weight, manual rollback targets the other healthy slot. During a split created by this release, it targets the healthy stable slot.
- Keep the migration and feature flag state when switching traffic. Use ignored paths for rehearsal evidence.

**Done when:**

- `npm test` and `node tools/check.js tools` are green. `git diff starter -- tools test/app.test.js` is empty.
- One rehearsal follows the README sequence and `npm run check -- log --log=.agent-work/rehearsal-load.txt` passes L0–L9.
- The rehearsal release output shows the gate stopping the bad release automatically, exiting nonzero, and confirming restored weights through `GET /state`. The manual rollback output also confirms its weights through `GET /state`.

## Brief 4 — Clarify release plan undo steps · 2026-11-28

**Handed to:** Codex (GPT-6)

**Starting point:** `265d8f3`, clean tree after setting aside the untracked self-assessment draft, tags `starter`, `v1`, and `v2`.

**Task:** Clarify the criterion 3 release plan. Describe the irreversible reset of the disposable rehearsal volume, explain how to undo a drill image build before deployment, and document the actual health check and holds.

**Limits:**

- Edit only `RELEASE.md` for the fix. Record the verification and decisions in `AI-LOG.md` and update the uncommitted self-assessment separately.
- Preserve all application, deployment, and grading code, the tags, and the three raw evidence files.

**Done when:**

- Each plan row provides the schema, serving state, command, undo or irreversible effect, and compatible versions.
- `npm test` passes, `npm run check` passes all 39 checks, and the three raw logs match their captured bytes.
- `git diff starter -- tools test/app.test.js` is empty. The self-assessment cites the revised plan and the existing run evidence.
