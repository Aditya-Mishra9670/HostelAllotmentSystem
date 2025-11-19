import React, { useEffect, useState, Suspense } from 'react';
import { adminFetch } from '../utils/apiClient';

const ApplicationsPage = React.lazy(() => 
  import('./ApplicationsPage.jsx').catch(err => {
    console.error('Failed to load ApplicationsPage:', err);
    throw err;
  })
);
const HostelsPage = React.lazy(() => 
  import('./HostelsPage.jsx').catch(err => {
    console.error('Failed to load HostelsPage:', err);
    throw err;
  })
);
const RoomsPage = React.lazy(() => 
  import('./RoomsPage.jsx').catch(err => {
    console.error('Failed to load RoomsPage:', err);
    throw err;
  })
);
const StudentsPage = React.lazy(() => 
  import('./StudentsPage.jsx').catch(err => {
    console.error('Failed to load StudentsPage:', err);
    throw err;
  })
);

/**
 * AdminAuth component
 * - Admin login
 * - Dashboard with tabs:
 *   - Applications: list, approve one, bulk approve, delete
 *   - Hostels: create hostel
 *   - Rooms: create room (requires selecting hostel)
 *   - Students: fetch by rollNumber and update rating/fields
 *
 * This is a simple, self-contained admin UI. It stores admin token in localStorage as `adminToken` and admin info as `adminUser`.
 */

