/**
 * خادم سونه الذكي — Cloudflare Worker
 * - يحفظ مفتاح Anthropic سراً على الخادم.
 * - يقبل الزبون إذا كان معه مفتاح ترخيص صالح من Polar (تفعيل وإيقاف تلقائي)،
 *   أو رمزاً يدوياً من ACCESS_CODES (للأصدقاء والتجربة).
 * - يضع حداً يومياً وشهرياً لكل زبون حتى لا تخسر.
 *
 * المتغيرات (Settings → Variables and Secrets):
 *   ANTHROPIC_API_KEY  (Secret)   مفتاحك من console.anthropic.com
 *   POLAR_TOKEN        (Secret)   Organization Access Token من Polar (صلاحية license_keys:write)
 *   POLAR_ORG_ID                  رقم منظمتك في Polar (Organization ID)
 *   OWNER_CODE         (Secret)   كلمة مرورك أنت — بدون حدود استهلاك
 *   ACCESS_CODES       (Secret)   اختياري: كلمات مرور/رموز يدوية مفصولة بفواصل (للأصدقاء والتجربة)
 *   DAILY_LIMIT                   الحد اليومي للرسائل لكل زبون (الافتراضي 100)
 *   MONTHLY_LIMIT                 الحد الشهري (الافتراضي 1500)
 *   ALLOWED_ORIGIN                رابط موقع التطبيق، مثال: https://rr5436619-gif.github.io
 *   MODELS                        النماذج المسموحة للزبائن (الافتراضي: claude-haiku-5-5,claude-sonnet-5-5)
 *   OWNER_MODELS                  نماذج صاحب التطبيق (الافتراضي: الثلاثة مع Opus)
 *   MAX_TOKENS                    أقصى طول للرد (الافتراضي 4096)
 * الربط (Settings → Bindings → KV Namespace):
 *   USAGE                         مساحة KV لعدّ الاستهلاك وتخزين نتائج التحقق مؤقتاً
 *
 * ربط الحسابات (لصاحب التطبيق فقط): تُحفظ مفاتيح الربط مشفّرة في KV من داخل سونه ← الأدوات ← الربط.
 */
