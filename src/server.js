import { assertRuntimeConfig, config } from './config.js';
import { open } from './db.js';
import { createApp } from './app.js';

assertRuntimeConfig();
const db = open(config.dbPath);
const server = createApp(db, config);
server.listen(config.port, () =>
  console.log(`linkbox ${config.version} (${config.env}) on :${config.port}, db ${config.dbPath}`));

let shuttingDown = false;
function shutdown() {
  if (shuttingDown) return;
  shuttingDown = true;
  server.close(() => db.close());
  server.closeIdleConnections();
}

process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
