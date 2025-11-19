import React, { useEffect, useState } from 'react';
import { adminFetch } from '../utils/apiClient';

export default function RoomsPage(){
  const [hostels, setHostels] = useState([]);
  const [newRoom, setNewRoom] = useState({ hostelId:'', roomNumber:'', capacity:'', amenities:'' });
  const [error, setError] = useState('');

  const fetchHostels = async () => { const { res, data } = await adminFetch('/api/hostels'); if (res.ok) setHostels(data.hostels || []); };
  useEffect(()=>{ fetchHostels(); }, []);

  const createRoom = async (e) => {
    e && e.preventDefault(); setError('');
    const payload = { roomNumber: newRoom.roomNumber, hostel: newRoom.hostelId, capacity: Number(newRoom.capacity||1), amenities: newRoom.amenities ? newRoom.amenities.split(',').map(s=>s.trim()).filter(Boolean):[] };
  const { res, data } = await adminFetch('/api/rooms', { method: 'POST', headers: { 'Content-Type':'application/json' }, body: JSON.stringify(payload) });
    if (!res.ok) { setError(data.message || 'Create failed'); return; }
    setNewRoom({ hostelId:'', roomNumber:'', capacity:'', amenities:'' });
  };

  return (
    <div>
      <h3>Rooms</h3>
      {error && <div style={{color:'red'}}>{error}</div>}
      <form onSubmit={createRoom} style={{display:'flex', flexDirection:'column', gap:8}}>
        <select value={newRoom.hostelId} onChange={(e)=>setNewRoom({...newRoom, hostelId:e.target.value})}>
          <option value=''>Select hostel</option>
          {hostels.map(h => <option key={h._id} value={h._id}>{h.name}</option>)}
        </select>
        <input placeholder='Room number' value={newRoom.roomNumber} onChange={(e)=>setNewRoom({...newRoom, roomNumber:e.target.value})} />
        <input placeholder='Capacity' value={newRoom.capacity} onChange={(e)=>setNewRoom({...newRoom, capacity:e.target.value})} />
        <input placeholder='Amenities (comma)' value={newRoom.amenities} onChange={(e)=>setNewRoom({...newRoom, amenities:e.target.value})} />
        <button type='submit'>Create Room</button>
      </form>
    </div>
  );
}