export default function AdminAuth() {
  const [mode, setMode] = useState('login'); // 'login' or 'dashboard'
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [loginData, setLoginData] = useState({ email: '', password: '' });
  const [adminUser, setAdminUser] = useState(null);

  // Dashboard state
  const [tab, setTab] = useState('applications');

  // Applications
  const [applications, setApplications] = useState([]);
  const [selectedIds, setSelectedIds] = useState(new Set());

  // Hostels & Rooms
  const [hostels, setHostels] = useState([]);
  const [newHostel, setNewHostel] = useState({ name: '', location: '', capacity: '', amenities: '' });
  const [newRoom, setNewRoom] = useState({ hostelId: '', roomNumber: '', capacity: '', amenities: '' });

  // Student lookup
  const [studentRoll, setStudentRoll] = useState('');
  const [foundStudent, setFoundStudent] = useState(null);
  const [studentUpdate, setStudentUpdate] = useState({ behaviourRating: '', cgpa: '' });

  useEffect(() => {
    const token = localStorage.getItem('adminToken');
    const stored = localStorage.getItem('adminUser');
    if (token && stored) {
      try { setAdminUser(JSON.parse(stored)); setMode('dashboard'); } catch (e) {}
    }
  }, []);

  const setAuth = (token, user) => {
    try { localStorage.setItem('adminToken', token); localStorage.setItem('adminUser', JSON.stringify(user)); } catch (e) {}
    setAdminUser(user);
    setMode('dashboard');
  };

  const handleLogin = async (e) => {
    e && e.preventDefault();
    setError(''); setSuccess(''); setLoading(true);
    try {
      const { res, data } = await adminFetch('/api/admin/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(loginData) });
      if (!res.ok) { setError(data.message || data.error || 'Login failed'); setLoading(false); return; }
      setAuth(data.token, data.admin);
      setSuccess('Logged in');
    } catch (err) { console.error(err); setError('Network error'); }
    finally { setLoading(false); }
  };

  const logout = () => {
    localStorage.removeItem('adminToken'); localStorage.removeItem('adminUser'); setAdminUser(null); setMode('login');
  };

  // Fetch applications
  const fetchApplications = async () => {
    setError(''); setSuccess('');
    try {
  const { res, data } = await adminFetch('/api/admin/applications?applicationYear=' + new Date().getFullYear());
      if (!res.ok) { setError(data.message || data.error || 'Failed to load applications'); return; }
      setApplications(data.applications || []);
    } catch (err) { console.error(err); setError('Network error fetching applications'); }
  };

  // Approve single
  const approveOne = async (id) => {
    if (!window.confirm('Approve this application?')) return;
    try {
  const { res, data } = await adminFetch(`/api/admin/applications/${id}/approve`, { method: 'POST' });
      if (!res.ok) { setError(data.message || data.error || 'Approve failed'); return; }
      setSuccess('Application approved'); fetchApplications();
    } catch (err) { console.error(err); setError('Network error'); }
  };

  // Bulk approve
  const bulkApprove = async () => {
    if (selectedIds.size === 0) { setError('No applications selected'); return; }
    if (!window.confirm(`Approve ${selectedIds.size} applications?`)) return;
    try {
  const { res, data } = await adminFetch('/api/admin/applications/bulk-approve', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ids: Array.from(selectedIds) }) });
      if (!res.ok) { setError(data.message || data.error || 'Bulk approve failed'); return; }
      setSuccess(`Bulk approved ${data.modifiedCount || selectedIds.size}`); setSelectedIds(new Set()); fetchApplications();
    } catch (err) { console.error(err); setError('Network error'); }
  };

  const deleteApplication = async (id) => {
    if (!window.confirm('Delete this application?')) return;
    try {
  const { res, data } = await adminFetch(`/api/admin/applications/${id}`, { method: 'DELETE' });
      if (!res.ok) { setError(data.message || data.error || 'Delete failed'); return; }
      setSuccess('Application deleted'); fetchApplications();
    } catch (err) { console.error(err); setError('Network error'); }
  };

  // Create hostel
  const createHostel = async (e) => {
    e && e.preventDefault(); setError(''); setSuccess('');
    try {
      const payload = { ...newHostel, amenities: newHostel.amenities ? newHostel.amenities.split(',').map(s=>s.trim()).filter(Boolean) : [] };
  const { res, data } = await adminFetch('/api/hostels', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
      if (!res.ok) { setError(data.message || data.error || 'Create hostel failed'); return; }
      setSuccess('Hostel created'); setNewHostel({ name: '', location: '', capacity: '', amenities: '' }); fetchHostels();
    } catch (err) { console.error(err); setError('Network error'); }
  };

  const fetchHostels = async () => {
    try {
  const { res, data } = await adminFetch('/api/hostels');
      if (res.ok) setHostels(data.hostels || []);
    } catch (err) { /* ignore */ }
  };

  // Create room
  const createRoom = async (e) => {
    e && e.preventDefault(); setError(''); setSuccess('');
    try {
      const payload = { roomNumber: newRoom.roomNumber, hostel: newRoom.hostelId, capacity: Number(newRoom.capacity || 1), amenities: newRoom.amenities ? newRoom.amenities.split(',').map(s=>s.trim()).filter(Boolean) : [] };
  const { res, data } = await adminFetch('/api/rooms', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
      if (!res.ok) { setError(data.message || data.error || 'Create room failed'); return; }
      setSuccess('Room created'); setNewRoom({ hostelId: '', roomNumber: '', capacity: '', amenities: '' });
    } catch (err) { console.error(err); setError('Network error'); }
  };

  // Student lookup and update
  const fetchStudentByRoll = async () => {
    if (!studentRoll) { setError('Enter roll number'); return; }
    try {
  const { res, data } = await adminFetch(`/api/admin/student/${encodeURIComponent(studentRoll)}`);
      if (!res.ok) { setError(data.message || data.error || 'Student not found'); return; }
      setFoundStudent(data.student || data);
      setStudentUpdate({ behaviourRating: data.student?.behaviourRating || '', cgpa: data.student?.cgpa || '' });
    } catch (err) { console.error(err); setError('Network error'); }
  };

  const updateStudent = async () => {
    if (!foundStudent) return; setError(''); setSuccess('');
    try {
  const { res, data } = await adminFetch(`/api/admin/student/${foundStudent._id}`, { method: 'PUT', headers: { 'Content-Type':'application/json' }, body: JSON.stringify(studentUpdate) });
      if (!res.ok) { setError(data.message || data.error || 'Update failed'); return; }
      setSuccess('Student updated'); fetchStudentByRoll();
    } catch (err) { console.error(err); setError('Network error'); }
  };

  useEffect(() => { if (mode === 'dashboard') { fetchHostels(); fetchApplications(); } }, [mode]);

  return (
    <div>
      {mode === 'login' ? (
        <div>
          <h2>Admin Login</h2>
          {error && <div className="hs-error">{error}</div>}
          <form onSubmit={handleLogin} style={{display:'flex',flexDirection:'column',gap:8,marginTop:8}}>
            <input placeholder="Email" value={loginData.email} onChange={(e)=>setLoginData({...loginData, email: e.target.value})} className="hs-input" />
            <input type="password" placeholder="Password" value={loginData.password} onChange={(e)=>setLoginData({...loginData, password: e.target.value})} className="hs-input" />
            <button type="submit" className="hs-btn">{loading ? 'Logging in...' : 'Login'}</button>
          </form>
        </div>
      ) : (
        <div>
          <div style={{display:'flex',justifyContent:'space-between',alignItems:'center'}}>
            <h2>Admin Dashboard</h2>
            <div>
              <span style={{marginRight:12}}>Hello, {adminUser?.name}</span>
              <button onClick={logout} className="hs-btn" style={{padding:'6px 8px',background:'#fff',color:'#333',border:'1px solid var(--hs-border)'}}>Logout</button>
            </div>
          </div>

          <div style={{display:'flex',gap:8,marginTop:12,marginBottom:12}}>
            <button onClick={()=>setTab('applications')} className={tab==='applications'?'hs-btn':'hs-btn secondary'}>Applications</button>
            <button onClick={()=>setTab('hostels')} className={tab==='hostels'?'hs-btn':'hs-btn secondary'}>Hostels</button>
            <button onClick={()=>setTab('rooms')} className={tab==='rooms'?'hs-btn':'hs-btn secondary'}>Rooms</button>
            <button onClick={()=>setTab('students')} className={tab==='students'?'hs-btn':'hs-btn secondary'}>Students</button>
          </div>

          {tab === 'applications' && (
            <Suspense fallback={<div>Loading applications...</div>}><ApplicationsPage /></Suspense>
          )}

          {tab === 'hostels' && (
            <Suspense fallback={<div>Loading hostels...</div>}><HostelsPage /></Suspense>
          )}

          {tab === 'rooms' && (
            <Suspense fallback={<div>Loading rooms...</div>}><RoomsPage /></Suspense>
          )}

          {tab === 'students' && (
            <Suspense fallback={<div>Loading students...</div>}><StudentsPage /></Suspense>
          )}

        </div>
      )}
    </div>
  );
}
