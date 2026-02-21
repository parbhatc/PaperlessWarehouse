import initSqlJs from 'sql.js';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dbPath = path.join(__dirname, 'data', 'warehouse.db');

let db = null;

function rowsToObjects(columns, values) {
  return values.map((row) => {
    const o = {};
    columns.forEach((c, i) => (o[c] = row[i]));
    return o;
  });
}

function runQuery(sql, params = []) {
  if (params.length === 0) {
    const result = db.exec(sql);
    if (!result.length) return [];
    const [{ columns, values }] = result;
    return rowsToObjects(columns, values);
  }
  const stmt = db.prepare(sql);
  stmt.bind(params);
  const rows = [];
  while (stmt.step()) rows.push(stmt.getAsObject());
  stmt.free();
  return rows;
}

function runOne(sql, params = []) {
  const rows = runQuery(sql, params);
  return rows[0] ?? null;
}

function persist() {
  if (!db) return;
  try {
    const dir = path.dirname(dbPath);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    const data = db.export();
    fs.writeFileSync(dbPath, Buffer.from(data));
  } catch (e) {
    console.error('Failed to persist DB:', e.message);
  }
}

export async function initDb() {
  const SQL = await initSqlJs();
  try {
    const buf = fs.readFileSync(dbPath);
    db = new SQL.Database(buf);
  } catch {
    db = new SQL.Database();
  }
  // Ensure tables exist
  db.run(`
    CREATE TABLE IF NOT EXISTS shift_events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      employee_id TEXT NOT NULL,
      employee_name TEXT NOT NULL,
      shift_type TEXT NOT NULL,
      event_type TEXT NOT NULL CHECK (event_type IN ('CLOCK_IN', 'CLOCK_OUT')),
      timestamp TEXT NOT NULL
    )
  `);
  db.run(`CREATE INDEX IF NOT EXISTS idx_shift_events_timestamp ON shift_events(timestamp)`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_shift_events_employee_date ON shift_events(employee_id, date(timestamp))`);
  db.run(`
    CREATE TABLE IF NOT EXISTS employees (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      employee_id TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL
    )
  `);
  db.run(`
    CREATE TABLE IF NOT EXISTS projects (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      project_id TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL
    )
  `);
  db.run(`
    CREATE TABLE IF NOT EXISTS inspection_records (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      inspector_name TEXT NOT NULL,
      record_date TEXT NOT NULL,
      project_id TEXT,
      lp_number TEXT NOT NULL,
      part_number TEXT NOT NULL,
      good_parts INTEGER NOT NULL CHECK (good_parts >= 0),
      bad_parts INTEGER NOT NULL DEFAULT 0 CHECK (bad_parts >= 0),
      total_parts INTEGER NOT NULL CHECK (total_parts >= 0),
      created_at TEXT NOT NULL
    )
  `);
  db.run(`CREATE INDEX IF NOT EXISTS idx_inspection_record_date ON inspection_records(record_date)`);
  // Migrate: add project_id if missing
  try {
    const info = db.exec('PRAGMA table_info(inspection_records)');
    const hasProjectId = info[0] && info[0].values.some((r) => r[1] === 'project_id');
    if (!hasProjectId) {
      db.run('ALTER TABLE inspection_records ADD COLUMN project_id TEXT');
    }
  } catch (_) {}
  // Migrate old column name if present
  try {
    const info = db.exec('PRAGMA table_info(inspection_records)');
    if (info[0] && info[0].values.some((r) => r[1] === 'item_id_type')) {
      db.run('ALTER TABLE inspection_records RENAME COLUMN item_id_type TO part_number');
    }
  } catch (_) {}
  persist();
  return db;
}

export function getShiftEventsToday(employeeId = null) {
  const today = new Date().toISOString().slice(0, 10);
  if (employeeId) {
    return runQuery(
      `SELECT * FROM shift_events WHERE date(timestamp) = ? AND employee_id = ? ORDER BY timestamp`,
      [today, employeeId]
    );
  }
  return runQuery(`SELECT * FROM shift_events WHERE date(timestamp) = ? ORDER BY timestamp`, [today]);
}

export function getHoursWorkedToday(employeeId = null) {
  const events = getShiftEventsToday(employeeId);
  let totalMs = 0;
  let lastIn = null;
  for (const e of events) {
    if (e.event_type === 'CLOCK_IN') {
      lastIn = new Date(e.timestamp).getTime();
    } else if (e.event_type === 'CLOCK_OUT' && lastIn != null) {
      totalMs += new Date(e.timestamp).getTime() - lastIn;
      lastIn = null;
    }
  }
  return totalMs / (1000 * 60 * 60);
}

export function insertShiftEvent(employeeId, employeeName, shiftType, eventType, timestamp = null) {
  const ts = timestamp && !isNaN(Date.parse(timestamp)) ? new Date(timestamp).toISOString() : new Date().toISOString();
  db.run(
    `INSERT INTO shift_events (employee_id, employee_name, shift_type, event_type, timestamp) VALUES (?, ?, ?, ?, ?)`,
    [employeeId, employeeName, shiftType, eventType, ts]
  );
  const row = runOne('SELECT last_insert_rowid() as id');
  persist();
  return { id: row.id, timestamp: ts, event_type: eventType };
}

export function getShiftEventById(id) {
  return runOne('SELECT * FROM shift_events WHERE id = ?', [id]);
}

export function updateShiftEvent(id, updates) {
  const event = getShiftEventById(id);
  if (!event) return null;
  const employee_id = updates.employee_id !== undefined ? updates.employee_id : event.employee_id;
  const employee_name = updates.employee_name !== undefined ? updates.employee_name : event.employee_name;
  const shift_type = updates.shift_type !== undefined ? updates.shift_type : event.shift_type;
  const event_type = updates.event_type !== undefined ? updates.event_type : event.event_type;
  const timestamp = updates.timestamp !== undefined && !isNaN(Date.parse(updates.timestamp))
    ? new Date(updates.timestamp).toISOString()
    : event.timestamp;
  db.run(
    `UPDATE shift_events SET employee_id = ?, employee_name = ?, shift_type = ?, event_type = ?, timestamp = ? WHERE id = ?`,
    [employee_id, employee_name, shift_type, event_type, timestamp, id]
  );
  persist();
  return getShiftEventById(id);
}

export function deleteShiftEvent(id) {
  const event = getShiftEventById(id);
  if (!event) return false;
  db.run('DELETE FROM shift_events WHERE id = ?', [id]);
  persist();
  return true;
}

// ---------- Employees ----------
export function getEmployees() {
  return runQuery('SELECT * FROM employees ORDER BY employee_id');
}

export function getEmployeeById(id) {
  return runOne('SELECT * FROM employees WHERE id = ?', [id]);
}

export function getEmployeeByEmployeeId(employeeId) {
  return runOne('SELECT * FROM employees WHERE employee_id = ?', [employeeId]);
}

export function insertEmployee(employeeId, name) {
  db.run('INSERT INTO employees (employee_id, name) VALUES (?, ?)', [employeeId, name]);
  const row = runOne('SELECT last_insert_rowid() as id');
  persist();
  return getEmployeeById(row.id);
}

export function updateEmployee(id, updates) {
  const emp = getEmployeeById(id);
  if (!emp) return null;
  const employee_id = updates.employee_id !== undefined ? updates.employee_id : emp.employee_id;
  const name = updates.name !== undefined ? updates.name : emp.name;
  db.run('UPDATE employees SET employee_id = ?, name = ? WHERE id = ?', [employee_id, name, id]);
  persist();
  return getEmployeeById(id);
}

export function deleteEmployee(id) {
  const emp = getEmployeeById(id);
  if (!emp) return false;
  db.run('DELETE FROM employees WHERE id = ?', [id]);
  persist();
  return true;
}

// ---------- Projects ----------
export function getProjects() {
  return runQuery('SELECT * FROM projects ORDER BY project_id');
}

export function getProjectById(id) {
  return runOne('SELECT * FROM projects WHERE id = ?', [id]);
}

export function getProjectByProjectId(projectId) {
  return runOne('SELECT * FROM projects WHERE project_id = ?', [projectId]);
}

export function insertProject(projectId, name) {
  db.run('INSERT INTO projects (project_id, name) VALUES (?, ?)', [projectId, name]);
  const row = runOne('SELECT last_insert_rowid() as id');
  persist();
  return getProjectById(row.id);
}

export function updateProject(id, updates) {
  const proj = getProjectById(id);
  if (!proj) return null;
  const project_id = updates.project_id !== undefined ? updates.project_id : proj.project_id;
  const name = updates.name !== undefined ? updates.name : proj.name;
  db.run('UPDATE projects SET project_id = ?, name = ? WHERE id = ?', [project_id, name, id]);
  persist();
  return getProjectById(id);
}

export function deleteProject(id) {
  const proj = getProjectById(id);
  if (!proj) return false;
  db.run('DELETE FROM projects WHERE id = ?', [id]);
  persist();
  return true;
}

export function insertInspectionRecord(record) {
  const totalParts = (record.good_parts ?? 0) + (record.bad_parts ?? 0);
  const created_at = new Date().toISOString();
  db.run(
    `INSERT INTO inspection_records (inspector_name, record_date, project_id, lp_number, part_number, good_parts, bad_parts, total_parts, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      record.inspector_name,
      record.record_date,
      record.project_id ?? null,
      record.lp_number,
      record.part_number,
      record.good_parts,
      record.bad_parts ?? 0,
      totalParts,
      created_at,
    ]
  );
  const row = runOne('SELECT last_insert_rowid() as id');
  persist();
  return { id: row.id, total_parts: totalParts, created_at };
}

