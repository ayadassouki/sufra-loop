import { neon, type NeonQueryFunction } from "@neondatabase/serverless";

let sql: NeonQueryFunction<false, false> | undefined;

/** Neon's HTTP driver: one request per query, a good fit for serverless functions. */
export function getSql(): NeonQueryFunction<false, false> {
  if (!sql) {
    const url = process.env.DATABASE_URL;
    if (!url) {
      throw new Error("DATABASE_URL is not set. Copy .env.example to .env.local and add your Neon URL.");
    }
    sql = neon(url);
  }
  return sql;
}

/** The demo has exactly one event: "tonight". */
export const TONIGHT_ID = 1;
