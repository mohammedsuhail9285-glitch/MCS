#!/usr/bin/env node
/**
 * Local PostgreSQL helper for development and CI.
 *
 * Starts a real PostgreSQL 17 cluster from the embedded binaries when no
 * system PostgreSQL server is available. Data is persisted in `.pgdata/`.
 *
 * Usage:
 *   node scripts/dev-db.mjs start   # initialise (first run) and start on :5433
 *   node scripts/dev-db.mjs stop    # stop the cluster
 *   node scripts/dev-db.mjs status  # connect and print version
 */
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import EmbeddedPostgres from "embedded-postgres";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const DATA_DIR = process.env.PGDATA_DIR || path.join(ROOT, ".pgdata");
const PORT = Number(process.env.PGPORT || 5433);
const DB_NAME = process.env.PGDATABASE || "cadence";
const USER = "postgres";
const PASSWORD = "postgres";
const action = process.argv[2] || "start";

function binaryDir() {
  const platform = process.platform;
  const arch = process.arch;
  const map = {
    "linux-x64": "@embedded-postgres/linux-x64",
    "linux-arm64": "@embedded-postgres/linux-arm64",
    "darwin-x64": "@embedded-postgres/darwin-x64",
    "darwin-arm64": "@embedded-postgres/darwin-arm64",
  };
  const pkg = map[`${platform}-${arch}`];
  if (!pkg) throw new Error(`Unsupported platform ${platform}-${arch}`);
  return path.join(ROOT, "node_modules", pkg, "native", "bin");
}

function run(bin, args, options = {}) {
  const result = spawnSync(path.join(binaryDir(), bin), args, {
    stdio: "inherit",
    ...options,
  });
  if (result.status !== 0) {
    throw new Error(`${bin} exited with status ${result.status}`);
  }
}

if (action === "stop") {
  if (!fs.existsSync(path.join(DATA_DIR, "PG_VERSION"))) {
    console.log("No local database cluster found at", DATA_DIR);
    process.exit(0);
  }
  run("pg_ctl", ["-D", DATA_DIR, "stop", "-m", "fast"]);
  console.log("PostgreSQL stopped.");
  process.exit(0);
}

if (action === "status") {
  run("psql", [
    "-h",
    "127.0.0.1",
    "-p",
    String(PORT),
    "-U",
    USER,
    "-d",
    DB_NAME,
    "-c",
    "select version();",
  ]);
  process.exit(0);
}

const pg = new EmbeddedPostgres({
  databaseDir: DATA_DIR,
  port: PORT,
  user: USER,
  password: PASSWORD,
  persistent: true,
  authMethod: "password",
  onLog: (msg) => {
    if (!String(msg).includes("database system is ready")) return;
    console.log("[postgres]", msg);
  },
  onError: (err) => console.error("[postgres:error]", err),
});

async function main() {
  if (!fs.existsSync(path.join(DATA_DIR, "PG_VERSION"))) {
    console.log("Initialising PostgreSQL data directory…");
    await pg.initialise();
  }
  await pg.start();
  try {
    await pg.createDatabase(DB_NAME);
    console.log(`Created database "${DB_NAME}".`);
  } catch {
    // already exists
  }
  console.log(`
  PostgreSQL ready
  ------------------------------------------
  URL: postgresql://${USER}:${PASSWORD}@localhost:${PORT}/${DB_NAME}
  Data: ${DATA_DIR}
  Stop: npm run db:stop
  ------------------------------------------
  `);

  const shutdown = async () => {
    console.log("\nStopping PostgreSQL…");
    await pg.stop();
    process.exit(0);
  };
  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);

  // Keep the process (and database) alive.
  setInterval(() => {}, 1 << 30);
}

main().catch(async (err) => {
  console.error(err);
  try {
    await pg.stop();
  } catch {}
  process.exit(1);
});
