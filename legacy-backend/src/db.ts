import path from "node:path";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";
import { Kysely, PostgresDialect } from "kysely";
import pg, { Pool } from "pg";
import { getTypeParser } from "pg-types";
import type { Database } from "./models/weather";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({
    path: path.resolve(__dirname, "../../.env"),
});

const host = process.env.DB_HOST || "localhost";
const dbPort = process.env.DB_PORT ? parseInt(process.env.DB_PORT, 10) : 5432;
const dbName = process.env.DB_NAME;
const username = process.env.DB_USER;
const password = process.env.DB_PASSWORD;

console.log(
    `Connecting to DB at ${host}:${dbPort}, database: ${dbName}, user: ${username}`,
);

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
        types: {
            getTypeParser: getTypeParser.bind(pg.types),
        },
    }),
});

pg.types.setTypeParser(1114, (str) => new Date(`${str}Z`)); // timestamp without timezone as UTC
pg.types.setTypeParser(1184, (str) => new Date(`${str}Z`)); // timestamp with timezone as UTC

export const db = new Kysely<Database>({
    dialect,
    log: ["error"],
});
