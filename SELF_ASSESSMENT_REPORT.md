# Self-assessment — IA#4

**Submitted by** `23127449` — Nguyễn Tấn Phát

**Total I claim** 100/100

I rebuilt both images from the `v1` and `v2` Git tags and ran the full checker against those images and the recorded continuous load run. After clarifying the release plan in `6204cf7`, I reran the full checker and `npm test`. All 39 checks and all 10 tests passed. The documentation correction preserved the original evidence files byte for byte.

| Criterion | Max | I claim | Evidence |
| --- | ---: | ---: | --- |
| 1. The image and its configuration | 20 | 20 | Tag `v2` at `e4cfc17`. [I1–I15](check-log.txt#L13-L27) all passed, including a 229 MB non-root image and production startup guards. In [I10](check-log.txt#L22), the in-flight request received HTTP 200 and `docker stop` took 1.4 seconds. |
| 2. The change, behind a flag | 10 | 10 | [T3](check-log.txt#L10) and [F1–F7](check-log.txt#L30-L36) all passed. In [F4 of the recorded full check](check-log.txt#L33), the second instance saw the flag change in 3 ms. [The expiry tests](test/expiry.test.js) also cover invalid lifetimes and verify that expired redirects leave the hit count unchanged. |
| 3. Migration and deploy order | 15 | 15 | [C1–C4](check-log.txt#L39-L42) and [L5](check-log.txt#L50) passed. The [migration mark and the following v1 traffic](load-log.txt#L21-L40) show 17 sampled seconds before v2 served its first request. [The revised plan](RELEASE.md#plan) gives the schema, serving state, command, undo or irreversible effect, and compatible versions for all 13 steps. It describes the irreversible reset and gives the command to remove the unused drill image. [The point of no return](RELEASE.md#point-of-no-return) identifies loss of expiry data on migration down. |
| 4. The canary release | 15 | 15 | [L0–L4](check-log.txt#L45-L49) passed in one continuous run at 39.3 requests per second with zero failures outside the bad canary. [The first release](load-log.txt#L39-L72) held 10% and 20% for 15 sampled seconds each. [The release script](deploy/release.js#L51-L65) waits for Docker health before shifting traffic. [The gate section](RELEASE.md#the-gate) explains the threshold, expected fault rate and what the router counters miss. |
| 5. The way back | 20 | 20 | [L6–L9](check-log.txt#L51-L54) passed. [Manual rollback](release-log.txt#L39-L42) confirmed blue at 100% through `GET /state`, and [automatic rollback](release-log.txt#L61-L72) restored green after one HTTP 500 at 10%. [The load log](load-log.txt#L139-L166) and L8 show the bad canary and the one-second rollback result. [The rollback limits](RELEASE.md#what-a-rollback-does-not-undo) explain what happens to the schema, the flag and an expired link. |
| 6. Brief, commits and checking | 20 | 20 | Tag `starter` points to `0b3d892`. The [three briefs](BRIEF.md) precede their implementation commits in order: `41331b1` → `dace43b`, `cd8338c` → `e4cfc17`, and `37bc644` → `7ff4880`. [AI-LOG.md](AI-LOG.md#2026-11-28--package-linkbox-as-v1-dace43b) records I2 catching the 326 MB Debian slim candidate and the decision to switch to Alpine. [T1–T2](check-log.txt#L8-L9) confirm the fingerprint and protected starter paths. |

### What I did not manage

I did not take or restore a backup of the disposable rehearsal volume. The release plan now records that reset as irreversible.

### What I would do differently

For a release with data I needed to keep, I would take and test a backup before deleting a volume.
