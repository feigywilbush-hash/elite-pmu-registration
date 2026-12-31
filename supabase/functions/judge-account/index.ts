// Elite PMU: opens the account of a judge the managers added, so that "forgot password" can email her a link
// (Supabase Edge Function "judge-account", "Verify JWT" turned off: she is not signed in yet).
//   POST {email}   always answers {ok:true}, so it does not tell whether an address belongs to a judge
// The account gets a random password that is kept nowhere. The database decides who may get one (db/12-judge-first-password.sql).
const env = (k: string) => (Deno.env.get(k) ?? '').trim();
const SB = env('SUPABASE_URL');
const ORIGIN = /^https:\/\/((www\.)?elitepmu-il\.com|([a-z0-9-]+-)?elite-pmu\.elitepmu10\.workers\.dev)$/;
const KEY = (() => { try { return JSON.parse(env('SUPABASE_SECRET_KEYS')).default as string; } catch { return ''; } })() || env('SUPABASE_SERVICE_ROLE_KEY');

async function api(path: string, body?: unknown, method = 'POST') {
  const h: Record<string, string> = { apikey: KEY, 'Content-Type': 'application/json' };
  if (KEY.startsWith('ey')) h.Authorization = 'Bearer ' + KEY; // the older form of the key
  const r = await fetch(SB + path, { method, headers: h, body: body === undefined ? undefined : JSON.stringify(body) });
  const t = await r.text();
  if (!r.ok) throw new Error(`${path}: ${r.status} ${t}`);
  return t ? JSON.parse(t) : null;
}

async function open(email: string) {
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || email.length > 254) return;
  if (await api('/rest/v1/rpc/judge_needs_account', { m: email }) !== true) return;
  const password = btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32)))) + 'aA1!';
  const user = await api('/auth/v1/admin/users', { email, password, email_confirm: true });
  let linked = false;
  try { linked = await api('/rest/v1/rpc/link_judge', { m: email, account: user.id }) === true; }
  finally { if (!linked) await api('/auth/v1/admin/users/' + user.id, undefined, 'DELETE'); }
}

Deno.serve(async (q) => {
  const o = q.headers.get('origin') ?? '';
  const h: Record<string, string> = { 'Content-Type': 'application/json', Vary: 'Origin' };
  if (ORIGIN.test(o)) Object.assign(h, { 'Access-Control-Allow-Origin': o, 'Access-Control-Allow-Headers': 'apikey, authorization, content-type', 'Access-Control-Allow-Methods': 'POST' });
  if (q.method === 'OPTIONS') return new Response(null, { status: 204, headers: h });
  if (q.method !== 'POST') return new Response('{}', { status: 405, headers: h });
  try {
    const { email } = await q.json();
    await open(String(email ?? '').trim().toLowerCase());
  } catch (e) { console.error(e instanceof Error ? e.message : e); }
  return new Response('{"ok":true}', { headers: h });
});
