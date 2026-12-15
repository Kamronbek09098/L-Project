import { DataSource } from "typeorm";


export default async function globalSetup() {
    try {
        process.loadEnvFile();
    } catch {}

    const db = new DataSource({
        type: 'postgres',
        url: process.env.DEFAULT_DB_URL
    });

    await db.initialize();

    const dbName = 'tilyor_test';

    await db.query(`DROP DATABASE IF EXISTS "${dbName}"`);

    await db.query(`CREATE DATABASE "${dbName}"`);

    await db.destroy();
}




