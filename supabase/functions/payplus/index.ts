// Elite PMU: card payment through PayPlus (Supabase Edge Function "payplus", "Verify JWT" turned off: PayPlus calls it too).
//   POST {do:'pay', lang}  a signed-in contestant: opens a payment page for her own registration and returns its address
//   POST {do:'check'}      a signed-in contestant: asks PayPlus whether her open pages were paid
//   ?go=ok|no|back         the browser returning from the payment page: sent on to paid.html
//   anything else          PayPlus's own notice that a page was paid
// The notice is never trusted by itself: every payment is confirmed by asking PayPlus with the secret key.
// Secrets: PAYPLUS_API_KEY, PAYPLUS_SECRET_KEY, PAYPLUS_PAGE_UID,
//   PAYPLUS_LIVE = yes for real charges. Without it the sandbox is used, and only for the emails in PAYPLUS_TESTERS (comma separated).
const env = (k: string) => (Deno.env.get(k) ?? '').trim();
const LIVE = env('PAYPLUS_LIVE') === 'yes';
const PP = `https://${LIVE ? 'restapi' : 'restapidev'}.payplus.co.il/api/v1.0/`;
const SB = env('SUPABASE_URL');
const SITE = 'https://elitepmu-il.com';
const ORIGIN = /^https:\/\/((www\.)?elitepmu-il\.com|([a-z0-9-]+-)?elite-pmu\.elitepmu10\.workers\.dev)$/;
const KEY = (() => { try { return JSON.parse(env('SUPABASE_SECRET_KEYS')).default as string; } catch { return ''; } })() || env('SUPABASE_SERVICE_ROLE_KEY');

class Refused extends Error {}

async function rpc(fn: string, args: unknown) {
  const h: Record<string, string> = { apikey: KEY, 'Content-Type': 'application/json' };
  if (KEY.startsWith('ey')) h.Authorization = 'Bearer ' + KEY; // the older form of the key
  const r = await fetch(`${SB}/rest/v1/rpc/${fn}`, { method: 'POST', headers: h, body: JSON.stringify(args) });
  const t = await r.text();
  if (!r.ok) throw new Error(`${fn}: ${r.status} ${t}`);
  return t ? JSON.parse(t) : null;
}

