# AI-LOG

## 2026-11-28 — starter preflight and packaging brief (41331b1)

```
Tool: Codex (GPT-6).
Asked for: Read the rules and starter, verify the baseline, and outline the three handovers before implementation.
Kept: Brief 1 and its I1–I15 gate. The baseline image checker reported four passes and eleven failures. The six old-client tests and T1–T3 passed.
Changed: Used the image checker's isolated test containers and volumes for the baseline after identifying the conflict between the README cleanup and the limits on Compose volume deletion.
Rejected: Treated the starter's I15 pass as insufficient evidence of separate startup and migration. The starter CMD runs npm start, and the checker discards the container-local database before inspecting the volume.
By hand: Phát approved the three handover outlines and the baseline approach.
```

## 2026-11-28 — decisions D1–D5

```
Tool: Codex (GPT-6).
Asked for: Evaluate production config validation, expiry input, canary stages and limits, rollback targeting, and flag behavior.
Kept: Validate production config at server startup (D1). Reject explicit null, strings, and values outside the Date range when expiry is enabled (D2). Observe 10% and 20% for at least 15 seconds each, poll every 500 ms, require a sample, and stop at the first new slot error (D3). Route rollback to the other healthy slot at full weight, or to the stable slot during the approved split (D4). Preserve the flag on rollback (D5).
Changed: None. Phát chose the recommended option for each decision.
Rejected: Import-time validation also gates migrations. Treating null as absent extends the expiry contract. A two-error threshold or a ratio with a minimum sample delays rollback. Refusing every split blocks an operator from restoring the stable slot during a canary. Clearing the flag adds a database write to rollback.
By hand: Phát made decisions D1–D5.
```

## 2026-11-28 — package linkbox as v1 (dace43b)

```
Tool: Codex (GPT-6).
Asked for: Package linkbox according to Brief 1 and verify the result before tagging v1.
Kept: The allow-listed build context, non-root user, writable /data, runtime configuration, separate migration command, and graceful server shutdown.
Changed: Switched the base from Node 22.22.0 Debian slim to Alpine after I2 reported 326 MB against its 300 MB limit. The Alpine image reported 229 MB and passed all 15 image checks again after a build from the clean packaging commit.
Rejected: Debian slim exceeded the image size limit despite passing the other fourteen checks.
By hand: Phát chose to validate the production token at server startup.
```

## 2026-11-28 — expiry handover and implementation (cd8338c, e4cfc17)

```
Tool: Codex (GPT-6).
Asked for: Add and verify expiry and migration 002 within Brief 2.
Kept: The nullable expiry column, database flag, request-time reads, and four focused tests. The v2 tag rebuild passed all 26 image, change, and compatibility checks.
Changed: Added the expiry guard before the hit update after the test for an expired redirect returned 302 instead of 410. The test now checks that an expired redirect leaves the hit count unchanged.
Rejected: Treating null as an omitted lifetime would accept it with HTTP 201 when the approved contract requires HTTP 400. The new input test exercised that distinction.
By hand: Phát selected the expiry input rules in D2 and approved the brief scope.
```

## 2026-11-28 — approve rollback documentation (cf09fa9)

```
Tool: Codex (GPT-6).
Asked for: Propose release plan language about the point of no return and the effects of traffic rollback.
Kept: The migration down and up result and the 410, 302, 410 sequence verified with v1 and v2 on one database.
Changed: None. Phát approved both proposed passages.
Rejected: Describing migration down as a reversible traffic operation would omit the loss of expiration timestamps and flag state.
By hand: Phát approved the two passages in RELEASE.md.
```

## 2026-11-28 — release and rollback handover and rehearsal (37bc644, 7ff4880, 858a947)

```
Tool: Codex (GPT-6).
Asked for: Implement the approved canary stages and traffic rollback, and verify them with a continuous rehearsal.
Kept: Docker health before traffic, the first-error gate, confirmation of both rollback paths from router state, and the gate explanation in RELEASE.md. The rehearsal passed L0–L9 at 38.9 requests per second. One of six bad-canary requests failed, with zero failures outside that canary.
Changed: Used the load timer for the ignored rehearsal capture so the Windows process could finish and write its footer without an external kill.
Rejected: Using Docker health alone would let the drill through. The rehearsal release output shows Docker reported blue healthy before the router counted its first 5xx.
By hand: Phát selected the gate, rollback target and flag behavior in D3–D5.
```

## 2026-11-28 — select the tool findings (47553a0)

```
Tool: Codex (GPT-6).
Asked for: Present verified tool findings for NOTES.md.
Kept: All three findings covering router counters, the L1 footer, and the starter I15 result.
Changed: None. Phát selected all three findings.
Rejected: Omitting the findings would leave the relevant checks and their limitations undocumented.
By hand: Phát selected the findings to include.
```

## 2026-11-28 — decision D6: run with a manual load terminal

```
Tool: Codex (GPT-6).
Asked for: Confirm readiness for the final run and choose how it starts and ends on Windows.
Kept: Start the load in a second terminal when blue is healthy, and press Ctrl+C after the final hold.
Changed: None. Phát approved the recommended manual start and stop.
Rejected: The duration timer was useful in rehearsal. For the final run, the operator can stop after the actual hold using the README procedure.
By hand: Phát authorized the final run and chose to handle the load terminal.
```

## 2026-11-28 — final run and evidence (9d19aaf, 9b2befd)

```
Tool: Codex (GPT-6).
Asked for: Run the approved migration, release, rollback, and drill sequence, then verify and preserve the evidence.
Kept: One continuous load log and both command logs. The log checks passed L0–L9, the full check passed 39 of 39, and the three files passed UTF-8 validation. The gate returned traffic to v2 after one failure at 10%.
Changed: The first wait expired before the operator started the load. The stack stayed on healthy v1 and migration 002 waited for a real tick. During evidence staging, the generic whitespace check flagged Docker Compose progress lines. I compared the staged blobs to the captured files under the existing Git text attributes and preserved the output.
Rejected: Editing the progress lines would alter the raw record. Starting migrations before the load tick would lose the continuous evidence of the migration order.
By hand: Phát started and stopped the load in the second terminal.
```

## 2026-11-28 — confirm machine result (550ebbb)

```
Tool: Codex (GPT-6).
Asked for: Document any machine limitation after the final run.
Kept: Nothing. The final run sustained 39.3 requests per second and the full check passed.
Changed: None. Phát chose the proposed wording.
Rejected: Describing restricted sandbox connectivity as a machine limitation would misstate the run, which completed using Docker and Git from the host.
By hand: Phát selected the machine result in NOTES.md.
```

## 2026-11-28 — self-assessment and release plan correction (4462c01, 6204cf7)

```
Tool: Codex (GPT-6).
Asked for: Audit the rubric, close the gaps in the release plan, and reassess the submission using synchronized evidence.
Kept: The original final-run logs, tags, scripts and tests. The full checker re-read those logs and passed all 39 checks after the documentation change.
Changed: The first review found that the reset row referred to a backup without a restoration procedure and the drill build row only suggested skipping the release. The plan now describes the actual irreversible reset and gives the command to remove the unused drill image. I checked image removal on a temporary tag and verified that all three evidence files retained the same bytes.
Rejected: Rerunning the continuous load to replace evidence for a documentation-only correction would discard the original run without validating any new runtime change.
By hand: Phát approved the correction, the reassessment after verification, and the reflection on the disposable volume.
```
