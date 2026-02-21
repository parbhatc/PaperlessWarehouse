import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { toast } from 'react-toastify';

const API = '/api';

function toDatetimeLocal(isoString) {
  if (!isoString) return '';
  const d = new Date(isoString);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

// Build sessions: pair each CLOCK_IN with the next CLOCK_OUT (or null)
function buildSessions(events) {
  const sorted = [...events].sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));
  const sessions = [];
  for (let i = 0; i < sorted.length; i++) {
    const e = sorted[i];
    if (e.event_type === 'CLOCK_IN') {
      const next = sorted[i + 1];
      const outEvent = next && next.event_type === 'CLOCK_OUT' ? next : null;
      sessions.push({ inEvent: e, outEvent });
      if (outEvent) i++;
    }
  }
  return sessions;
}

function IconEdit({ className }) {
  return (
    <svg className={className} xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
      <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
    </svg>
  );
}

function IconTrash({ className }) {
  return (
    <svg className={className} xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="3 6 5 6 21 6" />
      <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
      <line x1="10" y1="11" x2="10" y2="17" />
      <line x1="14" y1="11" x2="14" y2="17" />
    </svg>
  );
}

function IconPlus({ className }) {
  return (
    <svg className={className} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="12" y1="5" x2="12" y2="19" />
      <line x1="5" y1="12" x2="19" y2="12" />
    </svg>
  );
}

