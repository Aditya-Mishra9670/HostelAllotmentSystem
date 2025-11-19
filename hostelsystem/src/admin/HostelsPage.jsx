import React, { useEffect, useState } from 'react';
import { adminFetch } from '../utils/apiClient';

export default function HostelsPage() {
  const [hostels, setHostels] = useState([]);
  const [newHostel, setNewHostel] = useState({ name:'', location:'', capacity:'', amenities:'' });
  const [error, setError] = useState('');

  const fetchHostels = async () => {
  const { res, data } = await adminFetch('/api/hostels');
    if (res.ok) setHostels(data.hostels || []);
  };

  useEffect(()=>{ fetchHostels(); }, []);

  const createHostel = async (e) => {
    e && e.preventDefault(); setError('');
    const payload = { ...newHostel, amenities: newHostel.amenities ? newHostel.amenities.split(',').map(s=>s.trim()).filter(Boolean):[] };
  const { res, data } = await adminFetch('/api/hostels', { method: 'POST', headers: { 'Content-Type':'application/json' }, body: JSON.stringify(payload) });
    if (!res.ok) { setError(data.message || 'Create failed'); return; }
    setNewHostel({ name:'', location:'', capacity:'', amenities:'' }); fetchHostels();
  };

  return (
    <div>
      <h3>Hostels</h3>
      {error && <div style={{color:'red'}}>{error}</div>}
      <form onSubmit={createHostel} style={{display:'flex', flexDirection:'column', gap:8}}>
        <input placeholder='Name' value={newHostel.name} onChange={(e)=>setNewHostel({...newHostel, name:e.target.value})} />
        <input placeholder='Location' value={newHostel.location} onChange={(e)=>setNewHostel({...newHostel, location:e.target.value})} />
        <input placeholder='Capacity' value={newHostel.capacity} onChange={(e)=>setNewHostel({...newHostel, capacity:e.target.value})} />
        <input placeholder='Amenities (comma separated)' value={newHostel.amenities} onChange={(e)=>setNewHostel({...newHostel, amenities:e.target.value})} />
        <button type='submit'>Create Hostel</button>
      </form>

      <div style={{marginTop:16}}>
        <h4>Existing Hostels</h4>
        <ul>
          {hostels.map(h => <li key={h._id}>{h.name} — {h.location} — capacity: {h.capacity}</li>)}
        </ul>
      </div>
    </div>
  );
}
