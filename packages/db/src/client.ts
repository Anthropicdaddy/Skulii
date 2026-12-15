import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import * as schema from "@school-erp/db";

const sql = neon(process.env.DATABASE_URL!);
export const db: ReturnType<typeof drizzle> = drizzle(sql, { schema });

export type DB = typeof db;
