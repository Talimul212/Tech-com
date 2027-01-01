// A real Postgres engine (PGlite) in one process, for development without installing or configuring a server.
import { cpSync, existsSync, mkdirSync, renameSync, rmSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { PGLiteSocketServer } from "@electric-sql/pglite-socket";

mkdirSync(".data", { recursive: true });

// Ending this process by force can leave the files half written. Each start therefore keeps a copy of
// the data once it is known to open, and "--restore" goes back to that copy.
const DATA = ".data/pg";
const COPY = ".data/pg-previous";
const NEW_COPY = ".data/pg-copying";

async function open() {
  rmSync(NEW_COPY, { recursive: true, force: true });
  const existed = existsSync(DATA);
  if (existed) cpSync(DATA, NEW_COPY, { recursive: true });
  const opened = await PGlite.create(DATA);
  if (existed) {
    rmSync(COPY, { recursive: true, force: true });
    renameSync(NEW_COPY, COPY);
  }
  return opened;
}

if (process.argv.includes("--restore") && existsSync(COPY)) {
  if (existsSync(DATA)) renameSync(DATA, `.data/pg-broken-${Date.now()}`);
  cpSync(COPY, DATA, { recursive: true });
}

const db = await open().catch(() => {
  console.error("\nThe local data did not open. To go back to the copy from the previous start, run: npm run db:local -- --restore");
  process.exit(1);
});
// PGlite has a single session. A second client would mix up its replies, so only one may connect.
const server = new PGLiteSocketServer({ db, port: 5433, host: "127.0.0.1", maxConnections: 1 });
await server.start();
console.log("Local Postgres ready on 127.0.0.1:5433 (data in .data/pg). Ctrl+C to stop.");

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, async () => {
    await server.stop();
    await db.close();
    process.exit(0);
  });
}
