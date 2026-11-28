# IA#4 — Release and rollback · rubric

_Class 23KTPM1_

**CSC13114 · individual assignment · 3% of the course · 100 points**

Package a small service, release a change to it while traffic keeps flowing, let a bad release fail on a small share of that traffic, and go back. A script measures the two numbers this assignment is about: **how many requests failed**, and **how long the way back took**.

Given in session 8, Friday, November 27, 2026, and done at home. Start from the starter repository linked in this assignment; its `README.md` gives the steps, and `docs/CHANGE.md` specifies the change.

Use your assistant. Nothing in this assignment asks you to type code yourself: it scores what the service does under load, what you handed over, and how you checked what came back.

**Due Thursday, December 3, 2026, 22:00.** Done alone — this is not team work. Write `RELEASE.md`, `NOTES.md`, `BRIEF.md`, `AI-LOG.md` and `SELF_ASSESSMENT_REPORT.md` in English. The mark out of 100 converts directly: 100 points are 3% of the course, so 80 points are 2.4%.

## What you hand in

One zip of your repository, including `.git`, so that your tags and the order of your commits can be read. It must contain:

| File                                                   | What it is                                                                                                     |
| ------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------- |
| tags `starter`, `v1`, `v2`                             | `starter` = the repository as you received it, `v1` = packaged with the same behaviour, `v2` = with the change |
| `Dockerfile`, `.dockerignore`, `src/config.js`, `env/` | the packaging and the configuration per environment                                                            |
| `src/`, `migrations/002_*.up.sql` + `.down.sql`        | the change in `docs/CHANGE.md`, from your assistant, with your fixes                                           |
| `deploy/release.js`, `deploy/rollback.js`              | `npm run release -- <tag>` and `npm run rollback`                                                              |
| `RELEASE.md`                                           | the plan, as a table of steps, and what a rollback does not undo (criteria 3 and 5)                            |
| `NOTES.md`                                             | anything you think is wrong with a tool, and anything your machine could not do (criterion 6)                  |
| `BRIEF.md`                                             | what you handed over to your assistant each time (criterion 6)                                                 |
| `load-log.txt`                                         | one continuous run of `npm run load`, from before the migration to after the bad release                       |
| `release-log.txt`                                      | the output of every migrate, release and rollback command in that run                                          |
| `check-log.txt`                                        | `npm run check 2>&1 \| tee check-log.txt`, after that run                                                      |
| `AI-LOG.md`                                            | as for every assignment                                                                                        |
| `SELF_ASSESSMENT_REPORT.md`                            | see How to submit                                                                                              |

Leave out `data/` and `env/production.env`.

## The tools are not yours to change

The load script, the router, the checks and the drill are in `tools/`. **Nothing under `tools/` and nothing in `test/app.test.js` may change.** Checked with `git diff` against the starter, and with the fingerprint printed at the top of every `npm run check` and in the first line of `load-log.txt`.

**The fingerprint must read `4b56096c90ea819d`.**

If either was changed, criteria 1 and 2 are scored from our run with our copy of the tools, and criteria 4 and 5 are scored 0: a log from a load script that was edited no longer measures anything. If you think a tool is wrong, write it in `NOTES.md`: that is a finding, not a failure.

## What is scored

| #   | Criterion                       | Points |
| --- | ------------------------------- | ------ |
| 1   | The image and its configuration | 20     |
| 2   | The change, behind a flag       | 10     |
| 3   | Migration and deploy order      | 15     |
| 4   | The canary release              | 15     |
| 5   | The way back                    | 20     |
| 6   | Brief, commits and checking     | 20     |

The check IDs below are the ones `npm run check` prints. Criteria 1 and 2 and the `C` checks of criterion 3 come from our run on your `v2`, built from your `Dockerfile`, on Node 22.13 or later. If our run and `check-log.txt` disagree, we score our run and say so in the feedback.

### 1. The image and its configuration — 20 points

Checks `I1`–`I15`. `I10` times `docker stop` and can turn red once on a busy machine, even for our own solution: when `I10` is the only red check in our run, we run the image checks once more and score the second run.

| Points | What it looks like                            |
| ------ | --------------------------------------------- |
| 20     | All 15 green.                                 |
| 14–19  | 1–3 red: two points fewer for each.           |
| 5–13   | 4–7 red.                                      |
| 0–4    | More than 7 red, or the image does not build. |

### 2. The change, behind a flag — 10 points

Checks `T3` and `F1`–`F7`.

| Points | What it looks like |
| ------ | ------------------ |
| 10     | All 8 green.       |
| 7–9    | 1 red.             |
| 3–6    | 2–3 red.           |
| 0–2    | More than 3 red.   |

### 3. Migration and deploy order — 15 points

Checks `C1`–`C4` and `L5`, and `RELEASE.md`: one row per step, with the schema after it, what is serving, the exact command, how to undo it, and which versions can run on that schema.

