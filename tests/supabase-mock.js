// Minimal in-browser stand-in for supabase-js, shared between tabs through localStorage key 'MOCKDB'.
const db = () => JSON.parse(localStorage.getItem('MOCKDB') || '{"workouts":[],"program":[],"sent":{}}');
const put = (d) => localStorage.setItem('MOCKDB', JSON.stringify(d));
const UID = 'user-1';
class Q {
  constructor(t){ this.t = t; this.op = 'select'; this.filters = []; this.ord = null; this.single = false; }
  select(){ return this; }
  order(c, o){ this.ord = [c, o && o.ascending !== false]; return this; }
  eq(c, v){ this.filters.push([c, v]); return this; }
  maybeSingle(){ this.single = true; return this; }
  insert(row){ this.op = 'insert'; this.row = row; return this; }
  upsert(row){ this.op = 'upsert'; this.row = row; return this; }
  delete(){ this.op = 'delete'; return this; }
  then(res, rej){ return Promise.resolve(this.run()).then(res, rej); }
  run(){
    const d = db();
    if(!localStorage.getItem('MOCKSESSION')) return { data: null, error: { message: 'not signed in' } };
    let rows = d[this.t].filter(r => r.user_id === UID);
    if(this.op === 'insert'){ d[this.t].push(Object.assign({ id: 'w' + Math.random().toString(36).slice(2), user_id: UID }, this.row)); put(d); return { error: null }; }
    if(this.op === 'upsert'){ d[this.t] = d[this.t].filter(r => r.user_id !== this.row.user_id); d[this.t].push(this.row); put(d); return { error: null }; }
    for(const [c, v] of this.filters) rows = rows.filter(r => r[c] === v);
    if(this.op === 'delete'){ const ids = new Set(rows.map(r => r.id)); d[this.t] = d[this.t].filter(r => !ids.has(r.id)); put(d); return { error: null }; }
    if(this.ord){ const [c, asc] = this.ord; rows.sort((a, b) => (a[c] - b[c]) * (asc ? 1 : -1)); }
    return { data: this.single ? (rows[0] || null) : rows, error: null };
  }
}
export function createClient(){
  return {
    from: (t) => new Q(t),
    auth: {
      getSession: async () => { const s = localStorage.getItem('MOCKSESSION'); return { data: { session: s ? JSON.parse(s) : null } }; },
      signInWithOtp: async ({ email }) => { const d = db(); d.sent[email] = '123456'; put(d); return { error: null }; },
      verifyOtp: async ({ email, token }) => {
        if(db().sent[email] !== token) return { data: null, error: { message: 'Token has expired or is invalid' } };
        const s = { user: { id: UID, email } }; localStorage.setItem('MOCKSESSION', JSON.stringify(s)); return { data: s, error: null };
      },
      signOut: async () => { localStorage.removeItem('MOCKSESSION'); return { error: null }; },
      onAuthStateChange: () => ({ data: { subscription: { unsubscribe(){} } } })
    }
  };
}
