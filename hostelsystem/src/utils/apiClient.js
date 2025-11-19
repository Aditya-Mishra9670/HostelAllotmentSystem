// Central API client used by frontend pages
// Prefer explicit env var; if missing and we are running on localhost,
// default to the backend dev URL so requests go to the server during dev.
let BASE = process.env.REACT_APP_API_BASE_URL || '';
try {
  if (!BASE && typeof window !== 'undefined' && window.location.hostname && window.location.hostname.includes('localhost')) {
    BASE = 'http://localhost:5000';
  }
} catch (e) {
  // safe no-op in non-browser environments
}

async function apiFetch(path, options = {}, { authType } = {}) {
  const headers = { ...(options.headers || {}) };
  if (authType === 'admin') {
    const token = localStorage.getItem('adminToken');
    if (token) headers.Authorization = `Bearer ${token}`;
  } else if (authType === 'student') {
    const token = localStorage.getItem('token');
    if (token) headers.Authorization = `Bearer ${token}`;
  }

  const opts = { ...options, headers };
  // Normalize base and path to avoid duplicate slashes or duplicate '/api' segments
  const base = (BASE || '').replace(/\/$/, '');
  let p = (path || '').replace(/^\//, '');

  // If both base and path include a leading 'api' segment, avoid duplicating it.
  try {
    const baseLower = base.toLowerCase();
    const pLower = p.toLowerCase();
    if (baseLower.endsWith('/api') && (pLower.startsWith('api/') || pLower === 'api')) {
      // strip the leading 'api' from the path
      p = p.replace(/^api\/?/i, '');
      // small debug hint when developing
      if (typeof window !== 'undefined' && window && window.console && window.location && window.location.hostname.includes('localhost')) {
        console.warn('[apiClient] Stripped duplicate \'api\' segment from path, final path:', p);
      }
    }
  } catch (e) {
    // ignore any runtime checks
  }

  const url = base ? `${base}/${p}` : `/${p}`;
  const res = await fetch(url, opts);
  const data = await res.json().catch(() => ({}));
  return { res, data };
}

export function adminFetch(path, options = {}) { return apiFetch(path, options, { authType: 'admin' }); }
export function studentFetch(path, options = {}) { return apiFetch(path, options, { authType: 'student' }); }
export default apiFetch;
