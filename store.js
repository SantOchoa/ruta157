// Datos: se guardan primero en el dispositivo y luego se sincronizan con Supabase.
const Store = (() => {
  const KEY = 'ruta157:v1';
  let db = { rows: {}, dirty: {}, cursor: null, owner: null };
  try { db = Object.assign(db, JSON.parse(localStorage.getItem(KEY)) || {}); } catch (e) {}
  let client = null, user = null, busy = null, again = false, channel = null;
  const listeners = [];
  const state = { status: 'local', error: '' };
  const emit = () => listeners.forEach((f) => f());
  const persist = () => {
    try { localStorage.setItem(KEY, JSON.stringify(db)); }
    catch (e) { state.status = 'error'; state.error = 'No se pudo guardar en este dispositivo'; }
  };

  const get = (id) => { const r = db.rows[id]; return r && !r.deleted ? r.data : null; };
  const list = (kind) => Object.values(db.rows).filter((r) => r.kind === kind && !r.deleted);
  function put(id, kind, data, deleted = false) {
    const ts = Math.max(Date.now(), ((db.rows[id] || {}).ts || 0) + 1);
    db.rows[id] = { id, kind, data, ts, deleted };
    db.dirty[id] = true;
    persist(); schedule();
  }
  const del = (id) => { const r = db.rows[id]; if (r) put(id, r.kind, r.data, true); };

  let timer;
  const schedule = () => { clearTimeout(timer); timer = setTimeout(sync, 800); };

  async function sync() {
    if (!client || !user) return;
    if (busy) { again = true; return busy; }
    busy = (async () => {
      if (!navigator.onLine) { state.status = 'offline'; emit(); return; }
      try {
        const ids = Object.keys(db.dirty);
        const sent = {};
        const up = ids.map((id) => { const r = db.rows[id]; sent[id] = r.ts; return { user_id: user.id, id, kind: r.kind, data: r.data, ts: r.ts, deleted: r.deleted }; });
        for (let i = 0; i < up.length; i += 200) {
          const { error } = await client.from('registros').upsert(up.slice(i, i + 200), { onConflict: 'user_id,id' });
          if (error) throw error;
        }
        ids.forEach((id) => { if (db.rows[id].ts === sent[id]) delete db.dirty[id]; });
        // Descarga lo nuevo, con un margen de 1 minuto para no perder cambios simultáneos
        const since = db.cursor ? new Date(Date.parse(db.cursor) - 60000).toISOString() : '1970-01-01T00:00:00Z';
        let changed = false;
        for (let from = 0; ; from += 500) {
          const { data, error } = await client.from('registros').select('*').gt('synced_at', since).order('synced_at').order('id').range(from, from + 499);
          if (error) throw error;
          data.forEach((r) => {
            const mine = db.rows[r.id];
            if (!mine || Number(r.ts) > mine.ts) {
              db.rows[r.id] = { id: r.id, kind: r.kind, data: r.data, ts: Number(r.ts), deleted: r.deleted };
              delete db.dirty[r.id]; changed = true;
            }
            if (!db.cursor || Date.parse(r.synced_at) > Date.parse(db.cursor)) db.cursor = r.synced_at;
          });
          if (data.length < 500) break;
        }
        state.status = 'ok'; state.error = ''; persist();
        if (changed) emit(); else listeners.forEach((f) => f('status'));
      } catch (e) {
        state.status = navigator.onLine ? 'error' : 'offline';
        state.error = e.message || String(e);
        listeners.forEach((f) => f('status'));
      }
    })();
    await busy; busy = null;
    if (again) { again = false; schedule(); }
  }

  async function init() {
    const cfg = window.CONFIG || {};
    if (!cfg.SUPABASE_URL || !cfg.SUPABASE_KEY || !window.supabase) return;
    client = window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_KEY, { auth: { flowType: 'pkce', persistSession: true, detectSessionInUrl: true } });
    const start = (session) => {
      const u = session && session.user;
      if (!u) { user = null; state.status = 'local'; emit(); return; }
      if (user && user.id === u.id) return;
      // Si entra otra cuenta, no se mezclan sus datos con los guardados
      if (db.owner && db.owner !== u.id) { db = { rows: {}, dirty: {}, cursor: null, owner: null }; }
      db.owner = u.id; user = u; persist();
      if (channel) client.removeChannel(channel);
      channel = client.channel('registros').on('postgres_changes', { event: '*', schema: 'public', table: 'registros' }, schedule).subscribe();
      emit(); sync();
    };
    client.auth.onAuthStateChange((_e, s) => setTimeout(() => start(s), 0));
    const { data } = await client.auth.getSession();
    start(data.session);
    window.addEventListener('online', sync);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) sync(); });
    setInterval(() => { if (!document.hidden) sync(); }, 30000);
  }

  return {
    get, list, put, del, init, sync, state,
    onChange: (f) => listeners.push(f),
    pending: () => Object.keys(db.dirty).length,
    configured: () => !!(window.CONFIG && window.CONFIG.SUPABASE_URL),
    user: () => user,
    login: () => client.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: location.origin + location.pathname } }),
    logout: () => client.auth.signOut(),
    backup: () => JSON.stringify(Object.values(db.rows), null, 1),
    restore(text) {
      const rows = JSON.parse(text);
      if (!Array.isArray(rows) || !rows.every((r) => r.id && r.kind && r.data)) throw new Error('Archivo no válido');
      rows.forEach((r) => put(r.id, r.kind, r.data, !!r.deleted));
      emit();
    }
  };
})();