export default {
  async fetch(req, env, ctx) {
    const cors = {
      'Access-Control-Allow-Origin': env.ALLOWED_ORIGIN || '*',
      'Access-Control-Allow-Headers': 'content-type,x-access-code',
      'Access-Control-Allow-Methods': 'GET,PUT,POST,DELETE,OPTIONS',
      'Access-Control-Expose-Headers': 'x-remaining-today,x-remaining-month',
    };
    const json = (obj, status, extra = {}) =>
      new Response(JSON.stringify(obj), { status, headers: { ...cors, ...extra, 'content-type': 'application/json' } });

    if (req.method === 'OPTIONS') return new Response(null, { headers: cors });
    
    const code = (req.headers.get('x-access-code') || '').trim().slice(0, 100);
    if (!code) return json({ error: { type: 'auth', message: 'أدخل كلمة المرور.' } }, 401);

    /* ١. التحقق من الزبون */
    const auth = await checkAccess(code, env, ctx);
    if (auth === 'revoked') return json({ error: { type: 'auth', message: 'انتهى اشتراكك أو أُلغي. جدّد الاشتراك للمتابعة.' } }, 403);
    if (auth !== 'ok') return json({ error: { type: 'auth', message: 'كلمة المرور أو مفتاح الترخيص غير صحيح.' } }, 401);

    const id = await hash(code);
    const isOwner = !!env.OWNER_CODE && code === env.OWNER_CODE;

    /* المزامنة المشفّرة: الخادم يحفظ ملفاً مشفّراً لا يستطيع قراءته */
    if (new URL(req.url).pathname.replace(/\/+$/, '').endsWith('/sync')) {
      if (!env.USAGE) return json({ error: { message: 'المزامنة غير مفعّلة على الخادم.' } }, 501);
      if (req.method === 'GET') {
        const v = await env.USAGE.get('s:' + id);
        return new Response(v || '{}', { headers: { ...cors, 'content-type': 'application/json', 'cache-control': 'no-store' } });
      }
      if (req.method === 'PUT') {
        const t = await req.text();
        if (t.length > 8e6) return json({ error: { message: 'البيانات كبيرة جداً.' } }, 413);
        try { const o = JSON.parse(t); if (!o.ct || !o.iv) throw 0; } catch { return json({ error: { message: 'Bad request' } }, 400); }
        await env.USAGE.put('s:' + id, t);
        return json({ ok: true }, 200);
      }
      return json({ error: { message: 'Not found' } }, 404);
    }
    /* ربط الحسابات وتشغيل الأدوات — لصاحب التطبيق فقط */
    const path = new URL(req.url).pathname.replace(/\/+$/, '');
    if (path.endsWith('/connect') || path.endsWith('/tool')) {
      if (!isOwner) return json({ error: { message: 'هذه الميزة لصاحب التطبيق فقط.' } }, 403);
      if (!env.USAGE) return json({ error: { message: 'التخزين غير مفعّل.' } }, 501);
      try {
        if (path.endsWith('/tool')) {
          const { name, input } = await req.json();
          const out = await runTool(String(name || ''), input || {}, env);
          return json({ ok: true, result: out }, 200);
        }
        if (req.method === 'GET') return json(await connStatus(env), 200);
        if (req.method === 'DELETE') {
          const svc = new URL(req.url).searchParams.get('service') || '';
          await env.USAGE.delete('conn:' + svc);
          return json(await connStatus(env), 200);
        }
        if (req.method === 'POST') {
          const { service, data } = await req.json();
          await saveConn(String(service || ''), data || {}, env);
          return json(await connStatus(env), 200);
        }
      } catch (e) {
        return json({ error: { message: String(e && e.message || e).slice(0, 400) } }, 400);
      }
      return json({ error: { message: 'Not found' } }, 404);
    }

    if (req.method !== 'POST') return json({ error: { message: 'Not found' } }, 404);

    /* ٢. حد الاستهلاك (لا يُطبّق على صاحب التطبيق) */
    const now = new Date();
    const day = now.toISOString().slice(0, 10), month = day.slice(0, 7);
    const dayLimit = Number(env.DAILY_LIMIT) || 100, monthLimit = Number(env.MONTHLY_LIMIT) || 1500;
    let usedDay = 0, usedMonth = 0;
    if (env.USAGE && !isOwner) {
      [usedDay, usedMonth] = await Promise.all([
        env.USAGE.get(`d:${id}:${day}`).then(Number),
        env.USAGE.get(`m:${id}:${month}`).then(Number),
      ]);
      usedDay = usedDay || 0; usedMonth = usedMonth || 0;
      if (usedMonth >= monthLimit) return json({ error: { type: 'limit', message: `وصلت إلى الحد الشهري (${monthLimit} رسالة). يتجدد الحد أول الشهر القادم.` } }, 429);
      if (usedDay >= dayLimit) return json({ error: { type: 'limit', message: `وصلت إلى الحد اليومي (${dayLimit} رسالة). يتجدد الحد غداً.` } }, 429);
      ctx.waitUntil(Promise.all([
        env.USAGE.put(`d:${id}:${day}`, String(usedDay + 1), { expirationTtl: 60 * 60 * 48 }),
        env.USAGE.put(`m:${id}:${month}`, String(usedMonth + 1), { expirationTtl: 60 * 60 * 24 * 40 }),
      ]));
    }

    /* ٣. إرسال الطلب إلى Anthropic */
    let body;
    try { body = await req.json(); } catch { return json({ error: { message: 'Bad request' } }, 400); }
    const models = isOwner
      ? (env.OWNER_MODELS || 'claude-haiku-5-5,claude-sonnet-5-5,claude-opus-5-5').split(',').map(s => s.trim())
      : (env.MODELS || 'claude-haiku-5-5,claude-sonnet-5-5').split(',').map(s => s.trim());
    const model = models.includes(body.model) ? body.model : models[models.length - 1];
    const maxTokens = Math.min(Number(body.max_tokens) || 2048, Number(env.MAX_TOKENS) || 4096);
    const tools = isOwner && body.use_tools && env.USAGE ? await toolsFor(env) : [];

    const upstream = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-api-key': env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01' },
      body: JSON.stringify({
        model,
        max_tokens: maxTokens,
        system: typeof body.system === 'string' ? body.system.slice(0, 12000) : undefined,
        messages: Array.isArray(body.messages) ? body.messages.slice(-30) : [],
        tools: tools.length ? tools : undefined,
        stream: true,
      }),
    });

    return new Response(upstream.body, {
      status: upstream.status,
      headers: {
        ...cors,
        'content-type': upstream.headers.get('content-type') || 'text/event-stream',
        'cache-control': 'no-cache',
        'x-remaining-today': String(Math.max(0, dayLimit - usedDay - 1)),
        'x-remaining-month': String(Math.max(0, monthLimit - usedMonth - 1)),
      },
    });
  },
};

