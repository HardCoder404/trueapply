import { neon, neonConfig } from "@neondatabase/serverless";
import { drizzle, type NeonHttpDatabase } from "drizzle-orm/neon-http";
import { Agent, fetch as undiciFetch } from "undici";

import * as schema from "./schema";

export type Database = NeonHttpDatabase<typeof schema>;

let db: Database | undefined;

// Every query is an HTTPS request to Neon. Node's default agent drops idle
// sockets after 4 s and speaks HTTP/1.1, so each page paid a fresh TLS
// handshake and parallel queries each opened their own socket. One HTTP/2
// connection kept warm between page views multiplexes them instead.
function newAgent() {
  return new Agent({
    allowH2: true,
    // Idle sockets past a minute tend to be dropped silently by NATs, and the
    // next request on one only fails after the TCP retry window (about 11 s).
    // Recycle sooner and let TCP keepalives notice a dead peer early.
    keepAliveTimeout: 60_000,
    keepAliveMaxTimeout: 5 * 60_000,
    connect: { keepAlive: true, keepAliveInitialDelay: 20_000 },
    // A socket that died with the network (laptop sleep, Wi-Fi change) otherwise
    // hangs a page for the TCP retry window; fail fast and let the next request
    // reconnect instead.
    connectTimeout: 10_000,
    headersTimeout: 20_000,
    bodyTimeout: 20_000,
  });
}

// After a quiet spell the kept socket may be dead without anyone noticing,
// most of all on a serverless function that was frozen between requests. A
// write on it would fail and cannot safely be sent twice, so a connection
// idle this long is replaced before it is used.
const idleLimitMs = 30_000;
let agent = newAgent();
let lastUsed = Date.now();

function freshAgent() {
  if (Date.now() - lastUsed > idleLimitMs) {
    void agent.close().catch(() => {});
    agent = newAgent();
  }
  lastUsed = Date.now();
  return agent;
}

const transportCodes = new Set(["ETIMEDOUT", "ECONNRESET", "EPIPE", "UND_ERR_SOCKET"]);

function isTransportError(error: unknown) {
  let current: unknown = error;
  for (let depth = 0; current instanceof Error && depth < 5; depth++) {
    if (
      "code" in current &&
      typeof current.code === "string" &&
      transportCodes.has(current.code)
    ) {
      return true;
    }
    current = current.cause;
  }
  return false;
}

// Only a plain SELECT is safe to send twice; a write that timed out may have landed.
function isReadOnly(init?: RequestInit) {
  if (typeof init?.body !== "string") return false;
  try {
    const { query } = JSON.parse(init.body) as { query?: unknown };
    return typeof query === "string" && /^\s*select\b/i.test(query);
  } catch {
    return false;
  }
}

function causeChain(error: unknown) {
  const parts: string[] = [];
  let current: unknown = error;
  for (let depth = 0; current instanceof Error && depth < 5; depth++) {
    const code =
      "code" in current && typeof current.code === "string" ? ` ${current.code}` : "";
    parts.push(`${current.name}${code}: ${current.message}`);
    current = current.cause;
  }
  return parts.join(" <- ");
}

export function getDb(): Database {
  if (db) return db;

  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL is not set. Copy .env.example to .env and fill it in.");
  }

  // DB_LOG=1 prints every statement and the duration of each round trip, so
  // slow pages can be attributed to the database or ruled out.
  const log = process.env.DB_LOG === "1";
  neonConfig.fetchFunction = async (url: string | URL, init?: RequestInit) => {
    const started = Date.now();
    const dispatcher = freshAgent();
    const send = () =>
      undiciFetch(url, { ...(init as Record<string, unknown>), dispatcher });
    try {
      return await send();
    } catch (error) {
      // undici reports every transport failure as "fetch failed"; the cause
      // chain is what says whether it was DNS, a timeout or a dropped socket.
      // A dead kept-alive socket gets one more try on a fresh connection, for
      // reads only.
      console.error(
        `[db] request failed after ${Date.now() - started} ms: ${causeChain(error)}`,
      );
      if (isTransportError(error) && isReadOnly(init)) return await send();
      throw error;
    } finally {
      if (log) console.log(`[db] round trip ${Date.now() - started} ms`);
    }
  };
  const logger = log
    ? { logQuery: (query: string) => console.log(`[db] ${query.slice(0, 90)}`) }
    : false;
  db = drizzle(neon(connectionString), { schema, logger });
  return db;
}
