const Database = require("better-sqlite3");
const path = require("path");

const file = process.env.DB_FILE || path.join(__dirname, "data", "tracker.db");
if (file !== ":memory:") require("fs").mkdirSync(path.dirname(file), { recursive: true });

const db = new Database(file);
db.pragma("journal_mode = WAL");
db.exec(`
  CREATE TABLE IF NOT EXISTS investments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    category TEXT NOT NULL DEFAULT 'other',
    amount REAL NOT NULL CHECK (amount > 0),
    date TEXT NOT NULL,
    notes TEXT DEFAULT ''
  );
  CREATE TABLE IF NOT EXISTS earnings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    date TEXT NOT NULL UNIQUE,
    earnings REAL NOT NULL CHECK (earnings >= 0),
    expenses REAL NOT NULL DEFAULT 0 CHECK (expenses >= 0),
    notes TEXT DEFAULT ''
  );
`);
module.exports = db;
