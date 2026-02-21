import express from 'express';
import cors from 'cors';
import {
  initDb,
  getShiftEventsToday,
  getHoursWorkedToday,
  insertShiftEvent,
  getShiftEventById,
  updateShiftEvent,
  deleteShiftEvent,
  getEmployees,
  getEmployeeById,
  getEmployeeByEmployeeId,
  insertEmployee,
  updateEmployee,
  deleteEmployee,
  getProjects,
  getProjectById,
  getProjectByProjectId,
  insertProject,
  updateProject,
  deleteProject,
  insertInspectionRecord,
  getInspectionRecords,
  getInspectionRecordById,
  updateInspectionRecord,
  deleteInspectionRecord,
} from './db.js';

const app = express();
app.use(cors());
app.use(express.json());

// ---------- Attendance (Shift Events) ----------
app.get('/api/attendance/events/today', (req, res) => {
  try {
    const employeeId = req.query.employee_id || null;
    const events = getShiftEventsToday(employeeId);
    const hours = getHoursWorkedToday(employeeId);
    res.json({ events, hours_worked_today: hours });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.post('/api/attendance/clock', (req, res) => {
  try {
    const { employee_id, employee_name, shift_type, event_type, timestamp } = req.body;
    if (!employee_id || !employee_name || !shift_type || !event_type) {
      return res.status(400).json({ error: 'Missing employee_id, employee_name, shift_type, or event_type' });
    }
    if (event_type !== 'CLOCK_IN' && event_type !== 'CLOCK_OUT') {
      return res.status(400).json({ error: 'event_type must be CLOCK_IN or CLOCK_OUT' });
    }
    const row = insertShiftEvent(employee_id, employee_name, shift_type, event_type, timestamp || null);
    res.json(row);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.get('/api/attendance/events/:id', (req, res) => {
  try {
    const event = getShiftEventById(Number(req.params.id));
    if (!event) return res.status(404).json({ error: 'Event not found' });
    res.json(event);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.put('/api/attendance/events/:id', (req, res) => {
  try {
    const id = Number(req.params.id);
    const { employee_id, employee_name, shift_type, event_type, timestamp } = req.body;
    if (event_type !== undefined && event_type !== 'CLOCK_IN' && event_type !== 'CLOCK_OUT') {
      return res.status(400).json({ error: 'event_type must be CLOCK_IN or CLOCK_OUT' });
    }
    const updated = updateShiftEvent(id, {
      employee_id,
      employee_name,
      shift_type,
      event_type,
      timestamp,
    });
    if (!updated) return res.status(404).json({ error: 'Event not found' });
    res.json(updated);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.delete('/api/attendance/events/:id', (req, res) => {
  try {
    const deleted = deleteShiftEvent(Number(req.params.id));
    if (!deleted) return res.status(404).json({ error: 'Event not found' });
    res.status(204).send();
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// ---------- Employees ----------
app.get('/api/employees', (req, res) => {
  try {
    const list = getEmployees();
    res.json(list);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.post('/api/employees', (req, res) => {
  try {
    const { employee_id, name } = req.body;
    const eid = String(employee_id || '').trim();
    const n = String(name || '').trim();
    if (!eid || !n) return res.status(400).json({ error: 'Missing employee_id or name' });
    if (getEmployeeByEmployeeId(eid)) return res.status(400).json({ error: 'Employee ID already exists' });
    const row = insertEmployee(eid, n);
    res.status(201).json(row);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.get('/api/employees/:id', (req, res) => {
  try {
    const emp = getEmployeeById(Number(req.params.id));
    if (!emp) return res.status(404).json({ error: 'Employee not found' });
    res.json(emp);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.put('/api/employees/:id', (req, res) => {
  try {
    const id = Number(req.params.id);
    const { employee_id, name } = req.body;
    const updated = updateEmployee(id, { employee_id: employee_id?.trim(), name: name?.trim() });
    if (!updated) return res.status(404).json({ error: 'Employee not found' });
    res.json(updated);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.delete('/api/employees/:id', (req, res) => {
  try {
    const deleted = deleteEmployee(Number(req.params.id));
    if (!deleted) return res.status(404).json({ error: 'Employee not found' });
    res.status(204).send();
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// ---------- Projects ----------
app.get('/api/projects', (req, res) => {
  try {
    const list = getProjects();
    res.json(list);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.post('/api/projects', (req, res) => {
  try {
    const { project_id, name } = req.body;
    const pid = String(project_id || '').trim();
    const n = String(name || '').trim();
    if (!pid || !n) return res.status(400).json({ error: 'Missing project_id or name' });
    if (getProjectByProjectId(pid)) return res.status(400).json({ error: 'Project ID already exists' });
    const row = insertProject(pid, n);
    res.status(201).json(row);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.get('/api/projects/:id', (req, res) => {
  try {
    const proj = getProjectById(Number(req.params.id));
    if (!proj) return res.status(404).json({ error: 'Project not found' });
    res.json(proj);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.put('/api/projects/:id', (req, res) => {
  try {
    const id = Number(req.params.id);
    const { project_id, name } = req.body;
    const updated = updateProject(id, { project_id: project_id?.trim(), name: name?.trim() });
    if (!updated) return res.status(404).json({ error: 'Project not found' });
    res.json(updated);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.delete('/api/projects/:id', (req, res) => {
  try {
    const deleted = deleteProject(Number(req.params.id));
    if (!deleted) return res.status(404).json({ error: 'Project not found' });
    res.status(204).send();
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// ---------- Inspection Records ----------
app.get('/api/inspection/records', (req, res) => {
  try {
    const filters = {};
    if (req.query.record_date) filters.record_date = req.query.record_date;
    if (req.query.inspector_name) filters.inspector_name = req.query.inspector_name;
    const records = getInspectionRecords(filters);
    res.json(records);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.post('/api/inspection/records', (req, res) => {
  try {
    const { inspector_name, record_date, project_id, lp_number, part_number, good_parts, bad_parts } = req.body;
    if (!inspector_name || !record_date || !lp_number || part_number == null || good_parts == null) {
      return res.status(400).json({
        error: 'Missing required fields: inspector_name, record_date, lp_number, part_number, good_parts',
      });
    }
    const record = insertInspectionRecord({
      inspector_name,
      record_date,
      project_id: project_id || null,
      lp_number,
      part_number: String(part_number),
      good_parts: Number(good_parts),
      bad_parts: Number(bad_parts) || 0,
    });
    res.status(201).json(record);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.put('/api/inspection/records/:id', (req, res) => {
  try {
    const id = Number(req.params.id);
    const existing = getInspectionRecordById(id);
    if (!existing) {
      return res.status(404).json({ error: 'Record not found' });
    }
    const { inspector_name, record_date, project_id, lp_number, part_number, good_parts, bad_parts } = req.body;
    if (!inspector_name || !record_date || !lp_number || part_number == null || good_parts == null) {
      return res.status(400).json({
        error: 'Missing required fields: inspector_name, record_date, lp_number, part_number, good_parts',
      });
    }
    const record = updateInspectionRecord(id, {
      inspector_name,
      record_date,
      project_id: project_id || null,
      lp_number,
      part_number: String(part_number),
      good_parts: Number(good_parts),
      bad_parts: Number(bad_parts) || 0,
    });
    res.json(record);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.delete('/api/inspection/records/:id', (req, res) => {
  try {
    const id = Number(req.params.id);
    const existing = getInspectionRecordById(id);
    if (!existing) {
      return res.status(404).json({ error: 'Record not found' });
    }
    deleteInspectionRecord(id);
    res.status(204).send();
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

const PORT = process.env.PORT || 3001;
initDb()
  .then(() => {
    app.listen(PORT, () => console.log(`Server running at http://localhost:${PORT}`));
  })
  .catch((err) => {
    console.error('Failed to init DB:', err);
    process.exit(1);
  });
