# Linkbox release and rollback

## Plan

I run the steps in order from the repository root in PowerShell 7 with the staging configuration. I build `linkbox:v1` and `linkbox:v2` from their Git tags with `APP_VERSION=1.0.0` and `APP_VERSION=2.0.0`, respectively.

| Step | Schema after | What is serving | Exact command or action | How I undo it | Compatible versions |
| --- | --- | --- | --- | --- | --- |
| Clear the disposable rehearsal stack and volume | Empty | No slots | `docker compose down -v` | Irreversible for the removed data. I took no backup of the disposable rehearsal volume. The next steps create a fresh volume and initialize schema 001. | None until migration 001 |
| Start the router | Empty | Router only | `docker compose up -d --build router` | `docker compose stop router` before any traffic starts. | None until migration 001 |
| Apply migration 001 | 001 | Router only | `npm run migrate:image -- v1` | For a disposable database with traffic stopped, `npm run migrate:image -- v1 down` drops the links table. | v1 |
| Start blue and wait for healthy | 001 | Blue v1 at 100% | `$env:BLUE_TAG = 'v1'; docker compose up -d --no-deps blue; Remove-Item Env:BLUE_TAG`. Repeat `docker inspect -f '{{.State.Health.Status}}' linkbox-blue-1` until it prints `healthy`. | Stop blue before starting the load with `$env:BLUE_TAG = 'v1'; docker compose stop blue; Remove-Item Env:BLUE_TAG`. | v1 |
| Start continuous traffic | 001 | Blue v1 at 100% | `npm run load` in a second terminal | Ctrl+C in the load terminal. To collect evidence, keep it running through the last hold. | v1 |
| Apply migration 002 and hold for at least 10 seconds | 002 | Blue v1 at 100% | `npm run migrate:image -- v2` followed by `Start-Sleep -Seconds 12`. | Keep 002 for a traffic rollback. To remove it with only v1 serving and v2 stopped, run `npm run migrate:image -- v2 down` after accounting for expiry data loss. | v1, v2, v3-bad |
| Release v2 | 002 | Blue v1 and green v2 during canary, then green v2 at 100% | `npm run release -- v2` | `npm run rollback` after promotion. The gate restores blue on a canary error. | v1, v2, v3-bad |
| Enable expiry and hold for at least 10 seconds | 002 | Green v2 at 100% | Run the PowerShell commands below, then `Start-Sleep -Seconds 12`. | Repeat the PUT with `@{ enabled = $false }` as the body. Confirm `flags.expiry` is false. | v1, v2, v3-bad |
| Roll traffic back and hold for at least 10 seconds | 002 | Blue v1 at 100% | `npm run rollback` followed by `Start-Sleep -Seconds 12`. | `npm run release -- v2` canaries v2 again. | v1, v2, v3-bad |
| Release v2 again | 002 | Blue v1 and green v2 during canary, then green v2 at 100% | `npm run release -- v2` | `npm run rollback` while blue still runs healthy v1. | v1, v2, v3-bad |
| Build the drill image | 002 | Green v2 at 100% | `npm run drill:build -- v2` | Before deploying the drill, run `docker image rm linkbox:v3-bad` if no container uses the image. This leaves the active slot and database intact. | v1, v2, v3-bad |
| Attempt the bad canary and hold for at least 10 seconds after it stops | 002 | Green v2 and blue v3-bad during canary, then green v2 at 100% | `npm run release -- v3-bad`. After confirming the gate restored green and the command exited 1, run `Start-Sleep -Seconds 12`. | The canary gate restores green automatically and confirms its weight. Blue stays running at 0%. | v1, v2, v3-bad |
| Finish the continuous load run | 002 | Green v2 at 100% | Ctrl+C in the load terminal. Verify the `FINAL` and `RESULT` footer. | Ending the load closes this evidence run. Repeat the sequence from the reset step to collect a new continuous log. | v1, v2, v3-bad |

```powershell
$stagingToken = (Get-Content env/staging.env | Where-Object { $_ -like 'ADMIN_TOKEN=*' }).Substring('ADMIN_TOKEN='.Length)
Invoke-RestMethod -Method Put -Uri http://127.0.0.1:8080/admin/flags/expiry `
  -Headers @{ 'x-admin-token' = $stagingToken } -ContentType application/json `
  -Body (@{ enabled = $true } | ConvertTo-Json -Compress)
(Invoke-RestMethod -Uri http://127.0.0.1:8080/version).flags
```

## Point of no return

I treat `npm run migrate:image -- v2 down` as the point of no return for expiry data. It removes stored expiration times and the flag state. Reapplying migration 002 keeps the links and hit counts, with no expiration times and the flag off.

## The gate

I wait for Docker to report the idle slot healthy. I then assign 10% and 20% for at least 15 seconds each, polling the router every 500 milliseconds. In each stage I compare the current counters with the previous snapshot. I require at least one observed request before advancing. At the first new canary error, I restore the stable slot to 100%, confirm weights through `GET /state`, and exit with status 1.

At 40 requests per second, a 10% stage sends about four per second to the canary. Link reads and redirects make up about 70% of requests. The drill fails 30% of those, so the canary's expected error rate is 21%, or about 0.84 errors per second at the first stage. I use a one-error limit to stop quickly and meet the zero-failure goal for healthy releases. A transient error can also trigger it, and more requests can fail between polls or while a request is already in flight.

The router records upstream connection failures and 5xx responses. The gate can miss wrong statuses below 500, incorrect bodies, missing version headers, lost links, and failures between the client and router. I use the continuous load log to check those separately.

## What a rollback does not undo

I roll back traffic to v1 while keeping schema 002, stored links, expiration times, and the flag state. v2 keeps running. v1 redirects a link whose expiry time has passed and counts the hit. When v2 serves that link again with expiry enabled, it returns `410` without counting another hit.

## Observed in the run

| Event | Observation | Evidence |
| --- | --- | --- |
| Migration to 002 | The migration mark appeared at T+19.7 s. v1 served for 17 sampled seconds on schema 002 before v2 handled a request. | [load-log.txt, lines 21–40](load-log.txt#L21-L40) |
| First v2 release | v2 held 10% and 20% for 15 sampled seconds each, then took 100%. The flag was then enabled and verified through `GET /version`. | [load-log.txt, lines 39–72](load-log.txt#L39-L72), [release-log.txt, lines 31–37](release-log.txt#L31-L37) |
| Manual rollback and return to v2 | The router confirmed blue at 100%. v1 served alone for 12 sampled seconds. The second release again spent 15 sampled seconds at each canary weight before v2 took 100%. | [load-log.txt, lines 84–131](load-log.txt#L84-L131), [release-log.txt, lines 39–54](release-log.txt#L39-L54) |
| Bad canary and recovery | Blue peaked at 10% and answered two requests, with one HTTP 500. The gate restored green at 100%, confirmed weights through `GET /state`, and the release command exited 1. L8 measured 1 second from the first failed request to the last bad response. The next 24 sampled seconds were on v2 with zero failures. | [load-log.txt, lines 139–166](load-log.txt#L139-L166), [release-log.txt, lines 70–72](release-log.txt#L70-L72), [check-log.txt, lines 52–54](check-log.txt#L52-L54) |
| Whole run | L2 measured 6,046 requests in 154 one-second samples, or 39.3 requests per second. The final footer counted 6,076 requests in total. There were zero failures outside the bad canary. | [load-log.txt, lines 167–169](load-log.txt#L167-L169), [check-log.txt, lines 45–48](check-log.txt#L45-L48) |
