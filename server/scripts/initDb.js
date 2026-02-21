/**
 * Initialize SQLite DB and create tables per SCHEMA_AND_LOGIC.md
 */
import Database from 'better-sqlite3';
import { fileURLToPath } from 'url';
import path from 'path';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dbPath = path.join(__dirname, '..', 'data', 'warehouse.db');

const db = new Database(dbPath);

// Shift events: each row is one CLOCK_IN or CLOCK_OUT (sessions model)
db.exec(`
  CREATE TABLE IF NOT EXISTS shift_events (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    employee_id TEXT NOT NULL,
    employee_name TEXT NOT NULL,
    shift_type TEXT NOT NULL,
    event_type TEXT NOT NULL CHECK (event_type IN ('CLOCK_IN', 'CLOCK_OUT')),
    timestamp TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_shift_events_timestamp ON shift_events(timestamp);
  CREATE INDEX IF NOT EXISTS idx_shift_events_employee_date ON shift_events(employee_id, date(timestamp));
`);

// Inspection records
db.exec(`
  CREATE TABLE IF NOT EXISTS inspection_records (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    inspector_name TEXT NOT NULL,
    record_date TEXT NOT NULL,
    lp_number TEXT NOT NULL,
    part_number TEXT NOT NULL,
    good_parts INTEGER NOT NULL CHECK (good_parts >= 0),
    bad_parts INTEGER NOT NULL DEFAULT 0 CHECK (bad_parts >= 0),
    total_parts INTEGER NOT NULL CHECK (total_parts >= 0),
    created_at TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_inspection_record_date ON inspection_records(record_date);
`);

db.close();
console.log('Database initialized at', dbPath);
