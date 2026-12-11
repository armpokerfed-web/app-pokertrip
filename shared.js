/* global TRIP_SUPABASE */
const TripShared = (() => {
  const config = window.TRIP_SUPABASE || {};
  const configured = !!(config.url && config.anonKey &&
    config.url !== 'YOUR_SUPABASE_URL' && config.anonKey !== 'YOUR_SUPABASE_PUBLISHABLE_KEY');
  const base = (config.url || '').replace(/\/+$/, '');
  const sessionKey = 'trip-supabase-session';

  async function request(path, options = {}, token = config.anonKey) {
    const response = await fetch(base + path, {
      ...options,
      headers: { apikey: config.anonKey, Authorization: 'Bearer ' + token, ...options.headers }
    });
    if (!response.ok) {
      const body = await response.text();
      let message = body;
      let code;
      try {
        const error = JSON.parse(body);
        message = error.message || error.msg || error.error_description || error.error || body;
        code = error.error_code || error.code;
      } catch {}
      const error = new Error(message || `Supabase request failed (${response.status})`);
      error.status = response.status;
      error.code = code;
      throw error;
    }
    return response.status === 204 || options.headers?.Prefer === 'return=minimal' ? null : response.json();
  }
  async function signIn(password) {
    if (!configured || !config.directorEmail) {
      const error = new Error('Supabase authentication is not configured');
      error.code = 'auth_not_configured';
      throw error;
    }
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
    const rows = await request('/rest/v1/trip_tournament?id=eq.1&select=*');
    return rows.length ? rows[0] : null;
  }
  async function write(values) {
    await request('/rest/v1/trip_tournament?id=eq.1', {
      method: 'PATCH', headers: { 'Content-Type': 'application/json', Prefer: 'return=representation' },
      body: JSON.stringify(values)
    }).then(rows => {
      if (!rows.length) throw new Error('Tournament row not found');
    });
  }
  async function register(name, phone) {
    await request('/rest/v1/trip_players', {
      method: 'POST', headers: { 'Content-Type': 'application/json', Prefer: 'return=minimal' },
      body: JSON.stringify({ name, phone })
    });
  }
  async function players(director = false) {
    return request(director ? '/rest/v1/trip_players?select=id,name,phone' : '/rest/v1/trip_players?select=id,name,rebuy_count,addon_count,is_eliminated,place,points&order=created_at.desc', {}, director ? await token() : config.anonKey);
  }
  async function tournamentPlayers() {
    return players();
  }
  async function updatePlayers(values, id = null) {
    const filter = id === null ? 'id=not.is.null' : 'id=eq.' + encodeURIComponent(id);
    const accessToken = sessionStorage.getItem(sessionKey) ? await token() : config.anonKey;
    const rows = await request('/rest/v1/trip_players?' + filter, {
      method: 'PATCH', headers: { 'Content-Type': 'application/json', Prefer: 'return=representation' },
      body: JSON.stringify(values)
    }, accessToken);
    if (id !== null && !rows.length) throw new Error('Player update was not permitted or player was not found');
  }
  async function deletePlayer(id) {
    await request('/rest/v1/trip_players?id=eq.' + encodeURIComponent(id), { method: 'DELETE', headers: { Prefer: 'return=minimal' } }, await token());
  }
  function signOut() { sessionStorage.removeItem(sessionKey); }
  return { configured, signIn, token, read, write, register, players, tournamentPlayers, updatePlayers, deletePlayer, signOut };
})();
