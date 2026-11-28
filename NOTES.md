# Notes

## About the tools

| Where | What I observed | How I checked it | Effect on the run |
| --- | --- | --- | --- |
| `tools/router/router.js:21,32` and `tools/load.js:85–135` | I found that the router counts upstream transport errors and 5xx responses. The load client also checks response status, fields, URLs and hit counts. | I traced the routing counter updates and the load client's response assertions. | My canary gate can miss a contract failure or a lost link. The continuous client log checks those conditions separately. |
| `tools/report.js:36,49` and `tools/load.js:173–175,200` | I found that L1 identifies a clean end by looking for a `FINAL` line. | My 160-second rehearsal ended using the duration timer, wrote `FINAL`, and passed L1. | L1 confirms the footer was written. I use Ctrl+C in the load terminal for the final run. |
| `tools/check.js:259–267`, starter `Dockerfile:7`, `package.json:9` and `src/config.js:5` | I saw I15 pass on the starter even though its container command invoked `npm start`, which runs migrations. | I ran the starter image checks and traced the starter database path to `./data/app.db`. The check removes the startup container before reading migration status in a fresh container that shares only `/data`. | The startup migration state was stored in the discarded container filesystem. My image runs `node src/server.js` directly and keeps the migration CLI separate. |

## What my machine could not do

Nothing.
