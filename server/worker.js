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
 *   ACCESS_CODES       (Secret)   اختياري: رموز يدوية مفصولة بفواصل
 *   DAILY_LIMIT                   الحد اليومي للرسائل لكل زبون (الافتراضي 100)
 *   MONTHLY_LIMIT                 الحد الشهري (الافتراضي 1500)
 *   ALLOWED_ORIGIN                رابط موقع التطبيق، مثال: https://rr5436619-gif.github.io
 *   MODELS                        النماذج المسموحة (الافتراضي: claude-haiku-5-5,claude-sonnet-5-5)
 *   MAX_TOKENS                    أقصى طول للرد (الافتراضي 4096)
 * الربط (Settings → Bindings → KV Namespace):
 *   USAGE                         مساحة KV لعدّ الاستهلاك وتخزين نتائج التحقق مؤقتاً
 */
export default {
  async fetch(req, env, ctx) {
    const cors = {
      'Access-Control-Allow-Origin': env.ALLOWED_ORIGIN || '*',
      'Access-Control-Allow-Headers': 'content-type,x-access-code',
      'Access-Control-Allow-Methods': 'POST,OPTIONS',
      'Access-Control-Expose-Headers': 'x-remaining-today,x-remaining-month',
    };
    const json = (obj, status, extra = {}) =>
      new Response(JSON.stringify(obj), { status, headers: { ...cors, ...extra, 'content-type': 'application/json' } });

    if (req.method === 'OPTIONS') return new Response(null, { headers: cors });
    if (req.method !== 'POST') return json({ error: { message: 'Not found' } }, 404);

    const code = (req.headers.get('x-access-code') || '').trim().slice(0, 100);
    if (!code) return json({ error: { type: 'auth', message: 'أدخل مفتاح الترخيص.' } }, 401);

    /* ١. التحقق من الزبون */
    const auth = await checkAccess(code, env, ctx);
    if (auth === 'revoked') return json({ error: { type: 'auth', message: 'انتهى اشتراكك أو أُلغي. جدّد الاشتراك للمتابعة.' } }, 403);
    if (auth !== 'ok') return json({ error: { type: 'auth', message: 'مفتاح الترخيص غير صحيح.' } }, 401);

    /* ٢. حد الاستهلاك */
    const id = await hash(code);
    const now = new Date();
    const day = now.toISOString().slice(0, 10), month = day.slice(0, 7);
    const dayLimit = Number(env.DAILY_LIMIT) || 100, monthLimit = Number(env.MONTHLY_LIMIT) || 1500;
    let usedDay = 0, usedMonth = 0;
    if (env.USAGE) {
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
    const models = (env.MODELS || 'claude-haiku-5-5,claude-sonnet-5-5').split(',').map(s => s.trim());
    const model = models.includes(body.model) ? body.model : models[models.length - 1];
    const maxTokens = Math.min(Number(body.max_tokens) || 2048, Number(env.MAX_TOKENS) || 4096);

    const upstream = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-api-key': env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01' },
      body: JSON.stringify({
        model,
        max_tokens: maxTokens,
        system: typeof body.system === 'string' ? body.system.slice(0, 12000) : undefined,
        messages: Array.isArray(body.messages) ? body.messages.slice(-30) : [],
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
