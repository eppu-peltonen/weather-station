import { Database } from "./types/weather.ts";
import { Pool } from "pg";
import { Kysely, PostgresDialect } from "kysely";
import dotenv from "dotenv";

dotenv.config();

const host = process.env.DB_HOST || "localhost";
const dbPort = process.env.DB_PORT ? parseInt(process.env.DB_PORT) : 5432;
const dbName = process.env.DB_NAME;
const username = process.env.DB_USER;
const password = process.env.DB_PASSWORD;

if (!dbName || !username || !password) {
    throw new Error("DB not configured. Missing environment variables.");
}

const dialect = new PostgresDialect({
    pool: new Pool({
        database: dbName,
        host: host,
        user: username,
        password: password,
        port: dbPort,
        max: 10,
    }),
});

export const db = new Kysely<Database>({
    dialect,
    log: ["error"],
});
