import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { toast } from 'react-toastify';

const API = '/api';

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

export default function Employees() {
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ employee_id: '', name: '' });

  const fetchEmployees = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API}/employees`);
      if (res.ok) {
        const data = await res.json();
        setEmployees(data);
      }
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
    const onKeyDown = (e) => {
      if (e.key === 'Escape' && showForm) setShowForm(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showForm]);

  const openAdd = () => {
    setEditing(null);
    setForm({ employee_id: '', name: '' });
    setShowForm(true);
  };

  const openEdit = (emp) => {
    setEditing(emp);
    setForm({ employee_id: emp.employee_id, name: emp.name });
    setShowForm(true);
  };

  const save = async () => {
    const eid = form.employee_id?.trim();
    const name = form.name?.trim();
    if (!eid || !name) {
      toast.error('Enter Employee ID and Name');
      return;
    }
    try {
      if (editing) {
        const res = await fetch(`${API}/employees/${editing.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ employee_id: eid, name }),
        });
        if (!res.ok) {
          const err = await res.json().catch(() => ({}));
          throw new Error(err.error || 'Update failed');
        }
        toast.success('Employee updated.');
      } else {
        const res = await fetch(`${API}/employees`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ employee_id: eid, name }),
        });
        if (!res.ok) {
          const err = await res.json().catch(() => ({}));
          throw new Error(err.error || 'Add failed');
        }
        toast.success('Employee added.');
      }
      setShowForm(false);
      fetchEmployees();
    } catch (e) {
      toast.error(e.message);
    }
  };

  const deleteEmployee = async (emp) => {
    if (!window.confirm(`Delete ${emp.name} (${emp.employee_id})?`)) return;
    try {
      const res = await fetch(`${API}/employees/${emp.id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Delete failed');
      toast.success('Employee deleted.');
      fetchEmployees();
    } catch (e) {
      toast.error(e.message);
    }
  };

  return (
    <div className="w-full max-w-4xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3">
        <h2 className="text-xl sm:text-2xl font-bold text-white">Employees</h2>
        <button
          type="button"
          onClick={openAdd}
          className="flex items-center justify-center gap-2 px-4 py-3 sm:py-2.5 rounded-xl bg-safety-orange hover:bg-orange-600 text-white font-bold transition min-h-[44px] w-full sm:w-auto"
          title="Add employee"
        >
          <IconPlus className="w-6 h-6 flex-shrink-0" />
          Add Employee
        </button>
      </div>

      <div className="bg-industrial-panel border border-industrial-border rounded-xl p-4 sm:p-6 overflow-hidden">
        {loading ? (
          <p className="text-gray-400">Loading…</p>
        ) : employees.length === 0 ? (
          <p className="text-gray-500">No employees. Click &quot;Add Employee&quot; to add.</p>
        ) : (
          <div className="overflow-x-auto -mx-4 sm:mx-0 px-4 sm:px-0">
            <table className="w-full text-left min-w-[280px] text-sm sm:text-base">
              <thead>
                <tr className="border-b border-industrial-border text-gray-400 text-sm">
                  <th className="py-2 pr-2 sm:pr-4">Employee ID</th>
                  <th className="py-2 pr-2 sm:pr-4">Name</th>
                  <th className="py-2 w-24 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {employees.map((emp) => (
                  <tr key={emp.id} className="border-b border-industrial-border last:border-0">
                    <td className="py-2 pr-2 sm:pr-4 font-mono text-white">{emp.employee_id}</td>
                    <td className="py-2 pr-2 sm:pr-4 text-gray-300">{emp.name}</td>
                    <td className="py-2 text-right">
                      <div className="flex justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => openEdit(emp)}
                          className="min-w-[44px] min-h-[44px] sm:min-w-0 sm:min-h-0 p-2.5 sm:p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-industrial-border inline-flex items-center justify-center"
                          title="Edit"
                        >
                          <IconEdit className="w-5 h-5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteEmployee(emp)}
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

      {showForm && createPortal(
        <div
          className="fixed inset-0 z-[100] bg-black/80 flex items-end sm:items-center justify-center p-0 sm:p-4 overflow-y-auto"
          style={{ top: 0, left: 0, right: 0, bottom: 0 }}
          onClick={() => setShowForm(false)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="bg-industrial-panel border border-industrial-border rounded-t-xl sm:rounded-xl p-6 w-full max-w-md space-y-4 max-h-[90vh] overflow-y-auto my-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-lg font-semibold text-white">{editing ? 'Edit Employee' : 'Add Employee'}</h3>
            <div>
              <label className="block text-sm font-medium text-gray-400 mb-1">Employee ID</label>
              <input
                type="text"
                value={form.employee_id}
                onChange={(e) => setForm((f) => ({ ...f, employee_id: e.target.value }))}
                className="w-full px-4 py-3 rounded-lg bg-industrial-dark border border-industrial-border text-white"
                placeholder="e.g. E001"
                readOnly={!!editing}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-400 mb-1">Name</label>
              <input
                type="text"
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                className="w-full px-4 py-3 rounded-lg bg-industrial-dark border border-industrial-border text-white"
                placeholder="Full name"
              />
            </div>
            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={save}
                className="flex-1 py-3 rounded-xl bg-industrial-border hover:bg-industrial-muted text-white font-medium"
              >
                {editing ? 'Save' : 'Add'}
              </button>
              <button
                type="button"
                onClick={() => setShowForm(false)}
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