/* التحقق: رمز يدوي، أو مفتاح ترخيص Polar (النتيجة تُحفظ ساعة لتسريع الرد) */
async function checkAccess(code, env, ctx) {
  if (env.OWNER_CODE && code === env.OWNER_CODE) return 'ok';
  const manual = (env.ACCESS_CODES || '').split(',').map(s => s.trim()).filter(Boolean);
  if (manual.includes(code)) return 'ok';
  if (!env.POLAR_TOKEN || !env.POLAR_ORG_ID) return 'invalid';

  const cacheKey = 'lk:' + (await hash(code));
  if (env.USAGE) {
    const cached = await env.USAGE.get(cacheKey);
    if (cached) return cached;
  }
  let result = 'invalid';
  try {
    const r = await fetch('https://api.polar.sh/v1/license-keys/validate', {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: 'Bearer ' + env.POLAR_TOKEN },
      body: JSON.stringify({ key: code, organization_id: env.POLAR_ORG_ID }),
    });
    if (r.ok) {
      const k = await r.json();
      const expired = k.expires_at && new Date(k.expires_at) < new Date();
      result = k.status === 'granted' && !expired ? 'ok' : 'revoked';
    } else if (r.status >= 500) {
      return 'ok'; // Polar متوقف مؤقتاً: لا نوقف الزبون الذي دفع
    }
  } catch { return 'ok'; }
  if (env.USAGE) ctx.waitUntil(env.USAGE.put(cacheKey, result, { expirationTtl: result === 'ok' ? 3600 : 600 }));
  return result;
}

async function hash(s) {
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return [...new Uint8Array(d)].slice(0, 12).map(b => b.toString(16).padStart(2, '0')).join('');
}

/* ================= ربط الحسابات ================= */
const GRAPH = 'https://graph.facebook.com/v23.0';
const SERVICES = ['meta', 'stripe', 'polar', 'gmail', 'apps'];

async function aesKey(env) {
  const raw = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('sonne-conn:' + env.OWNER_CODE));
  return crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['encrypt', 'decrypt']);
}
const b64e = u8 => btoa(String.fromCharCode(...u8));
const b64d = t => Uint8Array.from(atob(t), c => c.charCodeAt(0));
async function putConn(env, svc, obj) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await aesKey(env), new TextEncoder().encode(JSON.stringify(obj))));
  await env.USAGE.put('conn:' + svc, JSON.stringify({ iv: b64e(iv), ct: b64e(ct), at: Date.now() }));
}
async function getConn(env, svc) {
  const v = await env.USAGE.get('conn:' + svc);
  if (!v) return null;
  try {
    const o = JSON.parse(v);
    const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b64d(o.iv) }, await aesKey(env), b64d(o.ct));
    return JSON.parse(new TextDecoder().decode(pt));
  } catch { return null; }
}

async function connStatus(env) {
  const st = {};
  for (const s of SERVICES) {
    const c = await getConn(env, s);
    if (!c) { st[s] = { connected: false }; continue; }
    if (s === 'meta') st[s] = { connected: true, pages: (c.pages || []).map(p => ({ name: p.name, ig: !!p.ig })) };
    else if (s === 'stripe') st[s] = { connected: true, accounts: (c.accounts || []).map(a => a.name) };
    else if (s === 'apps') st[s] = { connected: true, apps: (c.apps || []).map(a => a.name) };
    else st[s] = { connected: true };
  }
  return st;
}

