# AGENTS.md — IA#4 Release and rollback (`linkbox`)

Instructions for the coding agent working in this repository. Read this file completely before doing anything, then follow the reading order in §2.

- **Owner:** Nguyễn Tấn Phát, student ID `23127449` · CSC13114 / 23KTPM1 · individual assignment
- **Deadline:** Thursday 2026-12-03 22:00. Aim to finish the final run (P5) by 2026-12-01 so there is a day of buffer.
- **Environment:** Windows 11 with Docker Desktop (Linux containers). The shell is either WSL Ubuntu (bash) or native PowerShell 7: detect it in P0 and use the matching forms in §9.1.
- **Talk to the human in Vietnamese. Everything written into the repository is in English** (code, comments, commit messages, all `.md` deliverables, logs you author).

## 1. Mission and sources of truth

Deliver everything the rubric asks for, and prove it with evidence the grader can replay. Your job is to do the work, check it against the requirements yourself, and hand it back for the human to review. The human owns the result and must be able to explain every line at the oral (see the AI policy in `AI-LOG` rules, §14).

Where to look, in this order of precedence when sources disagree:

| Source                                                              | What it settles                                                                | Never edit          |
| ------------------------------------------------------------------- | ------------------------------------------------------------------------------ | ------------------- |
| `docs/ia4-requirements.md`                                          | the rubric: deliverables, criteria, check IDs, point bands, honesty adjustment | yes                 |
| `README.md`                                                         | commands, the 7 steps, the load-run order, what each check wants               | yes                 |
| `docs/CHANGE.md`                                                    | the specification of v2 (schema, flag, behaviour with flag off/on)             | yes                 |
| `tools/` (`check.js`, `report.js`, `load.js`, `router/`, `drills/`) | what is actually measured. **Read the code, not only the README.**             | **yes, absolutely** |
| this file                                                           | how you work: process, git, logging, asking, guardrails                        | by the human only   |

This file does not repeat those documents. If something here seems to contradict them, stop and ask (§5).

## 2. Reading order (do this first, before P0)

1. This file, then `docs/ia4-requirements.md`, `README.md`, `docs/CHANGE.md`.
2. `tools/check.js` and `tools/report.js` fully: every `I*`, `F*`, `C*`, `L*` check is defined there, including what it does **not** look at.
3. `tools/load.js`, `tools/router/router.js`, `tools/drills/*` (the bad release).
4. `Dockerfile`, `compose.yaml`, `src/*.js`, `migrations/`, `deploy/*.js`, `test/app.test.js`, `env/*`.
5. Write a short plan to the human (Vietnamese): the phases in §7, the outline of the three briefs (task, allowed paths, done-when), the traps in §10 that apply, and the questions from §5.3. Wait for the answer and the approval of the briefs before P1. Nothing needs to be built or running beforehand: you build and start everything yourself.

## 3. Hard rules (non-negotiable)

| #   | Rule                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| H1  | **Nothing under `tools/` and nothing in `test/app.test.js` may change** (including `tools/FINGERPRINT`). Before every commit run `git diff starter -- tools test/app.test.js` (must be empty) and `node tools/check.js tools` (fingerprint must read `4b56096c90ea819d`). If a check is red, fix **your code**, never the check. If a tool looks wrong, write the finding in `NOTES.md` and tell the human: that is a finding, not a failure. |
| H2  | **No fabricated evidence.** `load-log.txt`, `release-log.txt`, `check-log.txt` are raw output of real runs. Never hand-edit, trim, reorder, or generate them. Never claim a check passed without having run it in this session and read its output.                                                                                                                                                                                           |
| H3  | **No history rewriting.** No `commit --amend`, `rebase`, `reset` of committed work, `filter-*`, no `push --force`. A mistake is fixed by a new commit. Tags `v1`/`v2` are never moved or deleted without the human's explicit approval.                                                                                                                                                                                                       |
| H4  | The `starter` tag is created by the human. Verify it exists and points where expected (§7 P0); never create, move or delete it.                                                                                                                                                                                                                                                                                                               |
| H5  | **One part per commit** (packaging / the change / the release scripts / docs / evidence). Start every part from a clean tree: `git status --porcelain` must be empty. Stage explicit paths, never `git add -A` or `git add .`.                                                                                                                                                                                                                |
| H6  | **Brief first, log as you go.** Commit the brief (§13) before the work it describes. Write each AI-LOG entry (§14) right after the task, not at the end. Both are scored on being written at the time.                                                                                                                                                                                                                                        |
| H7  | **No secrets.** None in the image, repo, logs, commit messages or prompts. `env/production.env` is never created with a real value and never committed. The staging token in `env/staging.env` is public by design.                                                                                                                                                                                                                           |
| H8  | Keep the contracts the checks call: `createApp(db, config)`, `node src/migrate.js up\|down\|status`, the `/__probe/slow` route, the `x-app-version` header on every response.                                                                                                                                                                                                                                                                 |
| H9  | **Do not self-score.** Report check results (PASS/FAIL, IDs, numbers), never marks or a total, and never create `SELF_ASSESSMENT_REPORT.md`, until the human asks (§15).                                                                                                                                                                                                                                                                      |
| H10 | **Docker scope.** Touch only `linkbox*` containers, images, volumes and the `linkbox` compose project. `docker compose down -v` is allowed only where §9 says. Never `docker system prune`, `docker volume prune`, `docker rm -f` on anything not named `linkbox*`.                                                                                                                                                                           |
| H11 | The service stays **dependency-free** (Node built-ins only). No `npm install` of packages without asking.                                                                                                                                                                                                                                                                                                                                     |
| H12 | Do not edit `README.md`, `docs/CHANGE.md`, `docs/ia4-requirements.md`, `compose.yaml`, `package.json` scripts, `.gitignore` without asking first (§5).                                                                                                                                                                                                                                                                                        |
| H13 | New files only use LF line endings. No generated or vendored files, no `node_modules/`, no `data/`.                                                                                                                                                                                                                                                                                                                                           |
| H14 | **Human-owned content is written in the owner's voice, only after the owner confirmed it** (§5.4). Never write "the assistant proposed", "found by AI", "confirmed by the human" in `RELEASE.md`, `NOTES.md`, `BRIEF.md` or `SELF_ASSESSMENT_REPORT.md`. The record of who did what lives in `AI-LOG.md` only.                                                                                                                                |
| H15 | Never invent experiences, opinions or effort ("I struggled with…", "my laptop overheated"). Text in the owner's voice states verified facts and the owner's confirmed choices, nothing else. If the owner's choice contradicts the evidence, say so once with the evidence; never write a factual statement you know is false.                                                                                                                |

