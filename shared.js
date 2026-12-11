/* global TRIP_SUPABASE */
const TripShared = (() => {
  const config = window.TRIP_SUPABASE;
  const configured = !!(config.url && config.anonKey && config.directorEmail);
  const base = config.url.replace(/\/+$/, '');
  const sessionKey = 'trip-supabase-session';

  async function request(path, options = {}, token = config.anonKey) {
    const response = await fetch(base + path, {
      ...options,
      headers: { apikey: config.anonKey, Authorization: 'Bearer ' + token, ...options.headers }
    });
    if (!response.ok) throw new Error(`Supabase request failed (${response.status})`);
    return response.status === 204 ? null : response.json();
  }
  async function signIn(password) {
    const session = await request('/auth/v1/token?grant_type=password', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: config.directorEmail, password })
    });
    session.expires_at = Date.now() + session.expires_in * 1000;
    sessionStorage.setItem(sessionKey, JSON.stringify(session));
  }
  async function token() {
    let session;
    try { session = JSON.parse(sessionStorage.getItem(sessionKey)); } catch {}
    if (!session || !session.access_token || !session.refresh_token) throw new Error('Sign in required');
    if (session.expires_at <= Date.now() + 60000) {
      session = await request('/auth/v1/token?grant_type=refresh_token', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refresh_token: session.refresh_token })
      });
      session.expires_at = Date.now() + session.expires_in * 1000;
      sessionStorage.setItem(sessionKey, JSON.stringify(session));
    }
    return session.access_token;
  }
  async function read() {
    const rows = await request('/rest/v1/tournament?id=eq.1&select=state');
    return rows.length ? rows[0].state : null;
  }
  async function write(state) {
    await request('/rest/v1/tournament?id=eq.1', {
      method: 'PATCH', headers: { 'Content-Type': 'application/json', Prefer: 'return=representation' },
      body: JSON.stringify({ state })
    }, await token()).then(rows => {
      if (!rows.length) throw new Error('Tournament row not found');
    });
  }
  function signOut() { sessionStorage.removeItem(sessionKey); }
  return { configured, signIn, token, read, write, signOut };
})();