async function payplus(path: string, body: unknown) {
  const r = await fetch(PP + path, {
    method: 'POST',
    headers: { 'api-key': env('PAYPLUS_API_KEY'), 'secret-key': env('PAYPLUS_SECRET_KEY'), 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const j = await r.json().catch(() => null);
  return { ok: r.ok && j?.results?.status === 'success', j, status: r.status };
}

// true when PayPlus says that this page was charged; the database then checks the sum and approves the registration
async function settle(page: string): Promise<boolean> {
  const { ok, j } = await payplus('PaymentPages/ipn', { payment_request_uid: page });
  const d = j?.data;
  if (!ok || !d || d.status_code !== '000') return false;
  const same = d.page_request_uid ?? d.payment_request_uid ?? d.payment_page_request_uid;
  if ((same && same !== page) || (d.type && !/charge/i.test(d.type))) {
    console.error('unexpected answer for', page, d.type);
    return false;
  }
  return await rpc('card_confirm', { page, tx: d.transaction_uid ?? d.uid, paid: Number(d.amount), currency: d.currency ?? d.currency_code ?? 'ILS', is_test: !LIVE });
}

async function person(req: Request) {
  const auth = req.headers.get('authorization') ?? '';
  if (!auth) throw new Refused('not signed in');
  const r = await fetch(`${SB}/auth/v1/user`, { headers: { apikey: KEY, Authorization: auth } });
  if (!r.ok) throw new Refused('not signed in');
  const u = await r.json();
  const s = await rpc('card_state', { uid: u.id });
  if (!s) throw new Refused('not registered');
  return s;
}

async function settleAny(pages: string[]) {
  for (const p of pages) if (await settle(p)) return true;
  return false;
}

async function pay(s: any, lang: string, origin: string) {
  if (s.paid) return { paid: true };
  if (!LIVE && !env('PAYPLUS_TESTERS').toLowerCase().split(/[\s,]+/).includes(s.email)) throw new Refused('card is not open yet');
  if (await settleAny(s.pages)) return { paid: true }; // an earlier page was paid: no second charge
  if (s.closed) throw new Refused('closed');
  if (s.recent >= 10) throw new Refused('too many');
  // PayPlus may return with POST, which a plain page cannot answer, so it returns here and is sent on to paid.html
  const back = (how: string) => `${SB}/functions/v1/payplus?go=${how}&l=${lang}&o=${encodeURIComponent(origin)}`;
  const { ok, j, status } = await payplus('PaymentPages/generateLink', {
    payment_page_uid: env('PAYPLUS_PAGE_UID'),
    charge_method: 1,
    amount: s.amount,
    currency_code: 'ILS',
    payments: 1,
    language_code: lang,
    charge_default: 'credit-card',
    allowed_charge_methods: ['credit-card'],
    expiry_datetime: '30',
    refURL_success: back('ok'),
    refURL_failure: back('no'),
    refURL_cancel: back('back'),
    refURL_callback: `${SB}/functions/v1/payplus`,
    sendEmailApproval: true,
    sendEmailFailure: false,
    more_info: s.ser,
    customer: { customer_name: s.name, email: s.email, phone: s.phone },
  });
  const page = j?.data?.page_request_uid, link = j?.data?.payment_page_link;
  if (!ok || !page || !/^https:\/\/([a-z0-9-]+\.)*payplus\.co\.il\//.test(link ?? '')) {
    console.error('generateLink failed', status, JSON.stringify(j?.results ?? null));
    throw new Error('no payment page');
  }
  await rpc('card_opened', { reg: s.reg, page, is_test: !LIVE });
  return { link };
}

export async function handle(req: Request): Promise<Response> {
  const o = req.headers.get('origin') ?? '', origin = ORIGIN.test(o) ? o : SITE;
  const cors = { 'Access-Control-Allow-Origin': origin, 'Access-Control-Allow-Headers': 'authorization, apikey, content-type', Vary: 'Origin' };
  const out = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...cors, 'Content-Type': 'application/json' } });
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
  try {
    const q = new URL(req.url).searchParams, go = q.get('go');
    if (go) { // the browser coming back from the payment page; it proves nothing, the personal area checks the payment
      const site = ORIGIN.test(q.get('o') ?? '') ? q.get('o') : SITE, l = ['en', 'ru'].includes(q.get('l') ?? '') ? q.get('l') + '/' : '';
      return new Response(null, { status: 303, headers: { Location: `${site}/${l}paid.html${go === 'ok' || go === 'no' ? '?card=' + go : ''}` } });
    }
    const b = req.method === 'POST' ? await req.json().catch(() => ({})) : {};
    if (b?.do === 'pay') return out(await pay(await person(req), ['he', 'en', 'ru'].includes(b.lang) ? b.lang : 'he', origin));
    if (b?.do === 'check') { const s = await person(req); return out({ paid: s.paid || await settleAny(s.pages) }); }
    // PayPlus: only the page number is taken from the notice
    const t = b?.transaction ?? b ?? {};
    const page = t.payment_page_request_uid ?? t.payment_request_uid ?? t.page_request_uid ?? q.get('page_request_uid') ?? q.get('payment_request_uid');
    if (typeof page !== 'string' || !/^[\w-]{8,80}$/.test(page)) return out({ message: 'bad request' }, 400);
    return out({ paid: await settle(page) });
  } catch (e) {
    if (e instanceof Refused) return out({ message: e.message }, 400);
    console.error(e);
    return out({ message: 'failed' }, 500);
  }
}
Deno.serve(handle);
