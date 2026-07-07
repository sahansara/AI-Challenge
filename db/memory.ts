import Database from "better-sqlite3";
import path from "path";
import fs from "fs";

const railwayDataDir = "/data";

const DB_PATH =
  process.env.NODE_ENV === "production" &&
  fs.existsSync(railwayDataDir)
    ? path.join(railwayDataDir, "memory.db")
    : path.join(process.cwd(), "memory.db");

let db: Database.Database | null = null;

function getDB() {
  if (!db) {
    db = new Database(DB_PATH);

    db.exec(`
      CREATE TABLE IF NOT EXISTS turns (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        session TEXT NOT NULL,
        role TEXT NOT NULL,
        content TEXT NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );

      CREATE INDEX IF NOT EXISTS idx_session
      ON turns(session, id);
    `);
  }

  return db;
}

export interface Turn {
  role: "user" | "assistant";
  content: string;
}

// Shape returned by getSessions() — one row per distinct session,
// aggregated from the turns table.
export interface SessionSummary {
  session: string;
  turns: number;
  last: string; // ISO datetime string (SQLite CURRENT_TIMESTAMP)
}

export function saveTurn(
  session: string,
  role: "user" | "assistant",
  content: string
) {
  getDB()
    .prepare(
      "INSERT INTO turns (session, role, content) VALUES (?, ?, ?)"
    )
    .run(session, role, content);
}

export function getHistory(session: string, limit = 10): Turn[] {
  const rows = getDB()
    .prepare(
      `SELECT role, content
       FROM turns
       WHERE session = ?
       ORDER BY id DESC
       LIMIT ?`
    )
    .all(session, limit) as Turn[];

  return rows.reverse();
}

export function getSessions(): SessionSummary[] {
  return getDB()
    .prepare(`
      SELECT session,
             COUNT(*) as turns,
             MAX(created_at) as last
      FROM turns
      GROUP BY session
      ORDER BY last DESC
    `)
    .all() as SessionSummary[];
}