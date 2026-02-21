import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { toast } from 'react-toastify';
import QrScanner from '../components/QrScanner';

const API = '/api';

function todayStr() {
  return new Date().toISOString().slice(0, 10);
}

export default function Inspection() {
  const [employees, setEmployees] = useState([]);
  const [projects, setProjects] = useState([]);
  const [selectedEmployee, setSelectedEmployee] = useState(null);
  const [selectedProject, setSelectedProject] = useState(null);
  const [recordDate, setRecordDate] = useState(todayStr());
  const [lpNumber, setLpNumber] = useState('');
  const [partNumber, setPartNumber] = useState('');
  const [goodParts, setGoodParts] = useState('');
  const [badParts, setBadParts] = useState('0');
  const [reuseDate, setReuseDate] = useState(false);
  const [reusePartNumber, setReusePartNumber] = useState(false);
  const [reuseEmployee, setReuseEmployee] = useState(false);
  const [reuseProject, setReuseProject] = useState(false);
  const [showScanner, setShowScanner] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [stickyDate, setStickyDate] = useState('');
  const [stickyPartNumber, setStickyPartNumber] = useState('');
  const [stickyEmployee, setStickyEmployee] = useState(null);
  const [stickyProject, setStickyProject] = useState(null);
  const [records, setRecords] = useState([]);
  const [editingRecord, setEditingRecord] = useState(null);
  const [deleteConfirm, setDeleteConfirm] = useState(null);

  useEffect(() => {
    fetch(`${API}/employees`)
      .then((res) => res.ok ? res.json() : [])
      .then(setEmployees)
      .catch(() => {});
  }, []);
  useEffect(() => {
    fetch(`${API}/projects`)
      .then((res) => res.ok ? res.json() : [])
      .then(setProjects)
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (showForm && editingRecord) {
      setRecordDate(editingRecord.record_date);
      setLpNumber(editingRecord.lp_number || '');
      setPartNumber(editingRecord.part_number || '');
      setGoodParts(String(editingRecord.good_parts ?? ''));
      setBadParts(String(editingRecord.bad_parts ?? 0));
      setSelectedEmployee(employees.find((e) => e.name === editingRecord.inspector_name) || null);
      setSelectedProject(projects.find((p) => String(p.project_id) === String(editingRecord.project_id)) || null);
    } else if (showForm) {
      setSelectedEmployee(stickyEmployee || null);
      setSelectedProject(stickyProject || null);
    }
  }, [showForm, editingRecord, employees, projects]);

  const totalParts = (Number(goodParts) || 0) + (Number(badParts) || 0);

  const loadRecords = async () => {
    try {
      const res = await fetch(`${API}/inspection/records`);
      if (res.ok) {
        const data = await res.json();
        setRecords(data);
      }
    } catch (_) {}
  };

  useEffect(() => {
    loadRecords();
  }, []);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key !== 'Escape') return;
      if (showForm) {
        setShowForm(false);
        setEditingRecord(null);
      }
      if (deleteConfirm) setDeleteConfirm(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showForm, deleteConfirm]);

  const handleScan = (value) => {
    setLpNumber(String(value));
    setShowScanner(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedEmployee) {
      toast.error('Select an inspector (employee)');
      return;
    }
    const good = Number(goodParts);
    if (goodParts === '' || isNaN(good) || good < 0) {
      toast.error('Good Parts is required and must be a number ≥ 0');
      return;
    }
    const bad = Number(badParts) || 0;
    if (bad < 0) {
      toast.error('Bad Parts must be ≥ 0');
      return;
    }
    const payload = {
      inspector_name: selectedEmployee ? selectedEmployee.name : '',
      record_date: recordDate,
      project_id: selectedProject ? selectedProject.project_id : null,
      lp_number: lpNumber.trim(),
      part_number: partNumber.trim(),
      good_parts: good,
      bad_parts: bad,
    };
    try {
      const url = editingRecord ? `${API}/inspection/records/${editingRecord.id}` : `${API}/inspection/records`;
      const res = await fetch(url, {
        method: editingRecord ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(data.error || 'Save failed');
        return;
      }
      toast.success(editingRecord ? 'Record updated.' : 'Record saved.');
      setShowForm(false);
      setEditingRecord(null);
      if (!editingRecord) {
        if (reuseDate) setStickyDate(recordDate);
        if (reusePartNumber) setStickyPartNumber(partNumber.trim());
        if (reuseEmployee) setStickyEmployee(selectedEmployee);
        if (reuseProject) setStickyProject(selectedProject);
        setGoodParts('');
        setBadParts('0');
        setLpNumber('');
        setRecordDate(reuseDate ? recordDate : (stickyDate || todayStr()));
        setPartNumber(reusePartNumber ? partNumber.trim() : stickyPartNumber);
      }
      loadRecords();
    } catch (e) {
      toast.error(e.message || 'Network error');
    }
  };

  useEffect(() => {
    if (stickyDate) setRecordDate(stickyDate);
  }, [stickyDate]);
  useEffect(() => {
    if (stickyPartNumber) setPartNumber(stickyPartNumber);
  }, [stickyPartNumber]);

  const lpCount = lpNumber.length;
  const lpPreview = (s) => (s && s.length > 12 ? `${s.slice(0, 12)}…` : s || '—');

  const openEdit = (r) => {
    setEditingRecord(r);
    setShowForm(true);
  };

  const handleDelete = async (r) => {
    try {
      const res = await fetch(`${API}/inspection/records/${r.id}`, { method: 'DELETE' });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        toast.error(data.error || 'Delete failed');
        return;
      }
      setDeleteConfirm(null);
      toast.success('Record deleted.');
      loadRecords();
    } catch (e) {
      toast.error(e.message || 'Network error');
    }
  };

  const escapeCsv = (v) => {
    const s = String(v ?? '');
    if (/[",\r\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
    return s;
  };

  const downloadRecordsCsv = () => {
    const headers = ['Date', 'Inspector', 'Project', 'Part Number', 'LP Number', 'Good', 'Bad', 'Total', 'Created At'];
    const rows = records.map((r) => [
      r.record_date,
      r.inspector_name ?? '',
      r.project_id ?? '',
      r.part_number ?? '',
      r.lp_number ?? '',
      r.good_parts,
      r.bad_parts,
      r.total_parts,
      r.created_at ?? '',
    ]);
    const csv = '\uFEFF' + [headers.map(escapeCsv).join(','), ...rows.map((r) => r.map(escapeCsv).join(','))].join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'inspection-records.csv';
    a.click();
    URL.revokeObjectURL(a.href);
    toast.success('CSV downloaded.');
  };

  return (
    <div className="w-full max-w-4xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3">
        <h2 className="text-xl sm:text-2xl font-bold text-white">Inspection Records</h2>
        <button
          type="button"
          onClick={() => { setEditingRecord(null); setShowForm(true); }}
          className="flex items-center justify-center gap-2 px-4 py-3 sm:py-2.5 rounded-xl bg-safety-orange hover:bg-orange-600 text-white font-bold transition min-h-[44px] w-full sm:w-auto"
          title="Add record"
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <line x1="12" y1="5" x2="12" y2="19" />
            <line x1="5" y1="12" x2="19" y2="12" />
          </svg>
          Add Record
        </button>
      </div>

      {showForm && createPortal(
        <div
          className="fixed inset-0 z-[100] bg-black/80 flex items-end sm:items-center justify-center p-0 sm:p-4 overflow-y-auto"
          style={{ top: 0, left: 0, right: 0, bottom: 0 }}
          onClick={() => { setShowForm(false); setEditingRecord(null); }}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="bg-industrial-panel border border-industrial-border rounded-t-xl sm:rounded-xl p-5 w-full max-w-2xl max-h-[90vh] overflow-y-auto my-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-lg font-semibold text-white mb-3">{editingRecord ? 'Edit Inspection Record' : 'Add Inspection Record'}</h3>
            <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-3">
              <div>
                <label className="block text-xs font-medium text-gray-400 mb-0.5">Inspector (Employee)</label>
                <select
                  value={selectedEmployee ? selectedEmployee.id : ''}
                  onChange={(e) => {
                    const id = e.target.value;
                    setSelectedEmployee(employees.find((emp) => String(emp.id) === id) || null);
                  }}
                  className="w-full px-3 py-2 rounded-lg bg-industrial-dark border border-industrial-border text-white text-sm"
                  required
                >
                  <option value="">Select…</option>
                  {employees.map((emp) => (
                    <option key={emp.id} value={emp.id}>
                      {emp.employee_id} – {emp.name}
                    </option>
                  ))}
                </select>
                <label className="flex items-center gap-1.5 mt-1 text-gray-500 text-xs">
                  <input type="checkbox" checked={reuseEmployee} onChange={(e) => setReuseEmployee(e.target.checked)} className="rounded border-industrial-border" />
                  Reuse for next log
                </label>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-400 mb-0.5">Project</label>
                <select
                  value={selectedProject ? selectedProject.id : ''}
                  onChange={(e) => {
                    const id = e.target.value;
                    setSelectedProject(projects.find((p) => String(p.id) === id) || null);
                  }}
                  className="w-full px-3 py-2 rounded-lg bg-industrial-dark border border-industrial-border text-white text-sm"
                >
                  <option value="">Select…</option>
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.project_id} – {p.name}
                    </option>
                  ))}
                </select>
                <label className="flex items-center gap-1.5 mt-1 text-gray-500 text-xs">
                  <input type="checkbox" checked={reuseProject} onChange={(e) => setReuseProject(e.target.checked)} className="rounded border-industrial-border" />
                  Reuse for next log
                </label>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-400 mb-0.5">Date</label>
                <input
                  type="date"
                  value={recordDate}
                  onChange={(e) => setRecordDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-industrial-dark border border-industrial-border text-white text-sm"
                />
                <label className="flex items-center gap-1.5 mt-1 text-gray-500 text-xs">
                  <input type="checkbox" checked={reuseDate} onChange={(e) => setReuseDate(e.target.checked)} className="rounded border-industrial-border" />
                  Reuse for next log
                </label>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-400 mb-0.5">Part Number</label>
                <input
                  type="text"
                  value={partNumber}
                  onChange={(e) => setPartNumber(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-industrial-dark border border-industrial-border text-white text-sm"
                  placeholder="Part number"
                />
                <label className="flex items-center gap-1.5 mt-1 text-gray-500 text-xs">
                  <input type="checkbox" checked={reusePartNumber} onChange={(e) => setReusePartNumber(e.target.checked)} className="rounded border-industrial-border" />
                  Reuse for next log
                </label>
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-gray-400 mb-0.5">LP Number</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={lpNumber}
                    onChange={(e) => setLpNumber(e.target.value)}
                    className="flex-1 px-3 py-2 rounded-lg bg-industrial-dark border border-industrial-border text-white text-sm font-mono tracking-wider"
                    placeholder="Scan or type LP ID"
                  />
                  <button type="button" onClick={() => setShowScanner(true)} className="px-4 py-2 rounded-lg bg-safety-orange hover:bg-orange-600 text-white font-bold text-sm whitespace-nowrap transition">
                    Scan
                  </button>
                </div>
                <p className="mt-0.5 text-xs font-mono text-gray-500">Length: {lpCount}</p>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-400 mb-0.5">Good Parts</label>
                <input
                  type="number"
                  min={0}
                  value={goodParts}
                  onChange={(e) => setGoodParts(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-industrial-dark border border-industrial-border text-white text-sm"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-400 mb-0.5">Bad Parts</label>
                <input
                  type="number"
                  min={0}
                  value={badParts}
                  onChange={(e) => setBadParts(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-industrial-dark border border-industrial-border text-white text-sm"
                />
              </div>
              <div className="sm:col-span-2 flex flex-col sm:flex-row items-stretch sm:items-center gap-4">
                <span className="text-xs text-gray-400">Total: <span className="font-mono text-white">{totalParts}</span></span>
                <div className="flex gap-2 ml-auto">
                  <button type="button" onClick={() => { setShowForm(false); setEditingRecord(null); }} className="px-4 py-2 rounded-lg bg-industrial-dark border border-industrial-border text-white text-sm font-medium">
                    Cancel
                  </button>
                  <button type="submit" className="px-4 py-2 rounded-lg bg-industrial-border hover:bg-industrial-muted text-white text-sm font-bold">
                    Save
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}

      <div className="bg-industrial-panel border border-industrial-border rounded-xl p-4 sm:p-6 overflow-x-auto -mx-4 sm:mx-0 px-4 sm:px-0">
        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-2 mb-3">
          <h3 className="text-lg font-semibold text-white">Recent Records</h3>
          {records.length > 0 && (
            <button
              type="button"
              onClick={downloadRecordsCsv}
              className="px-3 py-1.5 rounded-lg border border-industrial-border text-gray-300 hover:text-white hover:bg-industrial-border text-sm font-medium w-fit"
            >
              Download CSV
            </button>
          )}
        </div>
        {records.length === 0 ? (
          <p className="text-gray-500">No records yet.</p>
        ) : (
          <table className="w-full text-sm border-collapse min-w-[640px]">
            <thead>
              <tr className="text-left text-gray-400 border-b border-industrial-border">
                <th className="py-2 pr-2 sm:pr-4 font-medium">Date</th>
                <th className="py-2 pr-2 sm:pr-4 font-medium">Inspector</th>
                <th className="py-2 pr-2 sm:pr-4 font-medium">Project</th>
                <th className="py-2 pr-2 sm:pr-4 font-medium">Part #</th>
                <th className="py-2 pr-2 sm:pr-4 font-medium">LP</th>
                <th className="py-2 pr-2 sm:pr-4 font-medium text-right">Good</th>
                <th className="py-2 pr-2 sm:pr-4 font-medium text-right">Bad</th>
                <th className="py-2 pr-2 sm:pr-4 font-medium text-right">Total</th>
                <th className="py-2 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {records.slice(0, 50).map((r) => (
                <tr key={r.id} className="border-b border-industrial-border last:border-0 text-gray-300">
                  <td className="py-2 pr-2 sm:pr-4 whitespace-nowrap">{r.record_date}</td>
                  <td className="py-2 pr-2 sm:pr-4">{r.inspector_name || '—'}</td>
                  <td className="py-2 pr-2 sm:pr-4">{r.project_id || '—'}</td>
                  <td className="py-2 pr-2 sm:pr-4 font-mono">{r.part_number || '—'}</td>
                  <td className="py-2 pr-2 sm:pr-4 font-mono" title={r.lp_number}>{lpPreview(r.lp_number)}</td>
                  <td className="py-2 pr-2 sm:pr-4 text-right">{r.good_parts}</td>
                  <td className="py-2 pr-2 sm:pr-4 text-right">{r.bad_parts}</td>
                  <td className="py-2 pr-2 sm:pr-4 text-right font-medium text-white">{r.total_parts}</td>
                  <td className="py-2 text-right">
                    <div className="flex justify-end gap-1">
                      <button
                        type="button"
                        onClick={() => openEdit(r)}
                        className="min-w-[44px] min-h-[44px] sm:min-w-0 sm:min-h-0 p-2.5 sm:p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-industrial-border inline-flex items-center justify-center"
                        title="Edit"
                      >
                        <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" /><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" /></svg>
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteConfirm(r)}
                        className="min-w-[44px] min-h-[44px] sm:min-w-0 sm:min-h-0 p-2.5 sm:p-1.5 rounded-lg text-gray-400 hover:text-red-400 hover:bg-industrial-border inline-flex items-center justify-center"
                        title="Delete"
                      >
                        <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6" /><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" /><line x1="10" y1="11" x2="10" y2="17" /><line x1="14" y1="11" x2="14" y2="17" /></svg>
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {deleteConfirm && createPortal(
        <div
          className="fixed inset-0 z-[100] bg-black/80 flex items-end sm:items-center justify-center p-4"
          style={{ top: 0, left: 0, right: 0, bottom: 0 }}
          onClick={() => setDeleteConfirm(null)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="bg-industrial-panel border border-industrial-border rounded-t-xl sm:rounded-xl p-5 w-full max-w-sm"
            onClick={(e) => e.stopPropagation()}
          >
            <p className="text-white mb-4">Delete this inspection record? This cannot be undone.</p>
            <div className="flex gap-2 justify-end">
              <button type="button" onClick={() => setDeleteConfirm(null)} className="px-4 py-2 rounded-lg bg-industrial-dark border border-industrial-border text-white text-sm font-medium">Cancel</button>
              <button type="button" onClick={() => handleDelete(deleteConfirm)} className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-sm font-bold">Delete</button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {showScanner && createPortal(
        <QrScanner onScan={handleScan} onClose={() => setShowScanner(false)} />,
        document.body
      )}
    </div>
  );
}