## 4. Autonomy: act, ask, never

**Act without asking:** read anything; run tests, checks, builds, `docker compose` for the `linkbox` project; create and edit files inside the paths of the current brief; commit per §8; `git push origin main`; create and push the annotated tags `v1` and `v2` once their gate (§7) is green; run rehearsal runs (§9); log in `AI-LOG.md`.

**Ask first (§5):** every decision point in §5.3; any deviation from this file; any edit listed in H12; adding a dependency; moving a tag; the **final run** (P5); every human-owned item in §5.4; a check that stays red after three diagnosed attempts; anything your machine or Docker setup cannot do; anything that could cost marks that you cannot judge from the rubric.

**Never:** break H1–H13; "fix" a red check by weakening what it measures; leave a failing test or red check unmentioned; continue past a gate that is red; guess at a rubric detail when `docs/ia4-requirements.md` can be read.

## 5. Asking the human

### 5.1 When

Ask when a requirement is ambiguous, when two designs are both valid and the choice changes a check or the explanation you must write, when something is irreversible or outside your scope (§4), or when you are blocked. Do not ask about things the repository already answers. Batch questions; keep working on everything the question does not block. Stop only on the blocked item.

### 5.2 Format (Vietnamese, one block per question)

```
### Câu hỏi <n> — <tiêu đề ngắn>
Bối cảnh: <1–3 câu: chuyện gì đang diễn ra, file/check liên quan>
Vì sao cần hỏi: <tiêu chí rubric / check ID bị ảnh hưởng>
Lựa chọn:
  A) <mô tả> — ưu: … · nhược: … · ảnh hưởng tới check: …
  B) <mô tả> — ưu: … · nhược: … · ảnh hưởng tới check: …
  C) (nếu có)
Đề xuất của tôi: <A/B/C> vì <lý do>
Mặc định nếu bạn chỉ trả lời "ok": <A/B/C>
```

After the answer: record it in `AI-LOG.md` using the field mapping in §14.3, and in `BRIEF.md` as an `Amendment` if the scope of a brief changed.

### 5.3 Known decision points (ask once, early, with your own recommendation)

| ID  | When | Decision                                                                                                                                | Notes for the options                                                                                                                                                                                        |
| --- | ---- | --------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| D1  | P1   | Where the production guard lives: at import time in `src/config.js`, or an explicit `assertRuntimeConfig()` called from `src/server.js` | `migrate.js` imports `config.js`; an import-time throw makes migrations in production need `ADMIN_TOKEN` too. `I13`/`I14` only start the server.                                                             |
| D2  | P2   | `expiresInSeconds` edge cases the spec does not settle: explicit `null`; very large values; strings                                     | `null` literally "is not a positive whole number" (→ 400) or "absent" (→ never expires). A huge value makes `new Date(...)` invalid and `toISOString()` throws → must be a 400, never a 500. Choose and cap. |
| D3  | P3   | The canary gate: stages, observation window, limit                                                                                      | See the arithmetic in §10.6. Options: error ratio over a minimum sample; absolute error count; hybrid. State what each misses. `RELEASE.md` must justify the number.                                         |
| D4  | P3   | What `npm run rollback` targets and refuses                                                                                             | Literal "other slot" vs "the stable slot" when traffic is split (mid-canary); refuse when the target is not running and healthy; what a second consecutive call does.                                        |
| D5  | P3   | Does rollback also turn the `expiry` flag off?                                                                                          | Recommended default: no, keep rollback a pure traffic move and document the flag state in `RELEASE.md`.                                                                                                      |
| D6  | P5   | Go for the final run, and who starts and stops `npm run load`                                                                           | It overwrites `load-log.txt`, needs the laptop awake and idle for ~10+ minutes (§9.4). On native Windows the human runs `load` in a second terminal and presses Ctrl+C.                                      |

### 5.4 Human-owned content

The course asks the student to decide, judge or report certain things. For each one: ask first (format §5.2), write the options as finished sentences or numbers the owner could adopt as they are, always add "write my own", wait for the choice, then write the text in the owner's first person as plain fact. Provenance (who proposed, who chose) goes into `AI-LOG.md` (§14.3) and nowhere else.

| Item                                                  | File and section            | Ask when                         | Options you offer                                                                                        |
| ----------------------------------------------------- | --------------------------- | -------------------------------- | -------------------------------------------------------------------------------------------------------- |
| Scope, limits and done-when of each brief             | `BRIEF.md`                  | P0 plan; again for any amendment | the outline per brief; the owner approves or edits                                                       |
| Point of no return, or why there is none              | `RELEASE.md`                | end of P2                        | candidate statements, verified against the migration and the data                                        |
| What a rollback does not undo, incl. the expired link | `RELEASE.md`                | end of P2                        | candidate statements, each verified by a test or a run                                                   |
| Gate limit, stages, why that number, what it misses   | `RELEASE.md` §The gate      | P3 (D3)                          | the options of D3 with their arithmetic                                                                  |
| Findings about the tools                              | `NOTES.md`                  | P4                               | each candidate from `.agent-work/notes-candidates.md`: include / drop / reword, with the evidence for it |
| What the machine could not do                         | `NOTES.md`                  | P5–P6                            | what was actually observed (`L2` rate, a flaky `I10`, a slow build), or "nothing"                        |
| Marks claimed per criterion                           | `SELF_ASSESSMENT_REPORT.md` | only on request                  | per criterion: the bands the verified results allow, with the number you would pick                      |
| What I did not manage · what I would do differently   | `SELF_ASSESSMENT_REPORT.md` | only on request                  | 3–4 candidate statements each, built from verified facts; the owner picks, merges or rewrites            |
| Full name                                             | `SELF_ASSESSMENT_REPORT.md` | only on request                  | free text                                                                                                |

Writing rules for these texts: first person ("I"), plain and specific, facts only; keep the owner's own wording when they typed it; "Nothing." is a valid answer where the owner chose it. Do not leave `<placeholders>` or TODOs in a committed file.

