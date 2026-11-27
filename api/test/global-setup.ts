/// <reference types="vite/client" />
import "dotenv/config";
import {rm} from "node:fs/promises";
import {DataSource} from "typeorm";
import {E2E_ENV} from "./e2e.env.js";

const connection = {
    type: 'postgres',
    host: process.env.POSTGRES_HOST,
    port: Number(process.env.POSTGRES_PORT),
    username: process.env.POSTGRES_USER,
    password: process.env.POSTGRES_PASSWORD,
} as const;

// Миграции из исходников: приложение ищет их в dist (*.js), а тесты работают с .ts
const migrations = Object.values(import.meta.glob('../src/migrations/*.ts', {eager: true}))
    .flatMap((module) => Object.values(module as Record<string, Function>));

/** Создаёт тестовую базу, если её нет, и накатывает на неё миграции */
export async function setup(): Promise<void> {
    const postgres = new DataSource({...connection, database: 'postgres'});
    await postgres.initialize();
    const existing = await postgres.query('SELECT 1 FROM pg_database WHERE datname = $1', [E2E_ENV.POSTGRES_DB]);
    if (existing.length === 0) {
        await postgres.query(`CREATE DATABASE "${E2E_ENV.POSTGRES_DB}"`);
    }
    await postgres.destroy();

    const testDb = new DataSource({...connection, database: E2E_ENV.POSTGRES_DB, migrations});
    await testDb.initialize();
    await testDb.runMigrations();
    await testDb.destroy();
}

export async function teardown(): Promise<void> {
    await rm(E2E_ENV.UPLOAD_DIR, {recursive: true, force: true});
}
