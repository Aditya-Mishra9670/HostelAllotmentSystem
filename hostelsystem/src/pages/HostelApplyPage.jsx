import React, { useEffect, useState } from 'react';
import HostelApply from '../HostelApply.jsx';
import { studentFetch } from '../utils/apiClient';

export default function HostelApplyPage(){
  const [initialPrefs, setInitialPrefs] = useState(null);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const { res, data } = await studentFetch('/api/hostels');
        if (!res.ok) return;
        // Look for seeded test hostels and if present use them as initial preferences
        const hostels = data.hostels || [];
        const testHostels = hostels.filter(h => /TEST/i.test(h.name));
        if (mounted && testHostels.length > 0) {
          setInitialPrefs(testHostels.slice(0, 2).map(h => h._id));
        }
      } catch (e) {
        // ignore
      }
    })();
    return () => { mounted = false };
  }, []);

  return (
    <div className="hs-container">
      <div style={{width:760,maxWidth:'98%'}} className="hs-card">
        <HostelApply initialPreferences={initialPrefs} />
      </div>
    </div>
  );
}
