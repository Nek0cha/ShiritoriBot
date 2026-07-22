import path from "node:path";
import fs from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { initSchema } from "./schema";

const DATA_DIR = path.join(__dirname, "..", "..", "data");
const DB_PATH = path.join(DATA_DIR, "shiritori.sqlite");

let db: DatabaseSync | undefined;

export function getDb(): DatabaseSync {
  if (db) return db;
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  db = new DatabaseSync(DB_PATH);
  db.exec("PRAGMA journal_mode = WAL;");
  db.exec("PRAGMA foreign_keys = ON;");
  initSchema(db); // CREATE TABLE IF NOT EXISTSのみなので何度呼んでも安全
  return db;
}

export function closeDb(): void {
  db?.close();
  db = undefined;
}
