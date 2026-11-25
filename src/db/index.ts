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
const agent = new Agent({
  allowH2: true,
  keepAliveTimeout: 2 * 60_000,
  keepAliveMaxTimeout: 10 * 60_000,
  // A socket that died with the network (laptop sleep, Wi-Fi change) otherwise
  // hangs a page for the TCP retry window; fail fast and let the next request
  // reconnect instead.
  connectTimeout: 10_000,
  headersTimeout: 20_000,
  bodyTimeout: 20_000,
});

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
    try {
      return await undiciFetch(url, {
        ...(init as Record<string, unknown>),
        dispatcher: agent,
      });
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