async function gget(url) {
  const r = await fetch(url);
  const j = await r.json().catch(() => ({}));
  if (!r.ok || j.error) throw new Error('Meta: ' + ((j.error && j.error.message) || r.status));
  return j;
}
async function gpost(url, params) {
  const r = await fetch(url, { method: 'POST', body: new URLSearchParams(params) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || j.error) throw new Error('Meta: ' + ((j.error && j.error.message) || r.status));
  return j;
}

async function saveConn(svc, d, env) {
  const t = v => String(v || '').trim();
  if (svc === 'meta') {
    let token = t(d.token);
    if (!token) throw new Error('الصق رمز الوصول (Access Token).');
    if (t(d.app_id) && t(d.app_secret)) {
      const x = await gget(`${GRAPH}/oauth/access_token?grant_type=fb_exchange_token&client_id=${encodeURIComponent(t(d.app_id))}&client_secret=${encodeURIComponent(t(d.app_secret))}&fb_exchange_token=${encodeURIComponent(token)}`);
      token = x.access_token || token;
    }
    const acc = await gget(`${GRAPH}/me/accounts?fields=id,name,access_token,instagram_business_account{id,username}&limit=100&access_token=${encodeURIComponent(token)}`);
    const pages = (acc.data || []).map(p => ({ id: p.id, name: p.name, token: p.access_token, ig: p.instagram_business_account ? p.instagram_business_account.id : null, ig_user: p.instagram_business_account ? p.instagram_business_account.username : null }));
    if (!pages.length) throw new Error('لم أجد صفحات. تأكد أنك اخترت الصفحات وصلاحيات pages_show_list عند إنشاء الرمز.');
    return putConn(env, 'meta', { pages, at: Date.now() });
  }
  if (svc === 'stripe') {
    const key = t(d.key), name = t(d.name) || 'Stripe';
    if (!/^(rk|sk)_(live|test)_/.test(key)) throw new Error('المفتاح يبدأ بـ rk_live_ (مفتاح مقيّد للقراءة).');
    const r = await fetch('https://api.stripe.com/v1/balance', { headers: { authorization: 'Bearer ' + key } });
    if (!r.ok) throw new Error('Stripe رفض المفتاح (' + r.status + ').');
    const old = (await getConn(env, 'stripe')) || { accounts: [] };
    const accounts = old.accounts.filter(a => a.name !== name).concat([{ name, key }]);
    return putConn(env, 'stripe', { accounts });
  }
  if (svc === 'polar') {
    const token = t(d.token), org = t(d.org_id) || env.POLAR_ORG_ID || '';
    if (!token || !org) throw new Error('أدخل التوكن ورقم المنظمة.');
    const r = await fetch(`https://api.polar.sh/v1/orders/?organization_id=${org}&limit=1`, { headers: { authorization: 'Bearer ' + token } });
    if (!r.ok) throw new Error('Polar رفض التوكن (' + r.status + '). يحتاج صلاحية orders:read.');
    return putConn(env, 'polar', { token, org });
  }
  if (svc === 'gmail') {
    const url = t(d.url), secret = t(d.secret);
    if (!/^https:\/\/script\.google\.com\//.test(url) || !secret) throw new Error('الصق رابط السكربت (script.google.com) والكلمة السرية.');
    const r = await fetch(`${url}?key=${encodeURIComponent(secret)}&action=ping`);
    const j = await r.json().catch(() => null);
    if (!j || !j.ok) throw new Error('السكربت لم يرد بشكل صحيح. تأكد من النشر بـ «Anyone» ومن الكلمة السرية.');
    return putConn(env, 'gmail', { url, secret });
  }
  if (svc === 'apps') {
    const name = t(d.name), url = t(d.url), token = t(d.token);
    if (!name || !/^https:\/\//.test(url)) throw new Error('أدخل اسم التطبيق ورابط التقرير (https).');
    const old = (await getConn(env, 'apps')) || { apps: [] };
    const apps = old.apps.filter(a => a.name !== name).concat([{ name, url, token }]);
    return putConn(env, 'apps', { apps });
  }
  throw new Error('خدمة غير معروفة.');
}

const TOOL_DEFS = {
  meta: [
    { name: 'fb_pages', description: 'قائمة صفحات فيسبوك المربوطة وحسابات إنستغرام التابعة لها مع عدد المتابعين.', input_schema: { type: 'object', properties: {} } },
    { name: 'fb_posts', description: 'آخر منشورات صفحة فيسبوك مع عدد الإعجابات والتعليقات والمشاركات.', input_schema: { type: 'object', properties: { page: { type: 'string', description: 'اسم الصفحة أو جزء منه' }, limit: { type: 'integer' } }, required: ['page'] } },
    { name: 'fb_comments', description: 'أحدث التعليقات على آخر منشورات الصفحة، مع رقم كل تعليق (comment_id) للرد عليه.', input_schema: { type: 'object', properties: { page: { type: 'string' }, posts: { type: 'integer', description: 'عدد المنشورات التي تُقرأ تعليقاتها (افتراضي 5)' } }, required: ['page'] } },
    { name: 'ig_posts', description: 'آخر منشورات إنستغرام المرتبط بالصفحة مع الإعجابات والتعليقات.', input_schema: { type: 'object', properties: { page: { type: 'string' }, limit: { type: 'integer' } }, required: ['page'] } },
    { name: 'do_fb_post', description: 'نشر منشور على صفحة فيسبوك (يطلب التطبيق موافقة ربيع قبل التنفيذ). image_url اختياري ويجب أن يكون رابطاً عاماً.', input_schema: { type: 'object', properties: { page: { type: 'string' }, message: { type: 'string' }, link: { type: 'string' }, image_url: { type: 'string' } }, required: ['page', 'message'] } },
    { name: 'do_fb_reply', description: 'الرد على تعليق باسم الصفحة (يطلب الموافقة قبل التنفيذ).', input_schema: { type: 'object', properties: { page: { type: 'string' }, comment_id: { type: 'string' }, message: { type: 'string' } }, required: ['page', 'comment_id', 'message'] } },
    { name: 'do_ig_post', description: 'نشر صورة على إنستغرام المرتبط بالصفحة (يطلب الموافقة). image_url رابط صورة عام JPG.', input_schema: { type: 'object', properties: { page: { type: 'string' }, image_url: { type: 'string' }, caption: { type: 'string' } }, required: ['page', 'image_url', 'caption'] } },
  ],
  stripe: [
    { name: 'stripe_summary', description: 'الرصيد وآخر المدفوعات في حساب Stripe (للقراءة فقط).', input_schema: { type: 'object', properties: { account: { type: 'string', description: 'اسم الحساب (اختياري)' }, days: { type: 'integer' } } } },
  ],
  polar: [
    { name: 'polar_sales', description: 'مبيعات Polar الأخيرة والاشتراكات النشطة (للقراءة فقط).', input_schema: { type: 'object', properties: { days: { type: 'integer' } } } },
  ],
  gmail: [
    { name: 'gmail_search', description: 'البحث في بريد Gmail لربيع وقراءة المرسل والعنوان والمقتطف. استعمل صيغة بحث Gmail مثل is:unread newer_than:2d.', input_schema: { type: 'object', properties: { query: { type: 'string' }, max: { type: 'integer' } }, required: ['query'] } },
    { name: 'calendar_events', description: 'مواعيد تقويم Google القادمة.', input_schema: { type: 'object', properties: { days: { type: 'integer' } } } },
  ],
  apps: [
    { name: 'app_report', description: 'تقرير من أحد تطبيقات ربيع (حجوزات، مبيعات، أعضاء…). اكتب اسم التطبيق.', input_schema: { type: 'object', properties: { app: { type: 'string' } }, required: ['app'] } },
  ],
};

async function toolsFor(env) {
  const out = [];
  for (const s of SERVICES) if (await env.USAGE.get('conn:' + s)) out.push(...TOOL_DEFS[s]);
  return out;
}

const trim = (o, n = 9000) => { const t = JSON.stringify(o); return t.length > n ? JSON.parse(JSON.stringify(o, (k, v) => typeof v === 'string' && v.length > 300 ? v.slice(0, 300) + '…' : v)) : o; };
function pickPage(c, q) {
  const pages = c.pages || [];
  const s = String(q || '').toLowerCase();
  return pages.find(p => p.id === q) || pages.find(p => p.name.toLowerCase() === s) || pages.find(p => p.name.toLowerCase().includes(s)) || (pages.length === 1 ? pages[0] : null);
}

async function runTool(name, i, env) {
  const svc = name.startsWith('fb_') || name.startsWith('ig_') || name.startsWith('do_fb') || name.startsWith('do_ig') ? 'meta'
    : name.startsWith('stripe') ? 'stripe' : name.startsWith('polar') ? 'polar'
    : name.startsWith('gmail') || name.startsWith('calendar') ? 'gmail' : name.startsWith('app_') ? 'apps' : '';
  const c = svc && await getConn(env, svc);
  if (!c) throw new Error('هذا الحساب غير مربوط بعد. اربطه من سونه ← الأدوات ← الربط.');
  const lim = (v, d, m) => Math.max(1, Math.min(Number(v) || d, m));

  if (svc === 'meta') {
    if (name === 'fb_pages') {
      const out = [];
      for (const p of c.pages) {
        let f = {};
        try { f = await gget(`${GRAPH}/${p.id}?fields=followers_count,fan_count&access_token=${p.token}`); } catch {}
        out.push({ page: p.name, followers: f.followers_count, likes: f.fan_count, instagram: p.ig_user || null });
      }
      return out;
    }
    const p = pickPage(c, i.page);
    if (!p) throw new Error('لم أجد الصفحة. الصفحات المتاحة: ' + c.pages.map(x => x.name).join('، '));
    if (name === 'fb_posts') {
      const j = await gget(`${GRAPH}/${p.id}/posts?fields=message,created_time,permalink_url,shares,reactions.summary(true).limit(0),comments.summary(true).limit(0)&limit=${lim(i.limit, 5, 20)}&access_token=${p.token}`);
      return trim({ page: p.name, posts: (j.data || []).map(x => ({ date: x.created_time, text: (x.message || '').slice(0, 300), reactions: x.reactions && x.reactions.summary.total_count, comments: x.comments && x.comments.summary.total_count, shares: x.shares && x.shares.count, link: x.permalink_url })) });
    }
    if (name === 'fb_comments') {
      const j = await gget(`${GRAPH}/${p.id}/posts?fields=message,created_time,comments.limit(25).order(reverse_chronological){id,from,message,created_time,comment_count}&limit=${lim(i.posts, 5, 10)}&access_token=${p.token}`);
      return trim({ page: p.name, posts: (j.data || []).map(x => ({ post: (x.message || '').slice(0, 120), date: x.created_time, comments: ((x.comments && x.comments.data) || []).map(cm => ({ comment_id: cm.id, from: cm.from && cm.from.name, text: cm.message, date: cm.created_time, replies: cm.comment_count })) })) });
    }
    if (name === 'ig_posts') {
      if (!p.ig) throw new Error('هذه الصفحة غير مرتبطة بحساب إنستغرام تجاري.');
      const j = await gget(`${GRAPH}/${p.ig}/media?fields=caption,timestamp,like_count,comments_count,permalink&limit=${lim(i.limit, 5, 20)}&access_token=${p.token}`);
      return trim({ instagram: p.ig_user, posts: (j.data || []).map(x => ({ date: x.timestamp, caption: (x.caption || '').slice(0, 200), likes: x.like_count, comments: x.comments_count, link: x.permalink })) });
    }
    if (name === 'do_fb_post') {
      const r = i.image_url
        ? await gpost(`${GRAPH}/${p.id}/photos`, { url: i.image_url, caption: i.message, access_token: p.token })
        : await gpost(`${GRAPH}/${p.id}/feed`, { message: i.message, ...(i.link ? { link: i.link } : {}), access_token: p.token });
      return { published: true, page: p.name, id: r.post_id || r.id };
    }
    if (name === 'do_fb_reply') {
      const r = await gpost(`${GRAPH}/${encodeURIComponent(i.comment_id)}/comments`, { message: i.message, access_token: p.token });
      return { replied: true, page: p.name, id: r.id };
    }
    if (name === 'do_ig_post') {
      if (!p.ig) throw new Error('هذه الصفحة غير مرتبطة بحساب إنستغرام تجاري.');
      const m = await gpost(`${GRAPH}/${p.ig}/media`, { image_url: i.image_url, caption: i.caption, access_token: p.token });
      const r = await gpost(`${GRAPH}/${p.ig}/media_publish`, { creation_id: m.id, access_token: p.token });
      return { published: true, instagram: p.ig_user, id: r.id };
    }
  }
  if (svc === 'stripe') {
    const accs = i.account ? c.accounts.filter(a => a.name.toLowerCase().includes(String(i.account).toLowerCase())) : c.accounts;
    const since = Math.floor(Date.now() / 1000) - lim(i.days, 7, 90) * 86400;
    const out = [];
    for (const a of accs) {
      const h = { authorization: 'Bearer ' + a.key };
      const bal = await (await fetch('https://api.stripe.com/v1/balance', { headers: h })).json();
      const ch = await (await fetch(`https://api.stripe.com/v1/charges?limit=30&created[gte]=${since}`, { headers: h })).json();
      const list = (ch.data || []).map(x => ({ date: new Date(x.created * 1000).toISOString().slice(0, 16), amount: x.amount / 100, currency: x.currency, status: x.status, refunded: x.refunded, description: x.description }));
      out.push({ account: a.name, available: (bal.available || []).map(b => `${b.amount / 100} ${b.currency}`), pending: (bal.pending || []).map(b => `${b.amount / 100} ${b.currency}`), payments: list, total_succeeded: list.filter(x => x.status === 'succeeded' && !x.refunded).reduce((s, x) => s + x.amount, 0) });
    }
    return trim(out);
  }
  if (svc === 'polar') {
    const h = { authorization: 'Bearer ' + c.token };
    const days = lim(i.days, 30, 365), since = Date.now() - days * 864e5;
    const o = await (await fetch(`https://api.polar.sh/v1/orders/?organization_id=${c.org}&limit=50&sorting=-created_at`, { headers: h })).json();
    const orders = (o.items || []).filter(x => new Date(x.created_at).getTime() >= since).map(x => ({ date: x.created_at.slice(0, 16), product: x.product && x.product.name, amount: (x.total_amount ?? x.amount ?? 0) / 100, currency: x.currency, customer: x.customer && x.customer.email ? x.customer.email.replace(/^(.).*(@.*)$/, '$1***$2') : null }));
    const s = await (await fetch(`https://api.polar.sh/v1/subscriptions/?organization_id=${c.org}&active=true&limit=1`, { headers: h })).json();
    return trim({ days, orders, orders_count: orders.length, revenue: orders.reduce((a, x) => a + x.amount, 0), active_subscriptions: s.pagination ? s.pagination.total_count : undefined });
  }
  if (svc === 'gmail') {
    const q = name === 'gmail_search' ? `&action=search&q=${encodeURIComponent(i.query || 'is:unread newer_than:2d')}&max=${lim(i.max, 10, 30)}` : `&action=calendar&days=${lim(i.days, 7, 60)}`;
    const r = await fetch(`${c.url}?key=${encodeURIComponent(c.secret)}${q}`);
    const j = await r.json().catch(() => null);
    if (!j || !j.ok) throw new Error('سكربت Gmail لم يرد.');
    return trim(j.data);
  }
  if (svc === 'apps') {
    const s = String(i.app || '').toLowerCase();
    const a = c.apps.find(x => x.name.toLowerCase() === s) || c.apps.find(x => x.name.toLowerCase().includes(s) || s.includes(x.name.toLowerCase()));
    if (!a) throw new Error('التطبيقات المربوطة: ' + c.apps.map(x => x.name).join('، '));
    const r = await fetch(a.url, { headers: { 'x-report-token': a.token || '', accept: 'application/json' } });
    const t = await r.text();
    if (!r.ok) throw new Error(`${a.name}: ${r.status}`);
    try { return trim({ app: a.name, report: JSON.parse(t) }); } catch { return { app: a.name, report: t.slice(0, 4000) }; }
  }
  throw new Error('أداة غير معروفة: ' + name);
}