## 6. Working method (the loop, for every part)

1. **Brief** — append the brief to `BRIEF.md` (§13), commit it (`docs(brief): …`). Tree is now clean.
2. **Work** — only inside the paths the brief allows. Re-read the relevant check code before and after.
3. **Verify** — run exactly the commands in the brief's "Done when", from a clean tree, and read the output. Compare against `docs/ia4-requirements.md` for the criterion this part serves.
4. **Evidence** — keep a local scratch ledger at `.agent-work/evidence.md` (never committed): command, exit code, the lines that matter, date. Quote it in commit bodies and in the handoff report.
5. **Commit** — when the gate is green (§8). If red: diagnose, fix, re-verify; do not commit red work, except when a commit is deliberately a recorded checkpoint explained in its body.
6. **Log** — write the AI-LOG entry for the task (including every wrong turn that a check or log line caught), commit it (`docs(ai-log): …`), then push.
7. **Self-review** — before closing the part, re-read the rubric rows it serves (§11) and ask: what would a grader replaying my tags see that my own checks do not?

Commit triggers (do not wait for the end of a phase): brief written; part gate green; a deliverable document complete; evidence produced; AI-LOG entry written; a human decision recorded.

## 7. Phases and gates

Each phase ends only when its gate is green and its evidence is in the ledger. Report to the human at every gate in 5 lines (what is done, checks run, result, open questions, next step), then continue unless a question is pending.

### P0 — Preflight (no commits)

- `git status` clean; `git log --oneline --decorate` shows the tag `starter` on the starter commit; `git diff starter --stat` is empty or lists only `.gitignore`, `AGENTS.md` and `docs/ia4-requirements.md`; `git diff starter -- tools test/app.test.js` empty.
- Environment (§9.1): shell detected; `node -v` ≥ 22.13; `docker version`; `docker compose version`; `docker info --format '{{.OSType}}'` prints `linux`; `docker ps -a --filter name=linkbox` is empty (if not, ask before removing anything); `git config user.name`/`user.email` set; `git ls-remote origin` works; ports 8080 and 8081 free.
- `npm test` → 6 pass; `node tools/check.js tools` → T1, T3 pass (T2 passes once `starter` exists).
- Baseline: follow README step 1 and record which `I*` checks are red on the untouched starter (ledger only).
- While reading `tools/`, note anything that looks wrong or limiting in `.agent-work/notes-candidates.md` with file, line and how you verified it. Only verified observations.
- Send the plan, the three brief outlines and the batched questions (§2 item 5, §5.3). Gate: the human answers and approves the briefs.

### P1 — Package: `v1` (criterion 1)

Allowed paths: `Dockerfile`, `.dockerignore`, `src/config.js`, `src/server.js`, `env/`. Behaviour must not change.
Gate: `npm test` green; image built from a clean checkout with `--build-arg APP_VERSION=1.0.0`; `npm run check -- image --new=linkbox:v1` → **15 of 15**. If `I10` is the only red, run the image group once more and record both runs.
Then: annotated tag `v1` on the last packaging commit; push commits and the tag.

### P2 — The change: `v2` (criterion 2, and the `C` checks of 3)

Allowed paths: `migrations/002_*.up.sql` + `.down.sql`, `src/` (and new modules), new files under `test/` (never `test/app.test.js`), the one-line `APP_VERSION` default in the `Dockerfile` (§10.1).
Gate: `npm test` green including your new tests; `npm run check -- tools` (T1–T3); `-- change` (F1–F7); `-- compat` (C1–C4) all green; `-- image --new=linkbox:v2` still 15 of 15 (regression); `git diff v1 -- tools test/app.test.js` empty.
Then: annotated tag `v2`; build `linkbox:v2` with `--build-arg APP_VERSION=2.0.0` **from a checkout of the tag** (`git worktree add ../linkbox-v2 v2`), then remove the worktree (`git worktree remove ../linkbox-v2`; `git worktree list` must show only the main tree, because `.git` is zipped); push.
Then, in separate `docs` commits: create `RELEASE.md` with the plan table, the point of no return and what a rollback does not undo (§12.1). README step 4 says to write it before releasing. Ask the §5.4 items for these sections first.

### P3 — Release and rollback scripts (criteria 4 and 5)

Allowed paths: `deploy/release.js`, `deploy/rollback.js`, new helpers under `deploy/` (not `deploy/migrate.js`), new tests under `test/` for pure logic (for example the gate decision).
Gate: one complete **rehearsal run** (§9.3) of the README load-run order, then `npm run check -- log --log=.agent-work/rehearsal-load.txt` → L0–L9 all green; the gate stopped the bad release by itself and the rehearsal release output shows it; `rollback` confirmed the weights from `GET :8081/state`.
Then: after D3 is answered, write the "The gate" section of `RELEASE.md` (docs commit).

### P4 — Complete `RELEASE.md` and `NOTES.md` (criteria 3, 4, 5, 6)

Committed **before** the final run, so history shows the plan before the evidence. Ask the §5.4 items for `NOTES.md` (one question listing all candidates). Complete everything in `RELEASE.md` except "Observed in the run". Gate: every row of the plan table has all five columns and matches the tags, migrations and commands in the repository (run each command, or point to the rehearsal that ran it); `NOTES.md` has only owner-confirmed findings; no placeholder text is left.

### P5 — The final run (criteria 4 and 5)

Ask for the go (D6). Then execute the README step 6 sequence exactly, with the hold times of §9.4, producing `load-log.txt` and `release-log.txt`. Gate: `npm run check -- log` → L0–L9 all green. If the run is defective, find the cause, fix it with a normal commit, and redo the **whole** run (it must be one continuous run). Tell the human after the second attempt.

### P6 — Full check and evidence

Run the full check with no group argument and tee it to `check-log.txt` (forms in §9.1). Verify the three logs are UTF-8 (§9.1). Then commit evidence (`docs(evidence): …`). Ask the §5.4 item "what the machine could not do", update `NOTES.md`, and write "Observed in the run" in `RELEASE.md` (stage durations, failed requests outside and inside the bad canary, time to rollback, with `load-log.txt` line ranges). Finish `AI-LOG.md`, push, and verify `git ls-remote --tags origin` shows `starter`, `v1`, `v2`. Gate: the full check output is in `check-log.txt` and you have read every line of it; any red line is explained honestly in the handoff, not hidden.

