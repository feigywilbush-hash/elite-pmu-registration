// Elite PMU: emails a contestant, in Hebrew, that a manager returned her work for correction and why (Supabase Edge Function "fix-mail").
//   POST {work}   a signed-in manager, right after review_work() saved the work with the status "fix"
// The function checks who is calling by itself: the work is read with the caller's own rights, and only a manager gets past whoami().
// Everything in the email comes from the database, so a caller can choose neither the address nor the text.
// Secret: RESEND_API_KEY, a Resend key that may only send, for elitepmu-il.com.
const env = (k: string) => (Deno.env.get(k) ?? '').trim();
const SB = env('SUPABASE_URL');
const SITE = 'https://elitepmu-il.com';
const ORIGIN = /^https:\/\/((www\.)?elitepmu-il\.com|([a-z0-9-]+-)?elite-pmu\.elitepmu10\.workers\.dev)$/;
const CAT: Record<string, string> = { lips: 'שפתיים', liner: 'אייליינר מעושן', powder: 'גבות פודרה', micro: 'מיקרובליידינג', hyper: 'שיטת השערה במכשיר' };
// the ready-made reasons, when the manager works in the English or Russian pages
const REASON: [string, string][] = [
  ['A photo or angle is missing', 'חסרה תמונה או זווית'],
  ['Не хватает фото или ракурса', 'חסרה תמונה או זווית'],
  ['Photo is blurry or dark', 'תמונה לא חדה או חשוכה'],
  ['Фото нечёткое или тёмное', 'תמונה לא חדה או חשוכה'],
  ['Filter or editing is visible', 'נראה פילטר או עריכה'],
  ['Виден фильтр или обработка', 'נראה פילטר או עריכה'],
  ['Identifying detail (logo, name)', 'יש פרט מזהה (לוגו, שם)'],
  ['Есть опознавательные данные (логотип, имя)', 'יש פרט מזהה (לוגו, שם)'],
];
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

async function ask(path: string, auth: string, apikey: string, body?: unknown) {
  const r = await fetch(SB + '/rest/v1/' + path, {
    method: body === undefined ? 'GET' : 'POST',
    headers: { apikey, Authorization: auth, 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!r.ok) throw new Error(`${path.split('?')[0]}: ${r.status} ${await r.text()}`);
  return await r.json();
}

export function letter(name: string, category: string, note: string) {
  const cat = CAT[category] ?? category, link = `${SITE}/upload.html?cat=${encodeURIComponent(category)}`;
  for (const [from, to] of REASON) note = note.replaceAll(from, to);
  const html = `<!DOCTYPE html><html lang="he" dir="rtl"><head><meta charset="utf-8"></head><body style="margin:0;background:#eef1f7">
<div dir="rtl" style="max-width:560px;margin:0 auto;padding:28px 24px;background:#ffffff;font-family:Arial,sans-serif;font-size:16px;line-height:1.6;color:#0b1530;text-align:right">
<h1 style="margin:0 0 14px;font-size:22px;line-height:1.35">העבודה שלך צריכה תיקון</h1>
<p style="margin:0 0 14px">שלום ${esc(name)},</p>
<p style="margin:0 0 14px">עברנו על העבודה שהגשת לתחרות בקטגוריה <b>${esc(cat)}</b>, והיא נפתחה לתיקון.</p>
<div style="margin:0 0 18px;padding:14px 16px;background:#f7f1e3;border-right:4px solid #c9a24b"><b>מה צריך לתקן:</b><br>${esc(note).replace(/\n/g, '<br>')}</div>
<p style="margin:0 0 20px">נכנסים לאזור האישי, מחליפים את מה שצריך ושולחים שוב. מה שתקין נשאר במקום, ואין צורך להעלות אותו מחדש. העבודה תעבור לשיפוט רק אחרי שהתיקון יישלח ויאושר.</p>
<p style="margin:0 0 22px"><a href="${link}" style="display:inline-block;padding:12px 26px;background:#0b1530;color:#ffffff;text-decoration:none;border-radius:999px;font-weight:bold">לתיקון העבודה</a></p>
<p style="margin:0;font-size:13px;color:#5b6478">המייל נשלח אוטומטית ואי אפשר להשיב עליו. לשאלות: <a href="${SITE}/contact.html" style="color:#5b6478">יצירת קשר</a>.</p>
</div></body></html>`;
  const text = `שלום ${name},\n\nעברנו על העבודה שהגשת לתחרות בקטגוריה ${cat}, והיא נפתחה לתיקון.\n\nמה צריך לתקן:\n${note}\n\nנכנסים לאזור האישי, מחליפים את מה שצריך ושולחים שוב:\n${link}\n\nהמייל נשלח אוטומטית ואי אפשר להשיב עליו. לשאלות: ${SITE}/contact.html`;
  return { subject: `העבודה שלך צריכה תיקון: ${cat}`, html, text };
}

async function send(q: Request): Promise<number> {
  const auth = q.headers.get('authorization') ?? '', apikey = q.headers.get('apikey') ?? '';
  const { work } = await q.json().catch(() => ({}));
  if (!auth || !/^[0-9a-f-]{36}$/i.test(String(work))) return 400;
  let me;
  try { me = await ask('rpc/whoami', auth, apikey, {}); } catch { return 401; }
  if (me?.role !== 'admin') return 403;
  const [w] = await ask(`works?id=eq.${work}&select=status,fix_note,category,submitted_at,registrations(first_name,email)`, auth, apikey);
  if (w?.status !== 'fix' || !w.fix_note || !w.registrations?.email) return 409;
  const mail = letter(w.registrations.first_name, w.category, w.fix_note);
  // the same return is mailed once, also when the button is pressed twice
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode([work, w.submitted_at, w.registrations.email, mail.html].join('|'))));
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + env('RESEND_API_KEY'), 'Content-Type': 'application/json', 'Idempotency-Key': 'fix-' + [...hash].map((b) => b.toString(16).padStart(2, '0')).join('') },
    body: JSON.stringify({ from: 'Elite PMU <noreply@elitepmu-il.com>', to: [w.registrations.email], ...mail }),
  });
  if (!r.ok) throw new Error(`resend: ${r.status} ${await r.text()}`);
  return 200;
}

Deno.serve(async (q) => {
  const o = q.headers.get('origin') ?? '';
  const h: Record<string, string> = { 'Content-Type': 'application/json', Vary: 'Origin' };
  if (ORIGIN.test(o)) Object.assign(h, { 'Access-Control-Allow-Origin': o, 'Access-Control-Allow-Headers': 'apikey, authorization, content-type', 'Access-Control-Allow-Methods': 'POST' });
  if (q.method === 'OPTIONS') return new Response(null, { status: 204, headers: h });
  if (q.method !== 'POST') return new Response('{}', { status: 405, headers: h });
  let status = 502;
  try { status = await send(q); } catch (e) { console.error(e instanceof Error ? e.message : e); }
  return new Response(JSON.stringify({ sent: status === 200 }), { status, headers: h });
});
