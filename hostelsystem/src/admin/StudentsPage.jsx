import React, { useState } from 'react';
import { adminFetch } from '../utils/apiClient';

export default function StudentsPage(){
  const [roll, setRoll] = useState('');
  const [student, setStudent] = useState(null);
  const [update, setUpdate] = useState({ behaviourRating:'', cgpa:'' });
  const [error, setError] = useState('');

  const fetchStudent = async () => {
    if(!roll) return setError('Enter roll'); setError('');
  const { res, data } = await adminFetch(`/api/admin/student/${encodeURIComponent(roll)}`);
    if (!res.ok) { setError(data.message || 'Not found'); return; }
    setStudent(data.student || data); setUpdate({ behaviourRating: data.student?.behaviourRating || '', cgpa: data.student?.cgpa || '' });
  };

  const updateStudent = async () => {
    if(!student) return; setError('');
  const { res, data } = await adminFetch(`/api/admin/student/${student._id}`, { method:'PUT', headers:{'Content-Type':'application/json'}, body: JSON.stringify(update) });
    if (!res.ok) { setError(data.message || 'Update failed'); return; }
    fetchStudent();
  };

  return (
    <div>
      <h3>Students</h3>
      {error && <div style={{color:'red'}}>{error}</div>}
      <div style={{display:'flex', gap:8}}>
        <input placeholder='Roll number' value={roll} onChange={(e)=>setRoll(e.target.value)} />
        <button onClick={fetchStudent}>Fetch</button>
      </div>
      {student && (
        <div style={{marginTop:12}}>
          <div><strong>{student.name}</strong> ({student.rollNumber})</div>
          <div style={{display:'flex', gap:8, marginTop:8}}>
            <input placeholder='Behaviour Rating' value={update.behaviourRating} onChange={(e)=>setUpdate({...update, behaviourRating:e.target.value})} />
            <input placeholder='CGPA' value={update.cgpa} onChange={(e)=>setUpdate({...update, cgpa:e.target.value})} />
            <button onClick={updateStudent}>Update</button>
          </div>
        </div>
      )}
    </div>
  );
}