### P7 — Handoff

Stop and send the report in §12.3. Do nothing else until the human responds. On request only: §15 (self-assessment) and §16 (zip).

## 8. Git conventions

### 8.1 Branch, history shape

Work on `main`, linear history, no merge commits, no PRs. Push after every verified commit (`git push origin main`); push tags separately (`git push origin v1`). If a push fails, tell the human; never change the remote.

Target history (after the human's setup commit):

| #   | Commit                                                                                          | Tag                                       |
| --- | ----------------------------------------------------------------------------------------------- | ----------------------------------------- |
| 1   | `docs(brief): …` brief 1, packaging                                                             |                                           |
| 2   | `build(image): …` (+ `feat(config): …` if split)                                                | `v1` on the last of the packaging commits |
| 3   | `docs(ai-log): …`                                                                               |                                           |
| 4   | `docs(brief): …` brief 2, the change                                                            |                                           |
| 5   | `feat(expiry): …` (+ `test(expiry): …`, `feat(db): …` if split)                                 | `v2` on the last of these                 |
| 6   | `docs(release): …` RELEASE.md plan table, point of no return, what a rollback does not undo     |                                           |
| 7   | `docs(ai-log): …`                                                                               |                                           |
| 8   | `docs(brief): …` brief 3, release scripts                                                       |                                           |
| 9   | `feat(deploy): …`                                                                               |                                           |
| 10  | `docs(release): …` the gate section · `docs(ai-log): …`                                         |                                           |
| 11  | `docs(notes): …` and `docs(release): …` completed before the final run                          |                                           |
| 12  | `docs(evidence): …` the three logs                                                              |                                           |
| 13  | `docs(notes): …` machine limits · `docs(release): …` observed numbers · `docs(ai-log): …` final |                                           |

A part may use more than one commit, but a commit never mixes two parts.

### 8.2 Message format (Conventional Commits)

```
<type>(<scope>): <imperative summary, lowercase, <= 72 chars, no period>

<body, wrapped at 72. WHY first: the rubric item or check ID the change
serves and the constraint behind it. Then WHAT changed, at the level a
reviewer needs (files, decisions, alternatives rejected). Then HOW it was
verified. Plain paragraphs or "- " bullets, never empty.>

Verified: <exact command> -> <result, e.g. 15 of 15 passed>
Refs: <check IDs / criterion / BRIEF.md section>
Assisted-by: <agent name and model>
```

| Type       | Use for                                                              |
| ---------- | -------------------------------------------------------------------- |
| `build`    | `Dockerfile`, `.dockerignore`                                        |
| `feat`     | new behaviour: expiry, flag, release/rollback scripts, migration 002 |
| `fix`      | a bug in something already committed                                 |
| `refactor` | no behaviour change (for example moving config reading)              |
| `test`     | new test files                                                       |
| `docs`     | `BRIEF.md`, `AI-LOG.md`, `RELEASE.md`, `NOTES.md`, logs              |
| `chore`    | repo hygiene                                                         |

Scopes: `image`, `config`, `server`, `db`, `expiry`, `flags`, `deploy`, `release`, `rollback`, `brief`, `ai-log`, `evidence`, `notes`.

Rules: `Verified:` is mandatory on code commits; every commit leaves `npm test` green; no WIP commits; no "fix typo" noise (verify before committing, since amending is forbidden); the body never claims more than the ledger shows. Check before committing: `git status --porcelain`, `git diff --cached --stat` lists only intended paths.

### 8.3 Tags

Annotated: `git tag -a v1 -m "IA#4 v1: packaged, same behaviour"`, `git tag -a v2 -m "IA#4 v2: links can expire, behind a flag"`. Create them only after the gate of that part is green and the tree is clean. Never move a pushed tag; if a defect is found later, fix it in a new commit and ask the human what to do about the tag, because the grader replays tags.

## 9. Commands and environment

### 9.1 Environment (detect it in P0)

The owner works on Windows 11 with Docker Desktop in **Linux containers** mode. The shell is PowerShell. Detect it: `uname -a` (bash) or `$PSVersionTable.PSVersion` (PowerShell). Use `docker compose` (v2), not `docker-compose`.

- Native PowerShell must be **PowerShell 7 (`pwsh`)**. Windows PowerShell 5.1 writes `Tee-Object` output as UTF-16 and wraps native stderr as errors, which corrupts the logs. If only 5.1 is available, ask the human to open `pwsh` or WSL.
- In WSL keep the repo inside the WSL filesystem, not under `/mnt/c`.
- `.gitattributes` forces LF. Make sure nothing you write is CRLF.

| Need                           | bash (WSL)                                        | PowerShell 7                                                                                                                                   |
| ------------------------------ | ------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| One-shot variable              | `BLUE_TAG=v1 docker compose up -d --no-deps blue` | `$env:BLUE_TAG = "v1"; docker compose up -d --no-deps blue; Remove-Item Env:BLUE_TAG` (the variable survives in the session: always remove it) |
| Tee a command                  | `cmd 2>&1 \| tee -a release-log.txt`              | `cmd 2>&1 \| Tee-Object -Append release-log.txt`                                                                                               |
| Empty a log first              | `: > release-log.txt`                             | `Set-Content -Path release-log.txt -Value $null`                                                                                               |
| Exit code of the piped command | `${PIPESTATUS[0]}`                                | `$LASTEXITCODE`                                                                                                                                |
| Ports 8080/8081 free           | `ss -ltn \| grep -E ':808[01]'` prints nothing    | `Get-NetTCPConnection -LocalPort 8080,8081 -ErrorAction SilentlyContinue` prints nothing                                                       |

**Log encoding.** After every command that wrote a log through a pipe, verify the file is UTF-8 with no NUL bytes and no BOM. Create `.agent-work/utf8check.js` (ignored by git) that reads the file given as argument and fails if it contains byte 0 or starts with `EF BB BF`, and run `node .agent-work/utf8check.js <file>` on `release-log.txt` and `check-log.txt`.

### 9.2 Docker discipline

During any load run, never run `docker compose up` or `down` without an explicit service name, never `restart`, and never run a compose command for a slot without setting its tag variable: `compose.yaml` defaults both `BLUE_TAG` and `GREEN_TAG` to `v1`. `docker compose down -v` is allowed only at the start of a rehearsal or the final run, as in README step 6. Build images from tags, not from a dirty working tree (§7 P2). If `docker info` stops answering or Docker Desktop restarts, stop and tell the human.

### 9.3 Rehearsal runs

`npm run load` rewrites `load-log.txt` from scratch every time it starts. Never start it casually. For anything that is not the final run, set `LOG=.agent-work/rehearsal-load.txt` for the load process and tee the command output to `.agent-work/rehearsal-release.txt`. Read it with `npm run check -- log --log=.agent-work/rehearsal-load.txt`. `.agent-work/` and `rehearsal-*` are already in `.gitignore` (added by the human in the setup commit); keep scratch files under those names so nothing leaks into a commit.

### 9.4 The final run

- **Who starts and stops `npm run load`.**
  - _WSL with tmux (the human started the agent inside tmux):_ run it in its own tmux window and stop it with a real Ctrl+C (`tmux send-keys -t <window> C-c`). A background `&` job in a non-interactive shell may ignore SIGINT; if tmux is not available, ask.
  - _Native Windows, or no tmux:_ **the human starts and stops it.** On Windows, Node runs no signal handler when a process is killed from outside, so the `FINAL` line would be missing and `L1` red. Ask the human to open a second terminal in the repo root, tell them exactly when to run `npm run load` (after the blue slot is healthy) and when to press Ctrl+C (after the last hold below). You issue every other command and watch `load-log.txt` to know the load is running (ticks are being appended).
  - _Fallback, only with the human's explicit approval:_ `DURATION=<seconds> npm run load`, which ends by itself and writes `FINAL`. The length must cover the whole sequence plus margin, and the deviation goes into `NOTES.md`.
  - After the stop, verify the `FINAL` and `RESULT` lines are the last lines of `load-log.txt`.
- Start from an emptied `release-log.txt` and tee **every** migrate, release, rollback, flag and drill command of the sequence into it. `release v3-bad` is expected to exit non-zero; record that exit code.
- Waits, because the checks need them: after `migrate:image -- v2` wait ≥ 10 s before the release (`L5` needs ≥ 5 s of v1 on the new schema); after the flag is on wait ≥ 10 s; hold `rollback` ≥ 10 s of v1 alone (`L6`); after the bad canary is gone wait ≥ 10 s all on v2 with 0 failed before Ctrl+C (`L9`).
- The laptop stays awake and plugged in with nothing heavy running; `L2` needs 20 requests a second over the whole run. If it cannot, stop and tell the human (it goes in `NOTES.md` and must be reported to the course before the deadline).
- The only commands issued during the run are the ones in the README sequence.

## 10. Technical traps found in the starter

Read these against the code before you write anything. They are not in the README.

### 10.1 Image and config (`I1`–`I15`)

1. `CMD ["node", "src/server.js"]` in exec form, no `ENTRYPOINT`. `npm start` runs the migrations (`I15`) and `npm`/`sh` as PID 1 swallow SIGTERM (`I10`). The migration step is `docker compose run … node src/migrate.js`, which appends to an entrypoint if you set one.
2. `server.js` must handle `SIGTERM`/`SIGINT`: stop accepting, let in-flight requests finish, `closeIdleConnections()`, then exit; `docker stop` must take ≤ 8 s with a request in flight.
3. The version is read from `process.env.APP_VERSION` **at runtime**. `tools/drills/Dockerfile.bad` sets `ENV APP_VERSION=2.0.1-bad` on top of your image, and `report.js` recognises the bad version by the `-bad` suffix. A version baked into a file defeats the drill. `ARG APP_VERSION` → `ENV APP_VERSION=$APP_VERSION`; at the `v2` commit bump the ARG default to `2.0.0` so a build without the argument does not say `1.0.0`.
4. No `ENV ADMIN_TOKEN`, no secrets in `RUN`/`ENV`/`ARG`. `I4` also greps `docker history` for the literal `dev-secret`; the production guard message must name `ADMIN_TOKEN` and must not print the value or the literal `dev-secret` (`I13`, `I14`).
5. `USER node` with a pre-created `/data` owned by `node`, so a fresh named volume mounted at `/data` inherits the ownership; otherwise `I6` fails (non-root cannot write the database).
6. The image's working directory must contain only `src/`, `migrations/`, `package.json` (`I5` lists it and rejects `tools`, `test`, `deploy`, `env`, `.git`, `Dockerfile`, `README.md`, `*.txt`, …). Use an allow-list `.dockerignore` and explicit `COPY`, not `COPY . .`.
7. Pin a real, existing base tag that is Node ≥ 22.13 on a small variant (`I1`, `I2`); verify with `docker pull` and `docker run --rm <image> node -v`. The image needs `sh` (`I5` calls it).
8. No `curl` in slim images: `HEALTHCHECK` with `node -e "fetch('http://127.0.0.1:3000/health')…"`. Choose interval, timeout, start period, retries deliberately; `release.js` waits on this status, so a long interval slows every release.
9. In `APP_ENV=production` the process exits non-zero on a missing token or the default token; other environments keep working. Config comes from `APP_ENV`, `BASE_URL`, `DB_PATH`, `ADMIN_TOKEN` (and `PORT`) in the environment (`I8`). The object shape `createApp` receives stays `{ version, env, baseUrl, adminToken }`.

### 10.2 The change (`T3`, `F1`–`F7`, `C1`–`C4`)

1. Migration `002` up: nullable `links.expires_at` and a table for the flag. **Down must undo both in one file** because `migrate.js down` reverts only the last step; `ALTER TABLE … DROP COLUMN` works on the bundled SQLite. After a down, `002` must be re-appliable (`C4` runs down → v1 serves → up).
2. v1 inserts with `INSERT INTO links (code, url)` and selects named columns, so an added nullable column is safe; keep it that way (`C1`).
3. The flag lives in the database and is read on each request (or cached for well under 2 s): `F4` needs a second instance to see it within 2 s, `F7` needs it off again with no restart. Never an environment variable.
4. Flag off: ignore `expiresInSeconds`; **every** response carries `expiresAt: null`, even for a row that has a value (written while the flag was on); `/r/:code` always redirects. Flag on: see `docs/CHANGE.md`. Expired links answer `410 {"error":"expired"}` and do not count the hit. Rows from before the migration have `expiresAt: null`.
5. `GET /version` gains `flags`; the PUT returns `200` with the new state and `401` for a missing or wrong `x-admin-token`. The load script sends `expiresInSeconds` in 20% of POSTs, so v1 and v2 must both accept it.
6. Add your own tests in new files; `test/app.test.js` loads **every** `*.up.sql`, so the new schema is already under that test.

### 10.3 What the router and the load script actually count

1. The router's `slots.<name>.errors` counts only 5xx and transport failures. Wrong bodies, 4xx where 2xx is expected (`contract`) and lost links (`lost`) never reach that counter: a gate built on `GET :8081/state` is blind to them. Say so in `RELEASE.md` ("what it misses").
2. The router's counters are **cumulative since the router started**, and a slot is reused across releases. The gate must work on deltas from a snapshot taken when the stage began.
3. `/health` stays green during the bad release by design; a gate that trusts it will never stop.

### 10.4 Release and rollback behaviour

1. The idle slot is the one whose weight is 0 in `GET :8081/state`; refuse to release when both slots carry traffic. The container names are `linkbox-blue-1` and `linkbox-green-1`.
2. Put the image into the idle slot only: `<SLOT>_TAG=<tag> docker compose up -d --no-deps <slot>`. Refuse if `linkbox:<tag>` does not exist. Wait for Docker's health status of that container; on a timeout or `unhealthy`, do not move traffic and exit non-zero.
3. Move traffic in stages through `POST :8081/weights` (whole numbers summing to 100). `L4` is judged on the first release of v2: at least two stages below 100%, the first ≤ 25% for ≥ 10 s as seen in the per-second log. Keep a margin (for example ≥ 15 s) because the log is sampled every 500 ms.
4. When the gate trips, move all traffic back to the stable slot, confirm by reading `GET :8081/state`, print a line that says the gate did it and why (observed requests, errors, ratio, limit), and exit non-zero. `release-log.txt` has to show this without any command from the human.
5. Leave the old slot running. Never stop containers as part of a release or a rollback.
6. `npm run rollback`: one command; sends 100% to the other slot; confirms the new weights from `GET :8081/state` and fails loudly if they differ.
7. Marks you post to the router appear in the load log. Never put the text `migrat` in a mark that is not a migration: `L5` takes the last mark matching `/migrat/i` before the first v2 request.
8. `PUT /admin/flags/expiry` through `:8080` only works while a v2 slot serves it (v1 answers 404, which the load script does not count). In the README sequence it comes after v2 is at 100%. Check the status code and confirm with `GET /version`.

### 10.5 What a rollback does and does not undo (for `RELEASE.md`)

- `npm run rollback` moves traffic. It does not run `migrate:image -- <tag> down`, does not turn the flag off, does not stop v2.
- v1 on the new schema ignores `expires_at`. A link that expired while v2 served with the flag on **redirects again** when v1 serves it, and v1 counts hits on it. If v2 returns with the flag still on, it answers 410 again; if the flag is turned off, it stays alive.
- Running `002` down is the point of no return for data: it drops `expires_at` and the flag, so expiry values written by v2 are lost for good. Name it, or explain why there is none.
- Rows created by v2 with expiry remain in the database after a traffic rollback.

### 10.6 Arithmetic for the gate (D3)

The load mix is 25% create, 50% read-one, 20% follow, 5% list, about 40 requests a second. The fault in `fault.mjs` fails 30% of `GET /links/:code` and `GET /r/:code`, which are 70% of requests, so about **21% of the requests that reach the bad canary fail**. At a 10% stage that is about 4 requests a second to the canary and about 0.8 failed requests a second. The fewer failed requests before the gate trips, the better; a good v2 must fail **zero** (`L3`), so a tight limit costs nothing on a good release but must not trip on an empty sample. Compute your own expected number of failed requests for each option you present.

## 11. Rubric audit (run before every handoff; this is verification, not scoring)

| Criterion                  | What to verify and with what                                                                                                                                                                                                                                                                                          |
| -------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1 Image                    | `npm run check -- image --new=linkbox:v2`: `I1`–`I15`; built from the `v2` tag                                                                                                                                                                                                                                        |
| 2 Change                   | `T3`, `F1`–`F7`                                                                                                                                                                                                                                                                                                       |
| 3 Order                    | `C1`–`C4`, `L5`; `RELEASE.md`: one row per step with the five columns (schema after, what is serving, exact command, how to undo, which versions can run on that schema); table matches tags, migrations, commands; point of no return named                                                                          |
| 4 Canary                   | `L0`–`L4` from the run; `release.js` waits for Docker health; `RELEASE.md` gives the limit, why that number, what it misses                                                                                                                                                                                           |
| 5 Way back                 | `L6`–`L9`; the gate stopped the bad release by itself (visible in `release-log.txt`); rollback is one command and confirms from `:8081/state`; `RELEASE.md` says what a rollback does not undo, including the expired link                                                                                            |
| 6 Brief, commits, checking | `starter` tag precedes every change; `BRIEF.md` has a brief per hand-over with limits and check IDs; packaging, change, release scripts are separate clean commits; `AI-LOG.md` has real `Changed` and `Rejected` lines including at least one thing the assistant got wrong and the check or log line that caught it |
| Global                     | `git diff starter -- tools test/app.test.js` empty; fingerprint `4b56096c90ea819d` at the top of `check-log.txt` and in line 1 of `load-log.txt`; no `data/`, no `env/production.env`; tags `starter`, `v1`, `v2` exist locally and on `origin`                                                                       |

If a real mistake by the assistant never happened, say so to the human. Never invent one.

## 12. Deliverable files: templates, owners, timing, reporting

### 12.0 Map

| File                                                                                      | Template                               | Voice                                    | Created                                | Filled or updated                                                                               | Content decided by                      |
| ----------------------------------------------------------------------------------------- | -------------------------------------- | ---------------------------------------- | -------------------------------------- | ----------------------------------------------------------------------------------------------- | --------------------------------------- |
| `BRIEF.md`                                                                                | §13 (the course gives none; adapt it)  | the owner's instruction to the assistant | with Brief 1, before any work          | one brief appended before each part; never edited later except an `Amendment`                   | the owner (§5.4)                        |
| `AI-LOG.md`                                                                               | §14 (course template)                  | factual account of the work              | right after Brief 1, with the P0 entry | one entry after each task                                                                       | you, truthfully                         |
| `RELEASE.md`                                                                              | §12.1 (none from the course; adapt it) | the owner, first person                  | end of P2, after tag `v2`              | plan, point of no return, rollback limits: P2 · gate: P3 · completed: P4 · observed numbers: P6 | the owner (§5.4); facts verified by you |
| `NOTES.md`                                                                                | §12.2 (none from the course; adapt it) | the owner, first person                  | P4                                     | candidates collected from P0; written at P4; machine section at P5–P6                           | the owner (§5.4)                        |
| `load-log.txt`, `release-log.txt`, `check-log.txt`                                        | none: raw tool output                  | none                                     | P5 and P6                              | never edited                                                                                    |                                         |
| `SELF_ASSESSMENT_REPORT.md`                                                               | §15 (course template)                  | the owner, first person                  | only on request                        |                                                                                                 | the owner (§5.4)                        |
| code and config (`Dockerfile`, `.dockerignore`, `src/`, `migrations/`, `env/`, `deploy/`) | none                                   |                                          | P1–P3                                  |                                                                                                 | you, inside the briefs                  |

For the files with no course template you may change headings and columns when it helps, provided every requirement of the rubric stays visible (criteria 3, 4, 5 and 6 in `docs/ia4-requirements.md`) and a grader can read the file in one pass. A committed file never contains template placeholders (`<…>`), TODOs or leftover instructions.

### 12.1 `RELEASE.md`

One row per step, covering every step of the README step 6 sequence. Replace the illustrative rows with verified facts.

```markdown
# RELEASE.md

## Plan

| #   | Step                   | Schema after | What is serving                 | Exact command                 | How to undo                                                 | Versions that run on this schema |
| --- | ---------------------- | ------------ | ------------------------------- | ----------------------------- | ----------------------------------------------------------- | -------------------------------- |
| 1   | Apply migration 002    | 002          | blue = v1 (100%)                | `npm run migrate:image -- v2` | `npm run migrate:image -- v2 down` (see point of no return) | v1 and v2                        |
| 2   | Release v2 as a canary | 002          | blue = v1, green = v2 in stages | `npm run release -- v2`       | `npm run rollback`                                          | v1 and v2                        |
| …   | …                      | …            | …                               | …                             | …                                                           | …                                |

## Point of no return

<the named step, or why there is none>

## The gate

- Limit: <value, observation window, minimum sample>
- Why this number: <the arithmetic from the load mix and the fault>
- What it misses: <what the router counters cannot see>

## What a rollback does not undo

<including what happens to a link that expired while v1 was serving; see §10.5>

## Observed in the run

<stage durations, failed requests outside and inside the bad canary, time to rollback, with load-log.txt line ranges>
```

### 12.2 `NOTES.md`

```markdown
# NOTES.md

## About the tools

| #   | Where (file:line) | What I observed | How I checked it | Effect on the run |
| --- | ----------------- | --------------- | ---------------- | ----------------- |

## What my machine could not do

<observed limits, or "Nothing.">
```

Only findings the owner confirmed (§5.4) and that you verified. A finding is not a failure: do not soften or hide it, and do not turn a verified fact into a complaint.

### 12.3 Handoff report (Vietnamese)

1. Status of each phase and the commit range and tags.
2. A table of every check ID with PASS/FAIL and where the evidence is (`check-log.txt`, `load-log.txt` line ranges, commit SHAs). **No marks, no total.**
3. Everything you asked the human and what they decided.
4. What you are least sure about, anything red, anything you could not verify, deviations from this file.
5. What the human should review first, and a reminder that they must be able to explain every part at the oral.

### 12.4 Progress notes

At each gate send the 5-line report (§7). Do not narrate every command.

## 13. `BRIEF.md`

One brief per hand-over: packaging, the change, the release scripts, and any later fix part. A brief is what the owner hands to the assistant, so it is written in the owner's voice as an instruction (imperative, first person where natural), with its limits and the check IDs or numbers that say it is done. The owner approves the outline at the P0 plan (§5.4). Commit each brief **before** the work it describes. A brief is never edited after its work begins: a change of scope is an appended `Amendment`, also approved by the owner.

```markdown
# BRIEF.md

## Brief <n> — <part> · <YYYY-MM-DD>

**Handed to:** <the assistant: tool and model>
**Starting point:** commit `<sha>`, tree clean, tags: <list>
**Task:** <what is asked, in plain sentences; the criterion and the files it serves>
**Limits:**

- Nothing under `tools/` and nothing in `test/app.test.js` may change.
- Allowed paths: <list>. Everything else is off limits.
- <other limits: no new dependencies, contracts to keep (§3 H8), no secrets>
  **Done when:**
- <command> → <expected, with check IDs or numbers>
- <command> → <expected>
- `git diff starter -- tools test/app.test.js` is empty

### Amendment <YYYY-MM-DD> (only if scope changed)

<what changed, who decided, why>
```

## 14. `AI-LOG.md`

### 14.1 Template (from the course)

Create `AI-LOG.md` at the repository root with a `# AI-LOG` title. One entry per task, written as you go, in this format:

````md
## <YYYY-MM-DD> — <what you were working on>

```
Tool: <Claude Code / Codex / Copilot / Cursor / something else / none>
Asked for: <the task you gave it, in one sentence>
Kept: <what you took as it came>
Changed: <what you rewrote, and why>
Rejected: <what you threw away, and why>
By hand: <the parts you wrote yourself>
```
````

A filled example from the course, for the level of detail expected:

```md
## 2026-10-09 — feature spec (IA#1)

Tool: Codex.
Asked for: a first draft of the acceptance criteria from my Flow section.
Kept: the three-way split arithmetic criterion.
Changed: its criteria said "works correctly" — rewrote each one with concrete values so it can fail.
Rejected: its refund flow. Refunds are a non-goal; I wrote that line instead.
By hand: the contract and the error table.
```

A weak entry, which scores badly: `## Week 3` / `Used AI for the frontend. Fixed some things.` It says nothing that can be checked. Three honest lines with checkable specifics are enough; `Rejected` and `By hand` are read most closely.

### 14.2 How to fill each field for this project

| Field       | Write                                                                                                                                                                                 |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Title       | date and the task, with the commit SHA of the work it describes once it exists, for example `— packaging linkbox as v1 (build commit abc1234)`                                        |
| `Tool`      | your name and model. If you do not know the model, ask the human.                                                                                                                     |
| `Asked for` | the task as one sentence, matching the brief number                                                                                                                                   |
| `Kept`      | what you shipped as first produced, naming files                                                                                                                                      |
| `Changed`   | what you rewrote **and what caught the problem**: a check ID and its output line, a test name, a `load-log.txt` line. This is where "the assistant got it wrong" lives.               |
| `Rejected`  | designs and options you discarded and why, including the options the human did not choose                                                                                             |
| `By hand`   | what the human wrote or edited themselves, or `nothing: all produced by the agent; the human decided D<n>`. If the tree contains changes you did not make, ask, and record them here. |

Granularity: one entry per task (brief written, packaging attempt, each red-check loop that taught something, the change, the scripts, each rehearsal, the final run, each human decision). Commit the entry in a `docs(ai-log)` commit right after that task's work, before moving on; never batch the log at the end. Rule 5 of the course applies to you: no secrets in prompts, no real user data, no classmate's work. Rule 6 (an LLM feature inside the product) does not apply to this assignment: the service has none.

### 14.3 Recording a human decision

When a question from §5 is answered, add an entry:

```
## <YYYY-MM-DD> — decision D<n>: <topic> (confirmed by the human)

Tool: <agent and model>.
Asked for: options and a recommendation for <topic>.
Kept: <the chosen option, and whether it was my recommendation>.
Changed: <if the human's choice differs from my recommendation, what I changed in the plan>.
Rejected: <the options not chosen, each with its reason>.
By hand: the decision itself, made by Phát<; plus anything the human typed or edited>.
```

## 15. `SELF_ASSESSMENT_REPORT.md` (only when the human asks)

Do not create, draft, or hint at scores before the human asks for it. When asked: re-run what you need (`npm run check`, `git status`, `git log`), ask the §5.4 items (claims per criterion, the two reflections, the full name), then write the file at the repository root from this template (the rubric rows and weights are in `docs/ia4-requirements.md`). The file is the owner's own statement: first person, no mention of the assistant proposing or the owner confirming.

### 15.1 Template

```md
# Self-assessment — IA#4

**Submitted by:** `23127449` — `<full name: ask the human>`

**Total I claim:** <sum>/100

| Criterion                          | Max | I claim | Evidence                                                                 |
| ---------------------------------- | --- | ------- | ------------------------------------------------------------------------ |
| 1. The image and its configuration | 20  | <n>     | <check IDs, tag v2, check-log.txt lines>                                 |
| 2. The change, behind a flag       | 10  | <n>     | <T3, F1–F7, commits>                                                     |
| 3. Migration and deploy order      | 15  | <n>     | <C1–C4, L5, RELEASE.md rows, migrations/002_*>                           |
| 4. The canary release              | 15  | <n>     | <L0–L4, load-log.txt lines a–b, deploy/release.js, RELEASE.md §The gate> |
| 5. The way back                    | 20  | <n>     | <L6–L9, load-log.txt lines, release-log.txt lines, deploy/rollback.js>   |
| 6. Brief, commits and checking     | 20  | <n>     | <BRIEF.md briefs, git log SHAs, AI-LOG.md entries>                       |

### What I did not manage

<frank paragraph>

### What I would do differently

<concrete paragraph>
```

### 15.2 How to fill it

- One row per criterion, the six above. The total in the table is the number in the zip name: `23127449_<total>.zip`. If they disagree, the table wins.
- **Evidence must point at something**: a file, a section, a tag, a commit SHA, a check ID, or a line range of `load-log.txt` (get it with `grep -n`). "I did this well" is not evidence. A row with no evidence counts as claimed-and-not-done.
- For each criterion, offer the owner the rubric bands that the verified results support, with the number you would pick (the lower one when unsure). The owner chooses. If a choice is far from the evidence, say so once with the evidence. Remind the owner that a claim 21 or more below the real mark also costs −3, and a claim more than 10 above costs more (honesty table in the rubric).
- **What I did not manage** is scored as honesty. Offer candidate statements built from real gaps (an `I10` flake, a gate that missed something, a check that took two runs, an unexplained line). An empty section on an imperfect submission reads worse than a frank paragraph; tell the owner that once if they choose to leave it empty.
- **What I would do differently** has to be specific to what happened in this assignment.
- Everything in the file states what is true about the work (H15). Tell the human to read it in full and correct it, and that anything in it they cannot explain scores zero at the oral.

## 16. Zip (only when the human asks, after the self-assessment)

From a clean tree with every deliverable committed: `git status --porcelain` is empty, `git worktree list` shows only the main tree (run `git worktree prune` if a stale entry is left), and no `.agent-work` content is tracked.

The zip root is the repository itself (so `SELF_ASSESSMENT_REPORT.md` is at the root) and includes `.git`. Exclude `data/`, `env/production.env`, `node_modules/`, `.agent-work/` and `rehearsal-*`.

```bash
# bash (WSL)
cd <repo> && zip -r ../23127449_<total>.zip . \
  -x 'data/*' 'env/production.env' 'node_modules/*' '.agent-work/*' 'rehearsal-*'
```

```powershell
# PowerShell 7 (Windows 10+ ships bsdtar, which writes a zip with -a)
cd <repo>
tar -a -c -f ..\23127449_<total>.zip --exclude=data --exclude=node_modules --exclude=production.env --exclude=.agent-work --exclude="rehearsal-*" .
```

Verify the archive in a temporary directory: list it (`unzip -l` or `tar -tf`) and confirm `.git/`, `SELF_ASSESSMENT_REPORT.md` and the deliverables of the rubric are present and that `data/`, `env/production.env` and `.agent-work/` are not. Extract it, then: `git status` clean, `git tag` lists `starter v1 v2`, `git diff starter -- tools test/app.test.js` empty, `node tools/check.js tools` prints the fingerprint `4b56096c90ea819d`, and the file name total equals the table total. Report the path and the checks to the human; the human uploads it from their `@student.hcmus.edu.vn` account.
