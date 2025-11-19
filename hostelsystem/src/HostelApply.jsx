import React, { useEffect, useState } from "react";
import { studentFetch } from './utils/apiClient';

/**
 * HostelApply component
 * - Builds and submits an application matching the server `hostelApplication` API
 * - Fields: name, email, rollNumber (optional), course, year, contactNumber, address, preferences[]
 * - Preferences: ordered list where each preference contains { hostel, priority, roomType?, preferredRoomNumber? }
 * - If a token exists in localStorage it will be sent as Authorization: Bearer <token>
 *
 * Usage:
 * <HostelApply />
 */

export default function HostelApply({ onSubmitted, initialPreferences = null }) {
  const [loadingHostels, setLoadingHostels] = useState(false);
  const [hostels, setHostels] = useState([]);
  const [roomsByHostel, setRoomsByHostel] = useState({});

  const [form, setForm] = useState({
    name: "",
    email: "",
    rollNumber: "",
    course: "",
    year: "",
    contactNumber: "",
    address: "",
    gender: "",
    category: "",
    specialNeeds: false,
    isInternational: false,
    previousStudent: false,
    previousHostel: "",
    previousRoom: "",
    roommatePreference: "",
    documents: [],
    distanceToHome: "",
    cgpa: "",
    behaviourRating: "",
    priorityCategory: "",
    priorityPoints: "",
    manualBoost: "",
    applicationYear: new Date().getFullYear().toString(),
  });

  const [preferences, setPreferences] = useState([
    { hostel: "", priority: 1, roomType: "", preferredRoomNumber: "" },
  ]);

  const [loadingSubmit, setLoadingSubmit] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Fetch hostels list from backend if available
  useEffect(() => {
    let mounted = true;
    const fetchHostels = async () => {
      setLoadingHostels(true);
      try {
        const { res, data } = await studentFetch('/api/hostels');
        if (!res.ok) return;
        setHostels(data.hostels || data || []);
        for (const h of data.hostels || data || []) {
          // fetch rooms per hostel (non-blocking)
          studentFetch(`/api/hostels/${h._id}/rooms`).then(({ res: r2, data: d2 }) => {
            if (!r2.ok) return;
            setRoomsByHostel((prev) => ({ ...prev, [h._id]: d2.rooms || d2 }));
          }).catch(() => {});
        }
      } catch (err) {
        // ignore network errors
      } finally {
        setLoadingHostels(false);
      }
    };
    fetchHostels();
    return () => { mounted = false };
  }, []);

  // If parent provided initialPreferences (array of hostel ids), prefill preferences
  useEffect(() => {
    if (initialPreferences && Array.isArray(initialPreferences) && initialPreferences.length > 0) {
      setPreferences(initialPreferences.map((hid, idx) => ({ hostel: hid, priority: idx + 1, roomType: '', preferredRoomNumber: '' })));
    }
  }, [initialPreferences]);

  // Prefill form from localStorage or fetch profile when token exists
  useEffect(() => {
    const token = localStorage.getItem("token");
    const stored = localStorage.getItem("user");
    if (stored) {
      try {
        const user = JSON.parse(stored);
        setForm((prev) => ({ ...prev, name: user.name || prev.name, email: user.email || prev.email, rollNumber: user.rollNumber || prev.rollNumber, course: user.course || prev.course, year: user.year ? String(user.year) : prev.year }));
      } catch (e) {
        // ignore parse errors
      }
    }

    if (!token) return;
    (async () => {
      try {
        const { res, data } = await studentFetch('/api/students/me');
        if (!res.ok) return;
        const student = data.student || data;
        if (student) {
          setForm((prev) => ({ ...prev, name: student.name || prev.name, email: student.email || prev.email, rollNumber: student.rollNumber || prev.rollNumber, course: student.course || prev.course, year: student.year ? String(student.year) : prev.year }));
          try { localStorage.setItem('user', JSON.stringify(student)); } catch (e) {}
        }
      } catch (err) {
        // ignore
      }
    })();
  }, []);

  const updateForm = (e) => {
    const { name, value, type, checked } = e.target;
    setForm((prev) => ({ ...prev, [name]: type === "checkbox" ? checked : value }));
  };

  const updatePreference = (index, field, value) => {
    setPreferences((prev) => {
      const copy = [...prev];
      copy[index] = { ...copy[index], [field]: value };
      return copy;
    });
  };

  const addPreference = () => {
    setPreferences((prev) => [...prev, { hostel: "", priority: prev.length + 1, roomType: "", preferredRoomNumber: "" }]);
  };

  const removePreference = (index) => {
    setPreferences((prev) => prev.filter((_, i) => i !== index));
  };

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    // Basic client validation
    if (!form.name || !form.email || !form.course || !form.year || !form.contactNumber) {
      setError("Please fill required fields: name, email, course, year, contact number");
      return;
    }
    if (!preferences || preferences.length === 0 || preferences.some(p => !p.hostel)) {
      setError("Please provide at least one hostel preference and select a hostel for each.");
      return;
    }

    setLoadingSubmit(true);
    try {
      const { res, data } = await studentFetch('/api/students/hostelApplication', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: form.name,
          email: form.email,
          rollNumber: form.rollNumber || undefined,
          course: form.course,
          year: Number(form.year),
          contactNumber: form.contactNumber,
          address: form.address,
          applicationYear: form.applicationYear,
          preferences: preferences.map(p => ({ hostel: p.hostel, priority: p.priority || 1, roomType: p.roomType || undefined, preferredRoomNumber: p.preferredRoomNumber || undefined })),
          distanceToHome: form.distanceToHome ? Number(form.distanceToHome) : undefined,
          cgpa: form.cgpa ? parseFloat(form.cgpa) : undefined,
          behaviourRating: form.behaviourRating ? parseFloat(form.behaviourRating) : undefined,
          priorityPoints: form.priorityPoints ? Number(form.priorityPoints) : undefined,
        })
      });

      if (!res.ok) {
        setError(data.message || data.error || 'Submission failed');
        setLoadingSubmit(false);
        return;
      }

      setSuccess('Application submitted successfully');
      if (onSubmitted) onSubmitted(data);
      setPreferences([{ hostel: '', priority: 1, roomType: '', preferredRoomNumber: '' }]);
    } catch (err) {
      console.error(err);
      setError('Network error during submission');
    } finally {
      setLoadingSubmit(false);
    }
  };

  return (
    <div>
      <h2 style={{marginBottom:6}}>Hostel Application</h2>
      {error && <div className="hs-error">{error}</div>}
      {success && <div className="hs-success">{success}</div>}

      <form onSubmit={submit} style={{display:'flex',flexDirection:'column',gap:8,marginTop:6}}>
        <input name="name" placeholder="Full name" value={form.name} onChange={updateForm} className="hs-input" />
        <input name="email" placeholder="Email" value={form.email} onChange={updateForm} className="hs-input" />
        <input name="rollNumber" placeholder="Roll number (optional)" value={form.rollNumber} onChange={updateForm} className="hs-input" />
        <input name="course" placeholder="Course" value={form.course} onChange={updateForm} className="hs-input" />
        <input name="year" placeholder="Year (number)" value={form.year} onChange={updateForm} className="hs-input" />
        <input name="contactNumber" placeholder="Contact number" value={form.contactNumber} onChange={updateForm} className="hs-input" />
        <input name="address" placeholder="Address" value={form.address} onChange={updateForm} className="hs-input" />
        <input name="applicationYear" placeholder="Application year" value={form.applicationYear} onChange={updateForm} className="hs-input" />

        <div style={{ marginTop: 8 }}>
          <h4>Preferences</h4>
          {preferences.map((p, idx) => (
            <div key={idx} className="hs-row" style={{marginTop:6}}>
              {hostels && hostels.length > 0 ? (
                <select value={p.hostel} onChange={(e) => updatePreference(idx, 'hostel', e.target.value)} className="hs-input" style={{width:300}}>
                  <option value="">Select hostel</option>
                  {hostels.map(h => <option key={h._id} value={h._id}>{h.name}</option>)}
                </select>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column' }}>
                  <input placeholder="Hostel id (no hostels API)" value={p.hostel} onChange={(e) => updatePreference(idx, 'hostel', e.target.value)} className="hs-input-small" />
                  <div style={{ fontSize: 12, color: '#666' }}>Hostels list not available — paste hostel id here or run the backend hostel endpoints.</div>
                </div>
              )}

              <input placeholder="Room type (optional)" value={p.roomType} onChange={(e) => updatePreference(idx, 'roomType', e.target.value)} className="hs-input-small" />
              <input placeholder="Preferred room number (optional)" value={p.preferredRoomNumber} onChange={(e) => updatePreference(idx, 'preferredRoomNumber', e.target.value)} className="hs-input-small" />

              <button type="button" onClick={() => removePreference(idx)} className="hs-btn" style={{background:'#fff',color:'#333',border:'1px solid var(--hs-border)'}}>Remove</button>
            </div>
          ))}

          <div style={{ marginTop: 8 }}>
            <button type="button" onClick={addPreference} className="hs-btn secondary">Add preference</button>
          </div>
        </div>

        <div style={{ marginTop: 12 }}>
          <h4>Additional information</h4>
          <input name="distanceToHome" placeholder="Distance to home (km)" value={form.distanceToHome} onChange={updateForm} className="hs-input" />
          <input name="cgpa" placeholder="CGPA (e.g. 8.5)" value={form.cgpa} onChange={updateForm} className="hs-input" />
          <input name="behaviourRating" placeholder="Behaviour rating (0-10)" value={form.behaviourRating} onChange={updateForm} className="hs-input" />
          <input name="priorityPoints" placeholder="Priority points (number)" value={form.priorityPoints} onChange={updateForm} className="hs-input" />
        </div>

        <div style={{ marginTop: 12 }}>
          <button type="submit" disabled={loadingSubmit} className="hs-btn">{loadingSubmit ? 'Submitting...' : 'Submit Application'}</button>
        </div>
      </form>
    </div>
  );
}

// styles moved to global.css