| Points | What it looks like                                                                                                                                                                                                        |
| ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 13–15  | `C1`–`C4` and `L5` green. Every row of `RELEASE.md` has all five columns, and the table matches the tags, migrations and commands in the repository. The point of no return is named, or the plan says why there is none. |
| 8–12   | All those checks green, but the undo or the version column is missing or vague for some steps.                                                                                                                            |
| 3–7    | `C4` or `L5` red: no way back from the migration, or no evidence that it ran before the deploy.                                                                                                                           |
| 0–2    | `C1` red (`v1` does not survive the migration), or no plan.                                                                                                                                                               |

### 4. The canary release — 15 points

Checks `L0`–`L4`, from `load-log.txt`.

| Points | What it looks like                                                                                                                                                                                                                                                                                               |
| ------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 13–15  | All green: one run, zero failed requests outside the bad canary, at least two stages below 100% with the first at 25% or less for at least 10 seconds. `deploy/release.js` waits for Docker to report healthy before it moves traffic. `RELEASE.md` gives the gate's limit, why that number, and what it misses. |
| 8–12   | All green, but the limit is not explained, or the script moves traffic on a timer without waiting for health.                                                                                                                                                                                                    |
| 3–7    | Some failed requests, explained in `RELEASE.md` with what caused them; or only one stage below 100%.                                                                                                                                                                                                             |
| 0–2    | Failed requests with no explanation, or no log.                                                                                                                                                                                                                                                                  |

### 5. The way back — 20 points

Checks `L6`–`L9`, from the same run. Time to rollback runs from the bad version's first failed request to its last answered request, as `L8` prints it. The limit is 5 minutes. Below the limit, a faster time earns nothing extra.

| Points | What it looks like                                                                                                                                                                                                                                                                                                             |
| ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 18–20  | All green. The gate stopped the bad release by itself: `release-log.txt` shows it, with no command from you. `npm run rollback` is one command, and it confirms the new weights from `GET :8081/state`. `RELEASE.md` says what a rollback does not undo, including what happens to a link that expired while `v1` was serving. |
| 12–17  | All green, but you stopped the bad release by running `npm run rollback` yourself, or `RELEASE.md` does not say what a rollback leaves behind.                                                                                                                                                                                 |
| 5–11   | One of `L6`–`L9` red: no rollback across the migration, time to rollback over 5 minutes, or the bad version took more than 25% of the traffic.                                                                                                                                                                                 |
| 0–4    | More than one red, or no rollback under load.                                                                                                                                                                                                                                                                                  |

### 6. Brief, commits and checking — 20 points

Read from `git log`, `BRIEF.md` and `AI-LOG.md`.

| Points | What it looks like                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| ------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 17–20  | The untouched starter is committed and tagged `starter` before any change. `BRIEF.md` has a brief for each hand-over, with its limits (`tools/` included) and the check IDs or numbers that say it is done. Packaging, the change and the release scripts are separate commits, each after a clean commit, so that `git diff` shows that part alone. `AI-LOG.md` has real Changed and Rejected lines: at least one thing your assistant got wrong, and which check or log line caught it. |
| 11–16  | All of it is there, but some briefs have no way of saying when the work is done, or Rejected is empty.                                                                                                                                                                                                                                                                                                                                                                                    |
| 4–10   | Briefs or log written as a summary afterwards, or commits that mix several parts.                                                                                                                                                                                                                                                                                                                                                                                                         |
| 0–3    | No `BRIEF.md` or no `AI-LOG.md`.                                                                                                                                                                                                                                                                                                                                                                                                                                                          |

A history split or rebuilt after the work was finished does not count as one commit per part; it scores at the level for commits that mix several parts. We check this with the commit times and what `AI-LOG.md` says.

## How to submit

One zip file, named after your student ID and the total you give yourself: `<StudentID>_<total>.zip`, for example `23127001_82.zip`. Turn it in from your `<StudentID>@student.hcmus.edu.vn` Google account.

The zip must contain `SELF_ASSESSMENT_REPORT.md`: one row per criterion in this rubric, the marks you claim, and evidence pointing at a file, a tag, a commit, a check ID or a line range of `load-log.txt` — plus a short what I did not manage. The total in that table is the number in the file name. Template on Classroom.

A wrong file name costs no marks but delays your result — the grading script matches submissions to the class list by that name.

## Honesty adjustment

Your self-assessment is compared with the mark you actually earn. The gap is your total − the mark, on the same 100-point scale.

| Gap                            | Adjustment                                          |
| ------------------------------ | --------------------------------------------------- |
| within ±10                     | none — this is normal calibration                   |
| +11 to +20                     | −3                                                  |
| +21 to +30                     | −6                                                  |
| more than +30                  | −10                                                 |
| −21 or worse                   | −3 — read the rubric before you score yourself down |
| no `SELF_ASSESSMENT_REPORT.md` | −10, and the file-name total is ignored             |

A criterion you claim with no evidence line counts as claimed-and-not-done for this comparison. The adjustment never takes a submission below 0.

## Notes

The logs are evidence, not the grade. We may build your tags and replay the sequence; a log that the repository cannot reproduce scores 0 on criteria 4 and 5.

The bad canary is meant to fail. Its failed requests do not count against criterion 4, and the fewer of them there are, the better your gate did its job.

The numbers depend on your laptop only as far as `L2` asks: 20 requests a second over the run. If your machine cannot hold that, say so in `NOTES.md` and tell us before the deadline.