export default function Attendance() {
  const [employees, setEmployees] = useState([]);
  const [selectedEmployee, setSelectedEmployee] = useState(null);
  const [shiftType, setShiftType] = useState('Morning');
  const [clockInTime, setClockInTime] = useState(() => toDatetimeLocal(new Date().toISOString()));
  const [clockOutTime, setClockOutTime] = useState('');
  const [events, setEvents] = useState([]);
  const [hoursWorkedToday, setHoursWorkedToday] = useState(0);
  const [loading, setLoading] = useState(false);
  const [showClockForm, setShowClockForm] = useState(false);
  const [editingSession, setEditingSession] = useState(null);
  const [editForm, setEditForm] = useState({});

  const fetchEmployees = async () => {
    try {
      const res = await fetch(`${API}/employees`);
      if (res.ok) setEmployees(await res.json());
    } catch (_) {}
  };

  const fetchToday = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API}/attendance/events/today`);
      if (!res.ok) throw new Error('Failed to load attendance');
      const data = await res.json();
      setEvents(data.events || []);
      setHoursWorkedToday(data.hours_worked_today ?? 0);
    } catch (e) {
      toast.error(e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEmployees();
  }, []);

  useEffect(() => {
    fetchToday();
    const t = setInterval(fetchToday, 30000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key !== 'Escape') return;
      if (showClockForm) setShowClockForm(false);
      if (editingSession) setEditingSession(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showClockForm, editingSession]);

  const addEntry = async () => {
    if (!selectedEmployee) {
      toast.error('Select an employee');
      return;
    }
    if (!clockInTime) {
      toast.error('Enter Clock In time');
      return;
    }
    if (!clockOutTime) {
      toast.error('Enter Clock Out time');
      return;
    }
    const tsIn = new Date(clockInTime).toISOString();
    const tsOut = new Date(clockOutTime).toISOString();
    try {
      await fetch(`${API}/attendance/clock`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          employee_id: selectedEmployee.employee_id,
          employee_name: selectedEmployee.name,
          shift_type: shiftType,
          event_type: 'CLOCK_IN',
          timestamp: tsIn,
        }),
      });
      await fetch(`${API}/attendance/clock`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          employee_id: selectedEmployee.employee_id,
          employee_name: selectedEmployee.name,
          shift_type: shiftType,
          event_type: 'CLOCK_OUT',
          timestamp: tsOut,
        }),
      });
      toast.success('Entry added.');
      setShowClockForm(false);
      setClockOutTime('');
      await fetchToday();
    } catch (e) {
      toast.error(e.message);
    }
  };

  const sessions = buildSessions(events);

  const openEditSession = (session) => {
    setEditingSession(session);
    setEditForm({
      employee_id: session.inEvent.employee_id,
      employee_name: session.inEvent.employee_name,
      shift_type: session.inEvent.shift_type,
      clockIn: toDatetimeLocal(session.inEvent.timestamp),
      clockOut: session.outEvent ? toDatetimeLocal(session.outEvent.timestamp) : '',
    });
  };

  const saveEditSession = async () => {
    if (!editingSession) return;
    const { inEvent, outEvent } = editingSession;
    try {
      await fetch(`${API}/attendance/events/${inEvent.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          employee_id: editForm.employee_id?.trim(),
          employee_name: editForm.employee_name?.trim(),
          shift_type: editForm.shift_type,
          timestamp: editForm.clockIn ? new Date(editForm.clockIn).toISOString() : inEvent.timestamp,
        }),
      });
      if (editForm.clockOut) {
        if (outEvent) {
          await fetch(`${API}/attendance/events/${outEvent.id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ timestamp: new Date(editForm.clockOut).toISOString() }),
          });
        } else {
          await fetch(`${API}/attendance/clock`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              employee_id: editForm.employee_id?.trim(),
              employee_name: editForm.employee_name?.trim(),
              shift_type: editForm.shift_type,
              event_type: 'CLOCK_OUT',
              timestamp: new Date(editForm.clockOut).toISOString(),
            }),
          });
        }
      }
      toast.success('Entry updated.');
      setEditingSession(null);
      await fetchToday();
    } catch (e) {
      toast.error(e.message || 'Update failed');
    }
  };

  const deleteSession = async (session) => {
    try {
      await fetch(`${API}/attendance/events/${session.inEvent.id}`, { method: 'DELETE' });
      if (session.outEvent) {
        await fetch(`${API}/attendance/events/${session.outEvent.id}`, { method: 'DELETE' });
      }
      toast.success('Entry deleted.');
      await fetchToday();
    } catch (e) {
      toast.error(e.message || 'Delete failed');
    }
  };

  const formatTime = (ts) => {
    if (!ts) return '—';
    const d = new Date(ts);
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  };

  const formatDuration = (ms) => {
    const totalMins = Math.round(ms / (1000 * 60));
    const hours = Math.floor(totalMins / 60);
    const mins = totalMins % 60;
    const parts = [];
    if (hours > 0) parts.push(hours === 1 ? '1 hour' : `${hours} hours`);
    if (mins > 0) parts.push(mins === 1 ? '1 min' : `${mins} mins`);
    return parts.length ? parts.join(' ') : '< 1 min';
  };

  const sessionHours = (session) => {
    if (!session.outEvent) return '—';
    const ms = new Date(session.outEvent.timestamp) - new Date(session.inEvent.timestamp);
    return formatDuration(ms);
  };

  const totalDurationDisplay =
    hoursWorkedToday >= 0 ? formatDuration(hoursWorkedToday * 3600 * 1000) : '0 mins';

  const escapeCsv = (v) => {
    const s = String(v ?? '');
    if (/[",\r\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
    return s;
  };

  const downloadTodayCsv = () => {
    const today = new Date().toISOString().slice(0, 10);
    const headers = ['Employee ID', 'Employee Name', 'Shift Type', 'Clock In', 'Clock Out', 'Hours'];
    const rows = sessions.map((s) => [
      s.inEvent.employee_id,
      s.inEvent.employee_name,
      s.inEvent.shift_type,
      s.inEvent.timestamp ? new Date(s.inEvent.timestamp).toLocaleString() : '',
      s.outEvent?.timestamp ? new Date(s.outEvent.timestamp).toLocaleString() : '—',
      sessionHours(s),
    ]);
    const csv = '\uFEFF' + [headers.map(escapeCsv).join(','), ...rows.map((r) => r.map(escapeCsv).join(','))].join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `attendance-${today}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
    toast.success('CSV downloaded.');
  };

  return (
    <div className="w-full max-w-4xl mx-auto space-y-6 px-0 sm:px-0">
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3">
        <h2 className="text-xl sm:text-2xl font-bold text-white">Attendance</h2>
        <button
          type="button"
          onClick={() => setShowClockForm(true)}
          className="flex items-center justify-center gap-2 px-4 py-3 sm:py-2.5 rounded-xl bg-safety-orange hover:bg-orange-600 text-white font-bold transition min-h-[44px] w-full sm:w-auto"
          title="Clock In / Out"
        >
          <IconPlus className="w-6 h-6 flex-shrink-0" />
          Clock In / Out
        </button>
      </div>

      {showClockForm && createPortal(
        <div
          className="fixed inset-0 z-[100] bg-black/80 flex items-end sm:items-center justify-center p-0 sm:p-4 overflow-y-auto"
          style={{ top: 0, left: 0, right: 0, bottom: 0 }}
          onClick={() => setShowClockForm(false)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="bg-industrial-panel border border-industrial-border rounded-t-xl sm:rounded-xl p-6 w-full max-w-md space-y-4 max-h-[90vh] overflow-y-auto my-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-lg font-semibold text-white">Clock In / Out</h3>
            <div>
              <label className="block text-sm font-medium text-gray-400 mb-1">Employee</label>
              <select
                value={selectedEmployee ? selectedEmployee.id : ''}
                onChange={(e) => {
                  const id = e.target.value;
                  setSelectedEmployee(employees.find((emp) => String(emp.id) === id) || null);
                }}
                className="w-full px-4 py-3 rounded-lg bg-industrial-dark border border-industrial-border text-white text-lg"
              >
                <option value="">Select employee…</option>
                {employees.map((emp) => (
                  <option key={emp.id} value={emp.id}>
                    {emp.employee_id} – {emp.name}
                  </option>
                ))}
              </select>
              {employees.length === 0 && (
                <p className="text-gray-500 text-sm mt-1">Add employees in the Employees section first.</p>
              )}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-400 mb-1">Shift Type</label>
              <select
                value={shiftType}
                onChange={(e) => setShiftType(e.target.value)}
                className="w-full px-4 py-3 rounded-lg bg-industrial-dark border border-industrial-border text-white text-lg"
              >
                <option value="Morning">Morning</option>
                <option value="Afternoon">Afternoon</option>
                <option value="Night">Night</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-400 mb-1">Clock In Time</label>
              <input
                type="datetime-local"
                value={clockInTime}
                onChange={(e) => setClockInTime(e.target.value)}
                className="w-full px-4 py-3 rounded-lg bg-industrial-dark border border-industrial-border text-white text-lg font-mono"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-400 mb-1">Clock Out Time</label>
              <input
                type="datetime-local"
                value={clockOutTime}
                onChange={(e) => setClockOutTime(e.target.value)}
                className="w-full px-4 py-3 rounded-lg bg-industrial-dark border border-industrial-border text-white text-lg font-mono"
              />
            </div>
            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={addEntry}
                className="flex-1 py-3 rounded-xl bg-industrial-border hover:bg-industrial-muted text-white font-bold"
              >
                Add Entry
              </button>
              <button
                type="button"
                onClick={() => setShowClockForm(false)}
                className="flex-1 py-3 rounded-xl bg-industrial-dark border border-industrial-border text-white font-medium"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      <div className="bg-industrial-panel border border-industrial-border rounded-xl p-4 sm:p-6 overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-2 mb-4">
          <h3 className="text-lg font-semibold text-white">Today&apos;s Events</h3>
          <div className="flex flex-wrap items-center gap-2">
            {sessions.length > 0 && (
              <button
                type="button"
                onClick={downloadTodayCsv}
                className="px-3 py-1.5 rounded-lg border border-industrial-border text-gray-300 hover:text-white hover:bg-industrial-border text-sm font-medium"
              >
                Download CSV
              </button>
            )}
            <span className="text-xl sm:text-2xl font-mono font-bold text-white">
              Total: {totalDurationDisplay}
            </span>
          </div>
        </div>
        {loading && events.length === 0 ? (
          <p className="text-gray-400">Loading…</p>
        ) : sessions.length === 0 ? (
          <p className="text-gray-500">No events today. Use &quot;Clock In / Out&quot; to add.</p>
        ) : (
          <div className="overflow-x-auto -mx-4 sm:mx-0 px-4 sm:px-0">
            <table className="w-full text-left min-w-[520px] text-sm sm:text-base">
              <thead>
                <tr className="border-b border-industrial-border text-gray-400 text-sm">
                  <th className="py-2 pr-2 sm:pr-4">ID</th>
                  <th className="py-2 pr-2 sm:pr-4">Name</th>
                  <th className="py-2 pr-2 sm:pr-4">Clock In</th>
                  <th className="py-2 pr-2 sm:pr-4">Clock Out</th>
                  <th className="py-2 pr-2 sm:pr-4">Hours</th>
                  <th className="py-2 w-20 sm:w-24 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {sessions.map((session) => (
                  <tr key={session.inEvent.id} className="border-b border-industrial-border last:border-0">
                    <td className="py-2 pr-2 sm:pr-4 font-mono text-white">{session.inEvent.employee_id}</td>
                    <td className="py-2 pr-2 sm:pr-4 text-gray-300">{session.inEvent.employee_name}</td>
                    <td className="py-2 pr-2 sm:pr-4 font-mono text-green-400">{formatTime(session.inEvent.timestamp)}</td>
                    <td className="py-2 pr-2 sm:pr-4 font-mono text-red-400">
                      {session.outEvent ? formatTime(session.outEvent.timestamp) : '—'}
                    </td>
                    <td className="py-2 pr-2 sm:pr-4 font-mono text-gray-300">{sessionHours(session)}</td>
                    <td className="py-2 text-right">
                      <div className="flex justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => openEditSession(session)}
                          className="min-w-[44px] min-h-[44px] sm:min-w-0 sm:min-h-0 p-2.5 sm:p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-industrial-border inline-flex items-center justify-center"
                          title="Edit"
                        >
                          <IconEdit className="w-5 h-5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteSession(session)}
                          className="min-w-[44px] min-h-[44px] sm:min-w-0 sm:min-h-0 p-2.5 sm:p-1.5 rounded-lg text-gray-400 hover:text-red-400 hover:bg-industrial-border inline-flex items-center justify-center"
                          title="Delete"
                        >
                          <IconTrash className="w-5 h-5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {editingSession && createPortal(
        <div
          className="fixed inset-0 z-[100] bg-black/80 flex items-end sm:items-center justify-center p-0 sm:p-4 overflow-y-auto"
          style={{ top: 0, left: 0, right: 0, bottom: 0 }}
          onClick={() => setEditingSession(null)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="bg-industrial-panel border border-industrial-border rounded-t-xl sm:rounded-xl p-6 w-full max-w-md space-y-4 max-h-[90vh] overflow-y-auto my-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-lg font-semibold text-white">Edit entry</h3>
            <div>
              <label className="block text-sm font-medium text-gray-400 mb-1">Employee ID</label>
              <input
                type="text"
                value={editForm.employee_id || ''}
                onChange={(e) => setEditForm((f) => ({ ...f, employee_id: e.target.value }))}
                className="w-full px-4 py-3 rounded-lg bg-industrial-dark border border-industrial-border text-white"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-400 mb-1">Employee Name</label>
              <input
                type="text"
                value={editForm.employee_name || ''}
                onChange={(e) => setEditForm((f) => ({ ...f, employee_name: e.target.value }))}
                className="w-full px-4 py-3 rounded-lg bg-industrial-dark border border-industrial-border text-white"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-400 mb-1">Shift Type</label>
              <select
                value={editForm.shift_type || 'Morning'}
                onChange={(e) => setEditForm((f) => ({ ...f, shift_type: e.target.value }))}
                className="w-full px-4 py-3 rounded-lg bg-industrial-dark border border-industrial-border text-white"
              >
                <option value="Morning">Morning</option>
                <option value="Afternoon">Afternoon</option>
                <option value="Night">Night</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-400 mb-1">Clock In</label>
              <input
                type="datetime-local"
                value={editForm.clockIn || ''}
                onChange={(e) => setEditForm((f) => ({ ...f, clockIn: e.target.value }))}
                className="w-full px-4 py-3 rounded-lg bg-industrial-dark border border-industrial-border text-white font-mono"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-400 mb-1">Clock Out (optional)</label>
              <input
                type="datetime-local"
                value={editForm.clockOut || ''}
                onChange={(e) => setEditForm((f) => ({ ...f, clockOut: e.target.value }))}
                className="w-full px-4 py-3 rounded-lg bg-industrial-dark border border-industrial-border text-white font-mono"
              />
            </div>
            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={saveEditSession}
                className="flex-1 py-3 rounded-xl bg-industrial-border hover:bg-industrial-muted text-white font-medium"
              >
                Save
              </button>
              <button
                type="button"
                onClick={() => setEditingSession(null)}
                className="flex-1 py-3 rounded-xl bg-industrial-dark border border-industrial-border text-white font-medium"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
