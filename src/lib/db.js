import path from "node:path";
import Database from "better-sqlite3";

const db = new Database(path.join(process.cwd(), "invoice-tracker.db"));

db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");

export default db;
