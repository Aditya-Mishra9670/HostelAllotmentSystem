import React, { useEffect, useState } from 'react';
import { adminFetch } from '../utils/apiClient';

export default function ApplicationsPage() {
  const [applications, setApplications] = useState([]);
  const [selected, setSelected] = useState(new Set());
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const fetchApplications = async () => {
    setLoading(true); setError('');
    const { res, data } = await adminFetch('/api/admin/applications?applicationYear=' + new Date().getFullYear());
    if (!res.ok) { setError(data.message || 'Failed to load'); setLoading(false); return; }
    setApplications(data.applications || []);
    setLoading(false);
  };

  useEffect(() => { fetchApplications(); }, []);

  const toggle = (id) => { const s = new Set(selected); if (s.has(id)) s.delete(id); else s.add(id); setSelected(s); };

  const approveOne = async (id) => {
    if (!window.confirm('Approve?')) return;
    const { res, data } = await adminFetch(`/api/admin/applications/${id}/approve`, { method: 'POST' });
    if (!res.ok) { setError(data.message || 'Approve failed'); return; }
    fetchApplications();
  };

  const bulkApprove = async () => {
    if (selected.size === 0) return alert('Select items');
    if (!window.confirm(`Approve ${selected.size}?`)) return;
    const { res, data } = await adminFetch('/api/admin/applications/bulk-approve', { method: 'POST', headers: { 'Content-Type':'application/json' }, body: JSON.stringify({ ids: Array.from(selected) }) });
    if (!res.ok) { setError(data.message || 'Bulk failed'); return; }
    setSelected(new Set()); fetchApplications();
  };

  const del = async (id) => {
    if (!window.confirm('Delete?')) return;
    const { res, data } = await adminFetch(`/api/admin/applications/${id}`, { method: 'DELETE' });
    if (!res.ok) { setError(data.message || 'Delete failed'); return; }
    fetchApplications();
  };

  return (
    <div>
      <h3>Applications</h3>
      {error && <div style={{color:'red'}}>{error}</div>}
      <div style={{marginBottom:8}}>
        <button onClick={bulkApprove}>Bulk Approve</button>
        <button onClick={fetchApplications} style={{marginLeft:8}}>Refresh</button>
      </div>
      {loading ? <div>Loading...</div> : (
        <table style={{width:'100%'}}>
          <thead><tr><th></th><th>Name</th><th>Roll</th><th>Year</th><th>Score</th><th>Allocated</th><th>Actions</th></tr></thead>
          <tbody>
            {applications.map(a=> (
              <tr key={a._id}><td><input type='checkbox' checked={selected.has(a._id)} onChange={()=>toggle(a._id)} /></td><td>{a.name}</td><td>{a.rollNumber}</td><td>{a.year}</td><td>{a.computedScore}</td><td>{a.allocatedHostel ? 'Yes' : 'No'}</td><td><button onClick={()=>approveOne(a._id)}>Approve</button><button onClick={()=>del(a._id)} style={{marginLeft:6}}>Delete</button></td></tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