export function getInspectionRecords(filters = {}) {
  let sql = `SELECT * FROM inspection_records WHERE 1=1`;
  const params = [];
  if (filters.record_date) {
    sql += ` AND record_date = ?`;
    params.push(filters.record_date);
  }
  if (filters.inspector_name) {
    sql += ` AND inspector_name = ?`;
    params.push(filters.inspector_name);
  }
  sql += ` ORDER BY created_at DESC`;
  return runQuery(sql, params);
}

export function getInspectionRecordById(id) {
  return runOne('SELECT * FROM inspection_records WHERE id = ?', [id]);
}

export function updateInspectionRecord(id, record) {
  const totalParts = (record.good_parts ?? 0) + (record.bad_parts ?? 0);
  db.run(
    `UPDATE inspection_records SET inspector_name = ?, record_date = ?, project_id = ?, lp_number = ?, part_number = ?, good_parts = ?, bad_parts = ?, total_parts = ? WHERE id = ?`,
    [
      record.inspector_name,
      record.record_date,
      record.project_id ?? null,
      record.lp_number,
      record.part_number,
      record.good_parts,
      record.bad_parts ?? 0,
      totalParts,
      id,
    ]
  );
  persist();
  return getInspectionRecordById(id);
}

export function deleteInspectionRecord(id) {
  db.run('DELETE FROM inspection_records WHERE id = ?', [id]);
  persist();
  return true;
}

export default { initDb, getShiftEventsToday, getHoursWorkedToday, insertShiftEvent, insertInspectionRecord, getInspectionRecords, getInspectionRecordById, updateInspectionRecord, deleteInspectionRecord };
