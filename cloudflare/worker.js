// Elite PMU on Cloudflare: serves option-3/, and every six hours asks the database for a backup and keeps it.
// The regular request also stops Supabase from pausing the free project for lack of use.
// Backups are in Workers KV (binding BACKUPS), one gzipped JSON per run, for 60 days. They can be read only in the Cloudflare account.
import { DurableObject } from 'cloudflare:workers';
const FROM = 'https://aostovlhqtgkhonwwtbz.supabase.co/functions/v1/backup';
const LIMIT = 24 * 1024 * 1024; // KV takes up to 25 MB

// One object, so the ticket it made is known when the data arrives. A ticket lives only while its own request is open.
export class Backup extends DurableObject {
  async run() {
    const t = this.ticket = crypto.randomUUID();
    this.saved = false;
    try {
      const r = await fetch(this.env.BACKUP_FROM || FROM, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ticket: t }), signal: AbortSignal.timeout(120000) });
      if (!r.ok || !this.saved) throw new Error('backup failed: ' + r.status);
    } finally { if (this.ticket === t) this.ticket = null; }
  }
  waits(t) { return !!t && t === this.ticket; }
  async save(t, data) {
    if (!this.waits(t)) return false;
    this.ticket = null;
    await this.env.BACKUPS.put('backup-' + new Date().toISOString().slice(0, 16) + '.json.gz', data, { expirationTtl: 60 * 86400 });
    return this.saved = true;
  }
}
const one = (env) => env.BACKUP.get(env.BACKUP.idFromName('one'));
const say = (status) => new Response(null, { status });

export default {
  async fetch(q, env) {
    if (new URL(q.url).pathname !== '/api/backup') return env.ASSETS.fetch(q);
    if (!env.BACKUP || !env.BACKUPS) return say(404); // a branch preview
    const t = q.headers.get('X-Ticket');
    if (!(await one(env).waits(t))) return say(403);
    if (q.method === 'GET') return say(204);
    if (q.method !== 'POST') return say(405);
    const data = await q.arrayBuffer();
    if (!data.byteLength || data.byteLength > LIMIT) return say(413);
    return say((await one(env).save(t, data)) ? 204 : 403);
  },
  async scheduled(_, env) { await one(env).run(); },
};
