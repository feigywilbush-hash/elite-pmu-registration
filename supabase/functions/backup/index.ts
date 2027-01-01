// Elite PMU: sends a backup of the database to Cloudflare (Supabase Edge Function "backup", "Verify JWT" turned off).
//   POST {ticket}   called every six hours by cloudflare/worker.js
// It holds no password for Cloudflare. Anyone may call it, but the data only ever goes to the address below, and only
// after that address confirms that it is waiting for this very ticket. The answer never contains data.
const env = (k: string) => (Deno.env.get(k) ?? '').trim();
const SB = env('SUPABASE_URL');
const TO = 'https://elite-pmu.elitepmu10.workers.dev/api/backup';
const KEY = (() => { try { return JSON.parse(env('SUPABASE_SECRET_KEYS')).default as string; } catch { return ''; } })() || env('SUPABASE_SERVICE_ROLE_KEY');

async function rpc(fn: string, body: unknown) {
  const h: Record<string, string> = { apikey: KEY, 'Content-Type': 'application/json' };
  if (KEY.startsWith('ey')) h.Authorization = 'Bearer ' + KEY; // the older form of the key
  const r = await fetch(SB + '/rest/v1/rpc/' + fn, { method: 'POST', headers: h, body: JSON.stringify(body) });
  const t = await r.text();
  if (!r.ok) throw new Error(`${fn}: ${r.status} ${t.slice(0, 300)}`);
  return t;
}

Deno.serve(async (q) => {
  const no = (s: number) => new Response('{"ok":false}', { status: s, headers: { 'Content-Type': 'application/json' } });
  if (q.method !== 'POST') return no(405);
  try {
    const { ticket } = await q.json().catch(() => ({}));
    if (!/^[0-9a-f-]{36}$/.test(String(ticket ?? ''))) return no(400);
    const headers = { 'X-Ticket': String(ticket) };
    if ((await fetch(TO, { headers, redirect: 'error' })).status !== 204) return no(403);
    const zip = new Blob([await rpc('backup_data', {})]).stream().pipeThrough(new CompressionStream('gzip'));
    const body = await new Response(zip).arrayBuffer();
    const r = await fetch(TO, { method: 'POST', headers, body, redirect: 'error' });
    if (r.status !== 204) throw new Error('not stored: ' + r.status);
    await rpc('backup_done', { size: body.byteLength });
    return new Response('{"ok":true}', { headers: { 'Content-Type': 'application/json' } });
  } catch (e) { console.error(e instanceof Error ? e.message : e); return no(500); }
});
