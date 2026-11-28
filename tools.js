/* سونه الذكي — قسم الأدوات (كل الميزات في مكان واحد) */
(() => {
const S = window.Sonne; if (!S) return;
const { esc, toast } = S;
const st = S.store, MOD = S.CONFIG.MODELS;
st.biz = st.biz || {}; st.invNo = st.invNo || 0;
if (!Array.isArray(st.invoices)) st.invoices = [];
if (!Array.isArray(st.reminders)) st.reminders = [];
const $ = s => document.querySelector(s);
const today = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const deDate = iso => { const [y, m, d] = String(iso).split('-'); return d && m ? `${d}.${m}.${y}` : iso; };
const eur = n => (Math.round((+n || 0) * 100) / 100).toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €';
const num = v => { const n = parseFloat(String(v).replace(',', '.')); return isFinite(n) ? n : 0; };

/* ---------- الشكل ---------- */
document.head.insertAdjacentHTML('beforeend', `<style>
#tools{position:fixed;inset:0;background:var(--bg);z-index:30;display:none;flex-direction:column;padding-top:env(safe-area-inset-top);padding-bottom:env(safe-area-inset-bottom)}
#tools.on{display:flex}
.tbar{display:flex;align-items:center;gap:8px;padding:8px 12px;border-bottom:1px solid var(--line)}
.tbar h2{margin:0;font-size:18px;flex:1}
.tbar button{font-size:22px}
.tbody{flex:1;overflow-y:auto;padding:16px max(4vw,14px) 48px}
.tin{max-width:720px;margin:0 auto;display:flex;flex-direction:column;gap:12px}
.tgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,150px),1fr));gap:10px}
.tile{background:var(--card);border:1px solid var(--line);border-radius:16px;padding:14px;text-align:start;min-height:110px;display:flex;flex-direction:column;gap:6px;align-items:flex-start}
.tile:hover{border-color:var(--sun)}
.tile i{font-style:normal;min-width:38px;height:38px;padding:0 6px;border-radius:11px;background:var(--sun);color:#1d1a16;display:grid;place-items:center;font-weight:700;font-size:17px}
.tile b{font-size:16px;line-height:1.3}.tile span{font-size:13px;color:var(--mute);line-height:1.4}
.tin label.l{font-size:14px;font-weight:500;display:block;margin-bottom:4px}
.tin input:not([type=checkbox]),.tin select,.tin textarea{width:100%;padding:12px;border:1.5px solid var(--line);border-radius:12px;background:var(--card);font-size:16px}
.tin textarea{min-height:100px;resize:vertical}
.tin textarea[dir=ltr]{text-align:left;font-size:15px;line-height:1.5;min-height:260px}
.primary{background:var(--sun);color:#1d1a16;font-weight:700;min-height:52px;border-radius:14px;font-size:17px;width:100%}
.primary:disabled{opacity:.55}
.sec2{border:1px solid var(--line);padding:0 14px;border-radius:12px;font-size:15px}
.card{background:var(--card);border:1px solid var(--line);border-radius:16px;padding:14px 16px}
.card h3{margin:0 0 6px;font-size:16px}
.card p{margin:0 0 6px}
.badge{display:inline-block;padding:2px 10px;border-radius:999px;font-size:13px;background:var(--sun2)}
.badge.hi{background:var(--acc);color:#fff}
.hint{color:var(--mute);font-size:14px;margin:0}
.rowb{display:flex;gap:8px;flex-wrap:wrap}
.two{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:8px}
.pick{display:flex;align-items:center;justify-content:center;text-align:center;gap:8px;border:2px dashed var(--line);border-radius:16px;min-height:96px;cursor:pointer;font-weight:500;padding:12px}
.pick:hover{border-color:var(--sun)}
.withmic{position:relative}.withmic textarea{padding-inline-end:52px}
.withmic .mic{position:absolute;inset-inline-end:6px;top:6px;font-size:18px}
.mic.live{background:var(--acc);color:#fff}
.item2{display:grid;grid-template-columns:minmax(0,1fr) 70px 96px 40px;gap:6px;align-items:center}
.item2 input{padding:9px!important}
.tot{display:flex;justify-content:space-between;font-size:15px;padding:2px 0}
.tot.b{font-weight:700;font-size:18px;border-top:1px solid var(--line);padding-top:8px;margin-top:4px}
.res{font-size:clamp(26px,7vw,36px);font-weight:700;line-height:1.1}
.big{font-size:clamp(22px,6vw,30px);line-height:1.4;font-weight:600}
.callbtn{width:min(210px,58vw);aspect-ratio:1;border-radius:50%;background:var(--sun);color:#1d1a16;font-size:20px;font-weight:700;margin:12px auto;display:grid;place-items:center;box-shadow:0 12px 40px rgba(255,196,46,.45)}
.callbtn.live{background:var(--acc);color:#fff;animation:sp 1.6s infinite}
@keyframes sp{50%{transform:scale(1.04)}}
.state{text-align:center;color:var(--mute);min-height:1.6em}
.log{display:flex;flex-direction:column;gap:8px}
.log div{padding:8px 12px;border-radius:14px;max-width:88%}
.log .u{align-self:flex-start;background:var(--me)}.log .a{align-self:flex-end;background:var(--card);border:1px solid var(--line)}
.trbtns{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:10px}
.trbtns button{min-height:110px;border-radius:18px;font-weight:700;font-size:17px;line-height:1.4}
.trbtns .ar{background:var(--sun);color:#1d1a16}.trbtns .de{background:#1d1a16;color:#fff}
.trbtns button.live{background:var(--acc);color:#fff}
.tstrip{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,150px),1fr));gap:8px;margin:0 0 14px;text-align:start}
.tstrip button{background:var(--sun2);border-radius:14px;padding:10px 12px;text-align:start;font-weight:600;font-size:15px}
#printArea{display:none}
@media print{
 html,body{height:auto!important;overflow:visible!important;background:#fff!important;padding:0!important}
 body>*:not(#printArea){display:none!important}
 #printArea{display:block!important}
 @page{size:A4;margin:18mm 18mm 16mm 22mm}
}
.doc{direction:ltr;text-align:left;font:11pt/1.45 Arial,Helvetica,sans-serif;color:#000;background:#fff}
.doc .lt{white-space:pre-wrap}
.doc table{width:100%;border-collapse:collapse;margin:14px 0}
.doc th,.doc td{border-bottom:1px solid #bbb;padding:6px 4px;text-align:left;vertical-align:top}
.doc td.n,.doc th.n{text-align:right;white-space:nowrap}
.doc .hd{display:flex;justify-content:space-between;gap:20px;margin-bottom:28px}
.doc .small{font-size:8.5pt;color:#333}
.doc h1{font-size:18pt;margin:0 0 8px}
</style>`);

/* ---------- اللوحة ---------- */
const panel = document.createElement('section');
panel.id = 'tools';
panel.innerHTML = `<div class="tbar"><button id="tBack" aria-label="رجوع">→</button><h2 id="tTitle">الأدوات</h2></div><div class="tbody" id="tBody"></div>`;
document.body.appendChild(panel);
const pa = document.createElement('div'); pa.id = 'printArea'; document.body.appendChild(pa);
const body = $('#tBody');
let current = null, cleanup = [];
const runCleanup = () => { cleanup.forEach(f => { try { f(); } catch (e) {} }); cleanup = []; try { speechSynthesis.cancel(); } catch (e) {} };

const TOOLS = [
 { id: 'letter', i: '✉', n: 'صوّر الرسالة', d: 'اشرح أي رسالة ألمانية واكتب الرد', run: letter },
 { id: 'forms', i: '§', n: 'نماذج رسمية', d: 'Widerspruch، Kündigung، Mahnung…', run: forms },
 { id: 'invoice', i: '€', n: 'فاتورة بالصوت', d: 'قل الطلب واحصل على فاتورة PDF', run: invoice },
 { id: 'calc', i: '%', n: 'حاسبة الربح', d: 'الربح والضريبة والسعر المناسب', run: calc },
 { id: 'post', i: '#', n: 'منشور من صورة', d: 'صوّر المنتج واحصل على منشور', run: post },
 { id: 'call', i: '☏', n: 'مكالمة صوتية', d: 'تكلّم وسونه يرد بصوته', run: call },
 { id: 'live', i: 'ع⇄D', n: 'مترجم المحادثة', d: 'عربي ⇄ ألماني وجهاً لوجه', run: live },
 { id: 'reminders', i: '!', n: 'مواعيدي', d: 'المواعيد النهائية للرسائل', run: reminders },
 { id: 'biz', i: 'i', n: 'بياناتي التجارية', d: 'تُستعمل في الفواتير والرسائل', run: biz },
 { id: 'connect', i: '⇄', n: 'الربط', d: 'فيسبوك، إنستغرام، Stripe، Polar، Gmail، تطبيقاتي', run: connect, owner: true },
];

function openPanel() {
 if (!panel.classList.contains('on')) { panel.classList.add('on'); try { history.pushState({ sonneTools: 1 }, ''); } catch (e) {} }
}
function hub() {
 runCleanup(); current = null;
 $('#tTitle').textContent = 'الأدوات';
 const soon = st.reminders.filter(r => daysLeft(r.date) >= 0 && daysLeft(r.date) <= 7).length;
 body.innerHTML = `<div class="tin"><div class="tgrid">${TOOLS.filter(t => !t.owner || st.owner).map(t => `<button class="tile" data-open="${t.id}"><i>${esc(t.i)}</i><b>${esc(t.n)}</b><span>${esc(t.d)}${t.id === 'reminders' && soon ? ` — <b style="color:var(--acc)">${soon} قريب</b>` : ''}</span></button>`).join('')}</div>
 <p class="hint">كل البيانات تبقى على جهازك. الأدوات التي تستعمل الذكاء الاصطناعي تحتاج إنترنت.</p></div>`;
 body.scrollTop = 0;
}
function openTool(id) {
 const t = TOOLS.find(x => x.id === id); if (!t) return;
 openPanel(); runCleanup(); current = id;
 $('#tTitle').textContent = t.n;
 body.innerHTML = '<div class="tin" id="tIn"></div>'; body.scrollTop = 0;
 t.run($('#tIn'));
}
function closePanel() { runCleanup(); panel.classList.remove('on'); current = null; S.render(); }
$('#tBack').addEventListener('click', () => { if (current) hub(); else history.back(); });
window.addEventListener('popstate', () => { if (panel.classList.contains('on')) closePanel(); });
document.addEventListener('click', e => {
 const o = e.target.closest('[data-tool]'); if (o) { e.preventDefault(); if (o.dataset.tool === 'hub') { openPanel(); hub(); } else openTool(o.dataset.tool); return; }
 const b = e.target.closest('[data-open]'); if (b) openTool(b.dataset.open);
});
S.openTools = () => { openPanel(); hub(); };

/* ---------- أدوات مساعدة ---------- */
async function ai(prompt, { images = [], docs = [], system, model = MOD.default, max = 3000, onText } = {}) {
 if (!S.hasAuth()) { S.showWelcome(); throw new Error('auth'); }
 const content = [
  ...docs.map(x => ({ type: 'document', source: { type: 'base64', media_type: 'application/pdf', data: x.data } })),
  ...images.map(x => ({ type: 'image', source: { type: 'base64', media_type: x.type, data: x.data } })),
  { type: 'text', text: prompt }];
 const r = await S.callAI([{ role: 'user', content }], onText || (() => {}), undefined, { system: system || 'أنت «سونه الذكي»، مساعد دقيق وصادق. أجب بالعربية الفصحى المبسطة.', model, max });
 return r.text;
}
function parseJSON(t) { const m = String(t).match(/\{[\s\S]*\}/); if (!m) throw new Error('json'); return JSON.parse(m[0]); }
function aiError(e) { if (e && e.message === 'auth') return; toast(e && e.status ? 'تعذّر الاتصال بالذكاء الاصطناعي، أعد المحاولة' : 'لم أفهم النتيجة، أعد المحاولة'); }
function fileToB64(f) { return new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1]); r.onerror = no; r.readAsDataURL(f); }); }
async function readFiles(files) {
 const imgs = [], docs = [];
 for (const f of files) {
  try {
   if (f.type === 'application/pdf') { if (f.size > 15e6) { toast('ملف PDF كبير جداً'); continue; } docs.push({ name: f.name, data: await fileToB64(f) }); }
   else if (f.type.startsWith('image/')) imgs.push(await S.shrink(f));
  } catch (e) { toast('تعذّر قراءة ' + f.name); }
 }
 return { imgs, docs };
}
function busy(btn, on, label) { btn.disabled = on; btn.textContent = on ? 'لحظة… سونه يعمل' : label; }
function printHTML(html) { pa.innerHTML = html; setTimeout(() => { try { window.print(); } catch (e) { toast('الطباعة غير متاحة هنا'); } }, 60); }
function download(name, text, type) {
 const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name;
 document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
}
function icsFor(title, date, desc) {
 const [y, m, d] = date.split('-').map(Number);
 const s = date.replace(/-/g, ''), e = new Date(Date.UTC(y, m - 1, d + 1)).toISOString().slice(0, 10).replace(/-/g, '');
 const f = x => String(x || '').replace(/[\\,;]/g, c => '\\' + c).replace(/\n/g, '\\n');
 const stamp = new Date().toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z';
 const alarm = t => ['BEGIN:VALARM', 'TRIGGER:' + t, 'ACTION:DISPLAY', 'DESCRIPTION:' + f(title), 'END:VALARM'];
 return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Sonne AI//AR', 'BEGIN:VEVENT', 'UID:' + Date.now() + '@sonne-ai', 'DTSTAMP:' + stamp,
  'DTSTART;VALUE=DATE:' + s, 'DTEND;VALUE=DATE:' + e, 'SUMMARY:' + f(title), 'DESCRIPTION:' + f(desc), ...alarm('-P3D'), ...alarm('-P1D'), 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
}
function daysLeft(iso) { const [y, m, d] = String(iso).split('-').map(Number); if (!y) return NaN; const t = new Date(); return Math.round((Date.UTC(y, m - 1, d) - Date.UTC(t.getFullYear(), t.getMonth(), t.getDate())) / 864e5); }
function addReminder(r) { if (!/^\d{4}-\d{2}-\d{2}$/.test(r.date || '')) return false; if (!st.reminders.some(x => x.date === r.date && x.title === r.title)) { st.reminders.push({ ...r, at: Date.now() }); S.save(); } return true; }
function senderBlock() {
 const b = st.biz;
 const lines = [b.company || b.name, b.company && b.name ? b.name : '', b.address, b.phone ? 'Tel.: ' + b.phone : '', b.email].filter(Boolean);
 return lines.join('\n');
}
const plain = t => String(t).replace(/\*\*(.+?)\*\*/g, '$1').replace(/^#{1,4}\s+/gm, '');
function letterDoc(text) { return `<div class="doc"><div class="lt">${esc(text)}</div></div>`; }

/* الميكروفون */
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
function listen(lang, onPartial) {
 return new Promise((ok, no) => {
  if (!SR) return no({ error: 'nosr' });
  const r = new SR(); r.lang = lang; r.interimResults = !!onPartial; r.continuous = false;
  let fin = '';
  r.onresult = e => { let tmp = ''; fin = ''; for (const x of e.results) { if (x.isFinal) fin += x[0].transcript; else tmp += x[0].transcript; } onPartial && onPartial(fin + tmp); };
  r.onerror = e => no(e); r.onend = () => ok(fin.trim());
  cleanup.push(() => { try { r.abort(); } catch (e) {} });
  try { r.start(); } catch (e) { no(e); }
 });
}
function speak(text, lang) {
 return new Promise(ok => {
  if (!('speechSynthesis' in window)) return ok();
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(String(text).replace(/[*#`_>]/g, '')); u.lang = lang; u.rate = 1.05;
  u.onend = ok; u.onerror = ok; speechSynthesis.speak(u);
 });
}
const micHTML = (id, lang = 'ar-SA') => SR ? `<button class="ic mic" data-mic="${id}" data-lang="${lang}" aria-label="تحدّث">🎙</button>` : '';
body.addEventListener('click', e => {
 const b = e.target.closest('[data-mic]'); if (!b) return;
 const ta = document.getElementById(b.dataset.mic); if (!ta) return;
 if (b.classList.contains('live')) { runCleanup(); b.classList.remove('live'); return; }
 const base = ta.value; b.classList.add('live');
 listen(b.dataset.lang, t => { ta.value = (base ? base + ' ' : '') + t; })
  .then(t => { if (t) ta.value = (base ? base + ' ' : '') + t; })
  .catch(err => { if (err && err.error === 'not-allowed') toast('اسمح للتطبيق باستعمال الميكروفون'); else if (err && err.error !== 'aborted' && err.error !== 'no-speech') toast('تعذّر تشغيل الميكروفون'); })
  .finally(() => b.classList.remove('live'));
});
function pickFiles(box, accept, label, onChange) {
 box.innerHTML = `<label class="pick">${esc(label)}<input type="file" accept="${accept}" multiple hidden></label><div class="hint" data-names></div>`;
 const inp = box.querySelector('input'), names = box.querySelector('[data-names]');
 let files = [];
 inp.addEventListener('change', () => { files = [...files, ...inp.files].slice(0, 5); inp.value = ''; names.textContent = files.length ? 'تم اختيار: ' + files.map(f => f.name || 'صورة').join('، ') : ''; onChange && onChange(files); });
 return { get: () => files, clear: () => { files = []; names.textContent = ''; } };
}

/* ========== ١. صوّر الرسالة ========== */
function letter(el) {
 el.innerHTML = `<p class="hint">صوّر الرسالة (حتى 5 صفحات) أو ارفع ملف PDF، أو الصق نصها. سونه يشرحها بالعربية ويكتب الرد بالألمانية.</p>
 <div id="lPick"></div>
 <textarea id="lText" placeholder="أو الصق نص الرسالة هنا (اختياري)"></textarea>
 <button class="primary" id="lGo">اشرح الرسالة</button>
 <div id="lOut" class="tin" style="gap:10px"></div>
 <p class="hint">سونه ليس محامياً، ولا يقدّم استشارة قانونية. في الأمور المهمة راجع محامياً أو مركز استشارة.</p>`;
 const files = pickFiles($('#lPick'), 'image/*,application/pdf', 'اضغط لتصوير الرسالة أو اختيار صور / PDF');
 $('#lGo').addEventListener('click', async () => {
  const btn = $('#lGo'), text = $('#lText').value.trim(), fl = files.get();
  if (!fl.length && !text) return toast('صوّر الرسالة أو الصق نصها أولاً');
  busy(btn, true, 'اشرح الرسالة');
  try {
   const { imgs, docs } = await readFiles(fl);
   const prompt = `أنت مساعد يشرح الرسائل الرسمية الألمانية لشخص عربي يعيش في ألمانيا. لست محامياً.
اقرأ الرسالة المرفقة${text ? ' والنص التالي:\n' + text : ''}
تاريخ اليوم: ${today()}.
بيانات المستخدم لكتابة الرد (قد تكون فارغة):\n${senderBlock() || '(غير متوفرة — اترك أسطراً فارغة للاسم والعنوان)'}

أجب بـ JSON فقط بهذا الشكل بالضبط:
{"sender":"الجهة المرسلة","reference":"رقم الملف أو Aktenzeichen أو Kundennummer أو فارغ","subject_ar":"عنوان قصير بالعربية","summary_ar":"شرح بسيط واضح من 3 إلى 5 جمل","deadline":"YYYY-MM-DD أو null","deadline_ar":"ما المطلوب قبل هذا التاريخ أو فارغ","amount":"المبلغ المطلوب مع العملة أو فارغ","actions_ar":["خطوة عملية"],"urgency":"عالية أو متوسطة أو منخفضة","needs_expert":"نص قصير إذا كان الأفضل مراجعة محامٍ أو مستشار، أو فارغ","reply_de":"رسالة رد رسمية كاملة بالألمانية بصيغة DIN 5008 (المرسِل، الجهة، التاريخ، Betreff مع رقم الملف، النص، Mit freundlichen Grüßen، مكان التوقيع)، أو فارغ إذا لا يلزم رد","reply_ar":"معنى الرد بالعربية في جملتين"}`;
   const out = await ai(prompt, { images: imgs, docs, model: MOD.default, max: 3500, system: 'أجب بـ JSON صالح فقط بدون أي نص قبله أو بعده.' });
   const j = parseJSON(out);
   showLetter(j);
  } catch (e) { aiError(e); }
  busy(btn, false, 'اشرح الرسالة');
 });
 function showLetter(j) {
  const urg = String(j.urgency || '');
  const dl = j.deadline && /^\d{4}-\d{2}-\d{2}$/.test(j.deadline) ? j.deadline : '';
  const left = dl ? daysLeft(dl) : NaN;
  const o = $('#lOut');
  o.innerHTML = `<div class="card"><div class="rowb" style="justify-content:space-between;align-items:center"><h3>${esc(j.subject_ar || 'الرسالة')}</h3><span class="badge${urg.includes('عالية') ? ' hi' : ''}">الأهمية: ${esc(urg || '—')}</span></div>
   <p class="hint">${esc(j.sender || '')}${j.reference ? ' — ' + esc(j.reference) : ''}</p><p>${esc(j.summary_ar || '')}</p>${j.amount ? `<p><b>المبلغ:</b> ${esc(j.amount)}</p>` : ''}</div>
  ${dl ? `<div class="card"><h3>الموعد النهائي: ${esc(deDate(dl))} ${isFinite(left) ? `<span class="badge${left <= 7 ? ' hi' : ''}">${left < 0 ? 'انتهى' : left === 0 ? 'اليوم' : 'بعد ' + left + ' يوم'}</span>` : ''}</h3><p>${esc(j.deadline_ar || '')}</p>
   <div class="rowb"><button class="sec2" id="lIcs">أضف إلى تقويم الهاتف</button></div></div>` : ''}
  ${(j.actions_ar || []).length ? `<div class="card"><h3>ماذا تفعل؟</h3><ol style="margin:0;padding-inline-start:1.3em">${j.actions_ar.map(a => `<li>${esc(a)}</li>`).join('')}</ol></div>` : ''}
  ${j.needs_expert ? `<div class="card" style="border-color:var(--acc)"><h3>تنبيه</h3><p>${esc(j.needs_expert)}</p></div>` : ''}
  ${j.reply_de ? `<div class="card"><h3>الرد المقترح بالألمانية</h3><p class="hint">${esc(j.reply_ar || '')} — يمكنك تعديل النص قبل الطباعة.</p></div>
   <textarea id="lReply" dir="ltr">${esc(plain(j.reply_de))}</textarea>
   <div class="two"><button class="sec2" id="lCopy">نسخ الرد</button><button class="sec2" id="lPrint">طباعة / حفظ PDF</button></div>` : ''}`;
  if (dl) {
   addReminder({ date: dl, title: (j.sender ? j.sender + ': ' : '') + (j.subject_ar || 'موعد نهائي'), note: j.deadline_ar || '', ref: j.reference || '' });
   toast('حُفظ الموعد في «مواعيدي»');
   $('#lIcs').addEventListener('click', () => download('frist-' + dl + '.ics', icsFor('Frist: ' + (j.sender || '') + ' ' + (j.reference || ''), dl, (j.subject_ar || '') + '\n' + (j.deadline_ar || '')), 'text/calendar'));
  }
  if (j.reply_de) {
   $('#lCopy').addEventListener('click', () => S.copy($('#lReply').value));
   $('#lPrint').addEventListener('click', () => printHTML(letterDoc($('#lReply').value)));
  }
  o.scrollIntoView({ behavior: 'smooth', block: 'start' });
 }
}

/* ========== ٢. نماذج رسمية ========== */
const FORMS = [
 ['widerspruch', 'Widerspruch — اعتراض على قرار (Bescheid)'],
 ['kuendigung', 'Kündigung — إلغاء عقد'],
 ['mahnung', 'Mahnung — مطالبة زبون بالدفع'],
 ['raten', 'Ratenzahlung — طلب تقسيط'],
 ['frist', 'Fristverlängerung — طلب تمديد مهلة'],
 ['akteneinsicht', 'Akteneinsicht — طلب الاطلاع على الملف'],
 ['frei', 'رسالة رسمية حرّة'],
];
function forms(el) {
 el.innerHTML = `<div><label class="l" for="fType">نوع الرسالة</label><select id="fType">${FORMS.map(f => `<option value="${f[0]}">${esc(f[1])}</option>`).join('')}</select></div>
 <div><label class="l" for="fTo">إلى (الجهة وعنوانها)</label><textarea id="fTo" style="min-height:70px" placeholder="مثال: Jobcenter Berlin Lichtenberg, Gotlindestr. 93, 10365 Berlin"></textarea></div>
 <div class="two"><div><label class="l" for="fRef">رقم الملف / العميل</label><input id="fRef" dir="ltr"></div><div><label class="l" for="fDate">تاريخ القرار أو العقد</label><input id="fDate" type="date"></div></div>
 <div><label class="l" for="fWhat">التفاصيل بالعربية — ماذا تريد أن تقول؟</label><div class="withmic"><textarea id="fWhat" placeholder="اكتب أو تكلّم بالعربية، سونه يكتبها بالألمانية الرسمية"></textarea>${micHTML('fWhat')}</div></div>
 <button class="primary" id="fGo">اكتب الرسالة</button>
 <div id="fOut" class="tin" style="gap:10px"></div>
 ${st.biz.name ? '' : '<p class="hint">لتظهر بياناتك تلقائياً في الرسالة، املأ «بياناتي التجارية».</p>'}`;
 $('#fGo').addEventListener('click', async () => {
  const btn = $('#fGo'), type = $('#fType'), what = $('#fWhat').value.trim();
  if (!what && type.value === 'frei') return toast('اكتب ماذا تريد في الرسالة');
  busy(btn, true, 'اكتب الرسالة');
  try {
   const prompt = `اكتب رسالة رسمية كاملة بالألمانية الصحيحة بصيغة DIN 5008.
النوع: ${type.options[type.selectedIndex].text}
المرسِل:\n${senderBlock() || '[Vorname Nachname]\n[Straße Nr.]\n[PLZ Ort]'}
المرسَل إليه:\n${$('#fTo').value.trim() || '[Empfänger]'}
رقم الملف: ${$('#fRef').value.trim() || '—'}
تاريخ القرار/العقد: ${$('#fDate').value ? deDate($('#fDate').value) : '—'}
المكان والتاريخ: Berlin, ${deDate(today())}
ما يريده المستخدم (بالعربية): ${what || 'الصيغة المعتادة لهذا النوع'}
قواعد: نص عادي بدون أي تنسيق Markdown أو نجوم. اكتب نص الرسالة فقط جاهزاً للطباعة، مع Betreff، وفي نهايتها Mit freundlichen Grüßen وسطر للتوقيع. في الاعتراض اذكر أن الاعتراض يُقدَّم ضمن المهلة واطلب تأكيد الاستلام. في المطالبة حدّد مهلة دفع 14 يوماً. لا تخترع وقائع لم يذكرها المستخدم.
بعد الرسالة اكتب سطراً فيه فقط: ===AR===
ثم شرحاً بالعربية في 3 جمل لما تقوله الرسالة، ونصيحة واحدة (مثلاً: أرسلها بالبريد المسجّل Einschreiben).`;
   const out = await ai(prompt, { model: MOD.default, max: 3000, system: 'أنت كاتب مراسلات رسمية خبير في ألمانيا. لست محامياً.' });
   const [de, ar] = out.split('===AR===');
   $('#fOut').innerHTML = `<textarea id="fLetter" dir="ltr">${esc(plain(de.trim()))}</textarea>
    ${ar ? `<div class="card"><h3>الشرح</h3><p>${esc(ar.trim())}</p></div>` : ''}
    <div class="two"><button class="sec2" id="fCopy">نسخ</button><button class="sec2" id="fPrint">طباعة / حفظ PDF</button></div>`;
   $('#fCopy').addEventListener('click', () => S.copy($('#fLetter').value));
   $('#fPrint').addEventListener('click', () => printHTML(letterDoc($('#fLetter').value)));
   $('#fOut').scrollIntoView({ behavior: 'smooth' });
  } catch (e) { aiError(e); }
  busy(btn, false, 'اكتب الرسالة');
 });
}

/* ========== ٣. فاتورة بالصوت ========== */
function invoice(el) {
 const b = st.biz;
 if (!b.name || !b.address) {
  el.innerHTML = `<div class="card"><h3>أولاً: بياناتك التجارية</h3><p>الفاتورة في ألمانيا يجب أن تحتوي على اسمك وعنوانك ورقمك الضريبي. أدخلها مرة واحدة فقط.</p></div><button class="primary" data-open="biz">أدخل بياناتي</button>`;
  return;
 }
 const rate0 = b.klein ? 0 : 19;
 el.innerHTML = `<div><label class="l" for="iSay">قل أو اكتب الطلب</label><div class="withmic"><textarea id="iSay" placeholder="مثال: فاتورة لمحل الشام في نويروبين، عشر كراتين شاي بخمسة وعشرين يورو، وخمس علب حلاوة بثمانية"></textarea>${micHTML('iSay')}</div></div>
 <div class="two"><div><label class="l" for="iRate">الضريبة</label><select id="iRate"><option value="19">19٪</option><option value="7">7٪ (مواد غذائية)</option><option value="0">بدون (Kleinunternehmer)</option></select></div>
 <div><label class="l" for="iGross">الأسعار المذكورة</label><select id="iGross"><option value="0">صافية (Netto)</option><option value="1">شاملة الضريبة (Brutto)</option></select></div></div>
 <button class="primary" id="iGo">جهّز الفاتورة</button>
 <div id="iEdit" class="tin" style="gap:10px"></div>
 <details class="card"><summary style="cursor:pointer;font-weight:600;min-height:32px">فواتيري السابقة (${st.invoices.length})</summary><div id="iOld" style="margin-top:8px"></div></details>
 <p class="hint">من 2027/2028 تصير الفاتورة الإلكترونية (E-Rechnung) إلزامية بين الشركات تدريجياً. اسأل مستشارك الضريبي متى تلزمك. احفظ كل فاتورة PDF لمدة 8 سنوات.</p>`;
 $('#iRate').value = String(rate0);
 const draft = { customer: '', address: '', items: [] };
 renderOld();
 $('#iGo').addEventListener('click', async () => {
  const btn = $('#iGo'), say = $('#iSay').value.trim();
  if (!say) { draft.items = [{ name: '', qty: 1, price: 0 }]; return renderEdit(); }
  busy(btn, true, 'جهّز الفاتورة');
  try {
   const out = await ai(`استخرج بيانات فاتورة من هذا الطلب (قد يكون بالعربية العامية):\n"${say}"\nأجب بـ JSON فقط: {"customer":"اسم الزبون","address":"عنوانه أو مدينته إن ذُكرت، أو فارغ","items":[{"name":"اسم المنتج بالألمانية مع العربية بين قوسين إن أمكن","qty":رقم,"price":سعر الوحدة رقم}]}. الأرقام المكتوبة بالكلمات حوّلها إلى أرقام.`, { model: MOD.quick, max: 800, system: 'أجب بـ JSON صالح فقط.' });
   const j = parseJSON(out);
   draft.customer = j.customer || ''; draft.address = j.address || '';
   draft.items = (j.items || []).map(x => ({ name: String(x.name || ''), qty: num(x.qty) || 1, price: num(x.price) }));
   if (!draft.items.length) draft.items = [{ name: '', qty: 1, price: 0 }];
   renderEdit();
  } catch (e) { aiError(e); }
  busy(btn, false, 'جهّز الفاتورة');
 });
 function totals() {
  const r = num($('#iRate').value) / 100, gross = $('#iGross').value === '1';
  let net = 0; draft.items.forEach(it => { const line = it.qty * it.price; net += gross ? line / (1 + r) : line; });
  return { r, gross, net, vat: net * r, total: net * (1 + r) };
 }
 function renderEdit() {
  const e = $('#iEdit');
  e.innerHTML = `<div class="card"><h3>راجع الفاتورة</h3>
   <label class="l" for="iCust">الزبون</label><input id="iCust" value="${esc(draft.customer)}">
   <label class="l" for="iAddr" style="margin-top:8px">عنوان الزبون</label><textarea id="iAddr" style="min-height:64px">${esc(draft.address)}</textarea></div>
   <div class="item2 hint"><span>المنتج</span><span>الكمية</span><span>سعر الوحدة</span><span></span></div>
   ${draft.items.map((it, i) => `<div class="item2"><input data-k="name" data-i="${i}" value="${esc(it.name)}" aria-label="المنتج"><input data-k="qty" data-i="${i}" inputmode="decimal" value="${it.qty}" aria-label="الكمية"><input data-k="price" data-i="${i}" inputmode="decimal" value="${it.price}" aria-label="السعر"><button class="x" data-rmi="${i}" aria-label="حذف">×</button></div>`).join('')}
   <button class="sec2" id="iAdd">+ منتج</button>
   <div class="card" id="iTot"></div>
   <button class="primary" id="iMake">أنشئ الفاتورة (PDF)</button>`;
  showTot();
  e.querySelectorAll('[data-k]').forEach(inp => inp.addEventListener('input', () => { const it = draft.items[+inp.dataset.i]; it[inp.dataset.k] = inp.dataset.k === 'name' ? inp.value : num(inp.value); showTot(); }));
  e.querySelectorAll('[data-rmi]').forEach(x => x.addEventListener('click', () => { draft.items.splice(+x.dataset.rmi, 1); if (!draft.items.length) draft.items.push({ name: '', qty: 1, price: 0 }); renderEdit(); }));
  $('#iAdd').addEventListener('click', () => { draft.items.push({ name: '', qty: 1, price: 0 }); renderEdit(); });
  $('#iCust').addEventListener('input', ev => draft.customer = ev.target.value);
  $('#iAddr').addEventListener('input', ev => draft.address = ev.target.value);
  $('#iMake').addEventListener('click', make);
  e.scrollIntoView({ behavior: 'smooth' });
 }
 function showTot() {
  const t = totals();
  $('#iTot').innerHTML = `<div class="tot"><span>الصافي</span><span>${eur(t.net)}</span></div><div class="tot"><span>الضريبة ${Math.round(t.r * 100)}٪</span><span>${eur(t.vat)}</span></div><div class="tot b"><span>المجموع</span><span>${eur(t.total)}</span></div>`;
 }
 $('#iRate').addEventListener('change', () => { if ($('#iTot')) showTot(); });
 $('#iGross').addEventListener('change', () => { if ($('#iTot')) showTot(); });
 function make() {
  const items = draft.items.filter(it => it.name.trim() && it.qty);
  if (!draft.customer.trim()) return toast('اكتب اسم الزبون');
  if (!items.length) return toast('أضف منتجاً واحداً على الأقل');
  const t = totals();
  st.invNo++;
  const inv = { no: new Date().getFullYear() + '-' + String(st.invNo).padStart(3, '0'), date: today(), customer: draft.customer.trim(), address: draft.address.trim(), rate: Math.round(t.r * 100), gross: t.gross, items: items.map(x => ({ ...x })) };
  st.invoices.unshift(inv); st.invoices = st.invoices.slice(0, 300); S.save();
  printHTML(invoiceDoc(inv)); renderOld(); toast('الفاتورة ' + inv.no + ' جاهزة — اختر «حفظ كـ PDF»');
 }
 function renderOld() {
  const o = $('#iOld'); if (!o) return;
  o.innerHTML = st.invoices.length ? st.invoices.slice(0, 50).map((v, i) => `<div class="rowb" style="justify-content:space-between;align-items:center;border-bottom:1px solid var(--line);padding:6px 0"><span>${esc(v.no)} — ${esc(v.customer)} <span class="hint">${esc(deDate(v.date))}</span></span><button class="sec2" data-reprint="${i}">طباعة</button></div>`).join('') : '<p class="hint">لا توجد فواتير بعد.</p>';
  o.querySelectorAll('[data-reprint]').forEach(x => x.addEventListener('click', () => printHTML(invoiceDoc(st.invoices[+x.dataset.reprint]))));
 }
}
function invoiceDoc(inv) {
 const b = st.biz, r = inv.rate / 100;
 let net = 0;
 const rows = inv.items.map((it, i) => { const unitNet = inv.gross ? it.price / (1 + r) : it.price; const line = unitNet * it.qty; net += line; return `<tr><td>${i + 1}</td><td>${esc(it.name)}</td><td class="n">${esc(String(it.qty))}</td><td class="n">${eur(unitNet)}</td><td class="n">${eur(line)}</td></tr>`; }).join('');
 const vat = net * r, total = net + vat, days = +b.days || 14;
 const due = (() => { const d = new Date(); d.setDate(d.getDate() + days); return d.toLocaleDateString('de-DE'); })();
 return `<div class="doc">
 <div class="hd"><div class="small">${esc([b.company || b.name, b.address].filter(Boolean).join(' · ').replace(/\n/g, ', '))}<br><br><span style="font-size:11pt;color:#000;white-space:pre-wrap">${esc(inv.customer + (inv.address ? '\n' + inv.address : ''))}</span></div>
 <div style="text-align:right;white-space:pre-wrap"><b>${esc(b.company || b.name)}</b>\n${esc((b.company ? b.name + '\n' : '') + (b.address || ''))}${b.phone ? '\nTel.: ' + esc(b.phone) : ''}${b.email ? '\n' + esc(b.email) : ''}</div></div>
 <h1>Rechnung</h1>
 <table style="width:auto;margin:0 0 6px"><tr><td style="border:0;padding:1px 16px 1px 0">Rechnungsnummer:</td><td style="border:0;padding:1px 0"><b>${esc(inv.no)}</b></td></tr>
 <tr><td style="border:0;padding:1px 16px 1px 0">Rechnungsdatum:</td><td style="border:0;padding:1px 0">${esc(deDate(inv.date))}</td></tr>
 <tr><td style="border:0;padding:1px 16px 1px 0">Leistungsdatum:</td><td style="border:0;padding:1px 0">${esc(deDate(inv.date))}</td></tr></table>
 <table><thead><tr><th>Pos.</th><th>Bezeichnung</th><th class="n">Menge</th><th class="n">Einzelpreis</th><th class="n">Gesamt</th></tr></thead><tbody>${rows}</tbody></table>
 <table style="width:55%;margin-left:auto"><tr><td>Nettobetrag</td><td class="n">${eur(net)}</td></tr>
 ${inv.rate ? `<tr><td>zzgl. ${inv.rate} % USt.</td><td class="n">${eur(vat)}</td></tr>` : ''}
 <tr><td><b>Rechnungsbetrag</b></td><td class="n"><b>${eur(total)}</b></td></tr></table>
 ${inv.rate ? '' : '<p>Gemäß § 19 UStG wird keine Umsatzsteuer berechnet (Kleinunternehmerregelung).</p>'}
 <p>Bitte überweisen Sie den Rechnungsbetrag bis zum ${esc(due)}${b.iban ? ' auf das unten genannte Konto' : ''} unter Angabe der Rechnungsnummer.</p>
 <p>Vielen Dank für Ihren Auftrag!</p>
 <p class="small" style="margin-top:30px;border-top:1px solid #bbb;padding-top:8px">${esc(b.company || b.name)} · ${esc((b.address || '').replace(/\n/g, ', '))}${b.taxno ? ' · Steuernummer: ' + esc(b.taxno) : ''}${b.vatid ? ' · USt-IdNr.: ' + esc(b.vatid) : ''}${b.iban ? ' · IBAN: ' + esc(b.iban) : ''}${b.bank ? ' · ' + esc(b.bank) : ''}</p>
 </div>`;
}

/* ========== ٤. حاسبة الربح ========== */
function calc(el) {
 const c = st.calc || { buy: '', sell: '', qty: 1, rate: 19, incl: false, target: 30 };
 el.innerHTML = `<div class="two"><div><label class="l" for="cBuy">سعر الشراء للوحدة €</label><input id="cBuy" inputmode="decimal" value="${esc(c.buy)}"></div><div><label class="l" for="cSell">سعر البيع للوحدة €</label><input id="cSell" inputmode="decimal" value="${esc(c.sell)}"></div></div>
 <div class="two"><div><label class="l" for="cQty">الكمية</label><input id="cQty" inputmode="decimal" value="${esc(c.qty)}"></div><div><label class="l" for="cRate">الضريبة</label><select id="cRate"><option value="19">19٪</option><option value="7">7٪</option><option value="0">0٪</option></select></div></div>
 <label style="display:flex;gap:8px;align-items:center;min-height:44px"><input type="checkbox" id="cIncl" style="width:20px;height:20px"> الأسعار تشمل الضريبة</label>
 <div class="card"><p class="hint">ربحك الصافي</p><div class="res" id="cProfit">—</div><p id="cMore" style="margin-top:6px"></p></div>
 <div class="card"><h3>ما السعر المناسب؟</h3><label class="l" for="cTarget">الهامش الذي تريده ٪</label><input id="cTarget" inputmode="decimal" value="${esc(c.target)}"><p id="cSuggest" style="margin-top:8px"></p></div>
 <p class="hint">الحاسبة تعمل بدون إنترنت. الضريبة المستحقة تقديرية = ضريبة البيع ناقص ضريبة الشراء.</p>`;
 $('#cRate').value = String(c.rate); $('#cIncl').checked = !!c.incl;
 const upd = () => {
  const buy = num($('#cBuy').value), sell = num($('#cSell').value), qty = num($('#cQty').value) || 0, r = num($('#cRate').value) / 100, incl = $('#cIncl').checked, tg = num($('#cTarget').value) / 100;
  st.calc = { buy: $('#cBuy').value, sell: $('#cSell').value, qty: $('#cQty').value, rate: r * 100, incl, target: $('#cTarget').value }; S.save();
  const nb = incl ? buy / (1 + r) : buy, ns = incl ? sell / (1 + r) : sell;
  const unit = ns - nb, profit = unit * qty, margin = ns ? unit / ns * 100 : 0;
  $('#cProfit').textContent = buy || sell ? eur(profit) : '—';
  $('#cProfit').style.color = profit < 0 ? 'var(--acc)' : '';
  $('#cMore').textContent = buy || sell ? `الربح للوحدة ${eur(unit)} · الهامش ${margin.toFixed(1)}٪ · الضريبة المستحقة تقريباً ${eur(unit * r * qty)}` : 'أدخل سعر الشراء والبيع';
  if (nb && tg > 0 && tg < 1) { const p = nb / (1 - tg); $('#cSuggest').textContent = `لهامش ${(tg * 100).toFixed(0)}٪ بِع الوحدة بـ ${eur(p)} صافي، أي ${eur(p * (1 + r))} مع الضريبة.`; } else $('#cSuggest').textContent = '';
 };
 el.querySelectorAll('input,select').forEach(x => x.addEventListener('input', upd)); $('#cRate').addEventListener('change', upd);
 upd();
}

/* ========== ٥. منشور من صورة ========== */
function post(el) {
 el.innerHTML = `<div id="pPick"></div>
 <div><label class="l" for="pInfo">معلومات إضافية (السعر، العرض، المكان…)</label><div class="withmic"><textarea id="pInfo" style="min-height:80px" placeholder="مثال: شاي سيلاني 500 غرام، عرض 3 بـ 10 يورو، متوفر في Sonne Markt"></textarea>${micHTML('pInfo')}</div></div>
 <div class="two"><div><label class="l" for="pNet">المنصة</label><select id="pNet"><option>فيسبوك</option><option>إنستغرام</option><option>واتساب</option><option>تيك توك</option></select></div>
 <div><label class="l" for="pLang">اللغة</label><select id="pLang"><option value="ar">عربي</option><option value="de">ألماني</option><option value="both">عربي + ألماني</option></select></div></div>
 <button class="primary" id="pGo">اكتب المنشور</button>
 <div id="pOut"></div>`;
 const files = pickFiles($('#pPick'), 'image/*', 'اضغط لتصوير المنتج');
 $('#pGo').addEventListener('click', async () => {
  const btn = $('#pGo'), fl = files.get(), info = $('#pInfo').value.trim();
  if (!fl.length && !info) return toast('صوّر المنتج أو اكتب عنه');
  busy(btn, true, 'اكتب المنشور');
  try {
   const { imgs } = await readFiles(fl);
   const lang = { ar: 'بالعربية', de: 'بالألمانية', both: 'بالعربية ثم ترجمته بالألمانية تحته' }[$('#pLang').value];
   const out = await ai(`اكتب منشوراً تسويقياً جذاباً وقصيراً لمنصة ${$('#pNet').value} ${lang} عن المنتج في الصورة.\nمعلومات: ${info || 'لا توجد'}\nابدأ بجملة تلفت الانتباه، ثم الفوائد في نقاط قصيرة، ثم دعوة واضحة للشراء، ثم 5 إلى 8 وسوم مناسبة. لا تخترع أسعاراً أو ادعاءات صحية غير مذكورة. اكتب المنشور فقط.`, { images: imgs, model: MOD.default, max: 1200, system: 'أنت كاتب محتوى ومسوّق محترف للمتاجر العربية.' });
   const txt = $('#pNet').value === 'واتساب' ? out.trim().replace(/\*\*(.+?)\*\*/g, '*$1*') : plain(out.trim());
   $('#pOut').innerHTML = `<div class="card"><div id="pText" style="white-space:pre-wrap">${esc(txt)}</div></div><div class="two" style="margin-top:8px"><button class="sec2" id="pCopy">نسخ</button><button class="sec2" id="pAgain">نسخة أخرى</button></div>`;
   $('#pCopy').addEventListener('click', () => S.copy($('#pText').textContent));
   $('#pAgain').addEventListener('click', () => $('#pGo').click());
  } catch (e) { aiError(e); }
  busy(btn, false, 'اكتب المنشور');
 });
}

/* ========== ٦. مكالمة صوتية ========== */
function call(el) {
 if (!SR) { el.innerHTML = '<div class="card"><h3>غير متاحة على هذا المتصفح</h3><p>المكالمة الصوتية تحتاج متصفح Chrome على Android أو الكمبيوتر.</p></div>'; return; }
 el.innerHTML = `<p class="hint" style="text-align:center">اضغط وتكلّم. سونه يسمعك ويرد بصوته، ثم يستمع لك من جديد.</p>
 <button class="callbtn" id="kBtn">ابدأ المكالمة</button><div class="state" id="kState"></div><div class="log" id="kLog"></div>`;
 const conv = []; let on = false, saved = false;
 const state = t => $('#kState').textContent = t;
 const log = (r, t) => { const d = document.createElement('div'); d.className = r; d.textContent = t; $('#kLog').appendChild(d); body.scrollTop = body.scrollHeight; return d; };
 async function loop() {
  let misses = 0;
  while (on) {
   state('أستمع إليك…');
   let heard = '';
   const live = log('u', '…');
   try { heard = await listen('ar-SA', t => live.textContent = t || '…'); }
   catch (e) { live.remove(); if (e && e.error === 'not-allowed') { toast('اسمح باستعمال الميكروفون'); stop(); return; } if (!on) return; if (++misses > 2) { stop(); state('توقفت المكالمة — لم أسمع شيئاً'); return; } continue; }
   if (!on) { live.remove(); return; }
   if (!heard) { live.remove(); if (++misses > 2) { stop(); state('توقفت المكالمة — لم أسمع شيئاً'); return; } continue; }
   misses = 0; live.textContent = heard; conv.push({ role: 'user', content: heard });
   state('سونه يفكّر…');
   const a = log('a', '…');
   try {
    const r = await S.callAI(conv.slice(-12), t => a.textContent = t, undefined, { model: MOD.quick, max: 400, system: S.sys() + '\nهذه مكالمة صوتية: أجب بجملتين إلى أربع جمل قصيرة وطبيعية، بدون رموز أو قوائم أو تنسيق.' });
    a.textContent = r.text; conv.push({ role: 'assistant', content: r.text });
   } catch (e) { a.textContent = 'تعذّر الرد'; stop(); return; }
   if (!on) return;
   state('سونه يتكلّم…');
   await speak(a.textContent, 'ar-SA');
  }
 }
 function stop() {
  on = false; runCleanup(); $('#kBtn') && ($('#kBtn').classList.remove('live'), $('#kBtn').textContent = 'ابدأ المكالمة'); state('');
  if (conv.length && !saved) {
   saved = true;
   const c = S.newChat(); c.title = 'مكالمة صوتية — ' + new Date().toLocaleDateString('ar');
   conv.forEach(m => c.msgs.push({ r: m.role, t: m.content })); S.save();
   toast('حُفظت المكالمة في المحادثات');
  }
 }
 $('#kBtn').addEventListener('click', () => {
  if (on) return stop();
  if (!S.hasAuth()) return S.showWelcome();
  on = true; saved = false; $('#kBtn').classList.add('live'); $('#kBtn').textContent = 'إنهاء المكالمة';
  try { speechSynthesis.speak(new SpeechSynthesisUtterance('')); } catch (e) {}
  loop();
 });
 cleanup.push(() => { on = false; });
}

/* ========== ٧. مترجم المحادثة ========== */
function live(el) {
 if (!SR) { el.innerHTML = '<div class="card"><h3>غير متاح على هذا المتصفح</h3><p>المترجم الصوتي يحتاج متصفح Chrome على Android أو الكمبيوتر.</p></div>'; return; }
 el.innerHTML = `<p class="hint" style="text-align:center">ضع الهاتف بينك وبين الشخص الآخر. اضغط على زرّك وتكلّم.</p>
 <div class="card" style="min-height:120px"><div class="hint" id="vFrom"></div><div class="big" id="vTo">—</div></div>
 <div class="trbtns"><button class="ar" id="vAr">اضغط وتكلّم<br>بالعربية</button><button class="de" id="vDe">Drücken und<br>Deutsch sprechen</button></div>
 <div class="log" id="vLog"></div>`;
 let active = false;
 async function go(btn, from, to, fromLang, toLang, toName) {
  if (active) { runCleanup(); return; }
  if (!S.hasAuth()) return S.showWelcome();
  active = true; btn.classList.add('live');
  $('#vFrom').textContent = from === 'ar' ? 'أستمع…' : 'Ich höre zu…';
  try {
   const heard = await listen(fromLang, t => $('#vFrom').textContent = t);
   btn.classList.remove('live');
   if (!heard) { $('#vFrom').textContent = ''; active = false; return; }
   $('#vFrom').textContent = heard; $('#vTo').textContent = '…';
   const r = await S.callAI([{ role: 'user', content: heard }], t => $('#vTo').textContent = t, undefined, { model: MOD.quick, max: 500, system: `أنت مترجم فوري محترف. ترجم كلام المستخدم إلى ${toName} بشكل طبيعي ومهذب. اكتب الترجمة فقط بدون أي شرح أو علامات تنصيص.` });
   const tr = r.text.trim(); $('#vTo').textContent = tr;
   const d = document.createElement('div'); d.className = from === 'ar' ? 'u' : 'a'; d.textContent = heard + '\n→ ' + tr; d.style.whiteSpace = 'pre-wrap'; $('#vLog').prepend(d);
   await speak(tr, toLang);
  } catch (e) { if (e && e.error === 'not-allowed') toast('اسمح باستعمال الميكروفون'); else if (!(e && (e.error === 'aborted' || e.error === 'no-speech'))) toast('تعذّرت الترجمة'); $('#vFrom').textContent = ''; }
  btn.classList.remove('live'); active = false;
 }
 $('#vAr').addEventListener('click', e => go(e.currentTarget, 'ar', 'de', 'ar-SA', 'de-DE', 'الألمانية'));
 $('#vDe').addEventListener('click', e => go(e.currentTarget, 'de', 'ar', 'de-DE', 'ar-SA', 'العربية الفصحى المبسطة'));
}

/* ========== ٨. مواعيدي ========== */
function reminders(el) {
 const draw = () => {
  const list = [...st.reminders].sort((a, b) => a.date.localeCompare(b.date));
  el.innerHTML = `${list.length ? list.map(r => { const l = daysLeft(r.date); const i = st.reminders.indexOf(r); return `<div class="card"><div class="rowb" style="justify-content:space-between;align-items:center"><b>${esc(deDate(r.date))}</b><span class="badge${l <= 7 && l >= 0 ? ' hi' : ''}">${l < 0 ? 'انتهى' : l === 0 ? 'اليوم' : 'بعد ' + l + ' يوم'}</span></div><p style="margin-top:6px">${esc(r.title)}</p>${r.note ? `<p class="hint">${esc(r.note)}</p>` : ''}<div class="rowb"><button class="sec2" data-ics="${i}">إلى التقويم</button><button class="sec2" data-rdel="${i}">حذف</button></div></div>`; }).join('') : '<div class="card"><p>لا توجد مواعيد بعد. عندما تصوّر رسالة فيها موعد نهائي، يُحفظ هنا تلقائياً.</p></div>'}
  <div class="card"><h3>إضافة موعد يدوياً</h3><input id="rTitle" placeholder="مثال: دفع فاتورة الكهرباء"><input id="rDate" type="date" style="margin-top:8px"><button class="sec2" id="rAdd" style="margin-top:8px">إضافة</button></div>`;
  el.querySelectorAll('[data-rdel]').forEach(b => b.addEventListener('click', () => { st.reminders.splice(+b.dataset.rdel, 1); S.save(); draw(); }));
  el.querySelectorAll('[data-ics]').forEach(b => b.addEventListener('click', () => { const r = st.reminders[+b.dataset.ics]; download('termin-' + r.date + '.ics', icsFor(r.title, r.date, r.note), 'text/calendar'); }));
  $('#rAdd').addEventListener('click', () => { const t = $('#rTitle').value.trim(), d = $('#rDate').value; if (!t || !d) return toast('اكتب العنوان والتاريخ'); addReminder({ title: t, date: d, note: '' }); draw(); });
 };
 draw();
}

/* ========== ٩. بياناتي التجارية ========== */
function biz(el) {
 const b = st.biz;
 const f = (k, label, ph = '', dir = '') => `<div><label class="l" for="b_${k}">${label}</label><input id="b_${k}" value="${esc(b[k] || '')}" placeholder="${esc(ph)}" ${dir ? 'dir="ltr"' : ''}></div>`;
 el.innerHTML = `<p class="hint">تُحفظ على جهازك فقط، وتظهر تلقائياً في الفواتير والرسائل.</p>
 ${f('name', 'الاسم الكامل', 'Vorname Nachname')}${f('company', 'اسم المحل أو الشركة (اختياري)', 'Sonne Markt')}
 <div><label class="l" for="b_address">العنوان</label><textarea id="b_address" style="min-height:70px" placeholder="Straße Nr.&#10;PLZ Ort">${esc(b.address || '')}</textarea></div>
 <div class="two">${f('phone', 'الهاتف', '', 1)}${f('email', 'البريد', '', 1)}</div>
 <div class="two">${f('taxno', 'Steuernummer', '', 1)}${f('vatid', 'USt-IdNr. (إن وُجد)', 'DE…', 1)}</div>
 <div class="two">${f('iban', 'IBAN', 'DE…', 1)}${f('bank', 'اسم البنك', '', 1)}</div>
 <div class="two">${f('days', 'مهلة الدفع بالأيام', '14')}<label style="display:flex;gap:8px;align-items:center;min-height:44px;margin-top:22px"><input type="checkbox" id="b_klein" style="width:20px;height:20px" ${b.klein ? 'checked' : ''}> Kleinunternehmer (§19)</label></div>
 <button class="primary" id="bSave">حفظ</button>
 <p class="hint">الفاتورة تحتاج قانونياً: اسمك وعنوانك، واسم الزبون وعنوانه، وSteuernummer أو USt-IdNr، ورقم فاتورة متسلسل، والتاريخ، والكمية والسعر والضريبة.</p>`;
 $('#bSave').addEventListener('click', () => {
  ['name', 'company', 'address', 'phone', 'email', 'taxno', 'vatid', 'iban', 'bank', 'days'].forEach(k => b[k] = $('#b_' + k).value.trim());
  b.klein = $('#b_klein').checked; S.save(); toast('تم الحفظ'); hub();
 });
}

/* ========== ١٠. الربط (لصاحب التطبيق فقط) ========== */
const POLAR_ORG = '1f421f53-8933-4f0c-8958-b93486fba166';
function randSecret() { const a = crypto.getRandomValues(new Uint8Array(18)); return [...a].map(b => b.toString(16).padStart(2, '0')).join(''); }
function gmailScript(secret) {
  return `const SECRET = '${secret}';
function doGet(e) {
  const p = e.parameter || {};
  if (p.key !== SECRET) return out({ ok: false, error: 'auth' });
  if (p.action === 'ping') return out({ ok: true });
  if (p.action === 'search') {
    const max = Math.min(Number(p.max) || 10, 30);
    const data = GmailApp.search(p.q || 'is:unread newer_than:2d', 0, max).map(t => {
      const m = t.getMessages().pop();
      return { from: m.getFrom(), subject: t.getFirstMessageSubject(), date: m.getDate(), unread: t.isUnread(), snippet: m.getPlainBody().slice(0, 400) };
    });
    return out({ ok: true, data });
  }
  if (p.action === 'calendar') {
    const days = Math.min(Number(p.days) || 7, 60), now = new Date();
    const data = CalendarApp.getDefaultCalendar().getEvents(now, new Date(now.getTime() + days * 864e5))
      .map(x => ({ title: x.getTitle(), start: x.getStartTime(), end: x.getEndTime(), location: x.getLocation() }));
    return out({ ok: true, data });
  }
  return out({ ok: false, error: 'unknown' });
}
function out(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }`;
}
function connect(el) {
  if (!st.owner) { el.innerHTML = '<div class="card"><p>هذه الميزة لصاحب التطبيق فقط.</p></div>'; return; }
  const c = st.conn || {};
  const badge = ok => `<span class="badge${ok ? '' : ' hi'}" style="${ok ? 'background:#1f9d55;color:#fff' : ''}">${ok ? 'مربوط ✓' : 'غير مربوط'}</span>`;
  const head = (t, ok) => `<div class="rowb" style="justify-content:space-between;align-items:center"><h3>${t}</h3>${badge(ok)}</div>`;
  const del = svc => `<button class="sec2" data-cdel="${svc}">فصل</button>`;
  const field = (id, label, ph = '', type = 'text') => `<div><label class="l" for="${id}">${label}</label><input id="${id}" type="${type}" dir="ltr" autocomplete="${type === 'password' ? 'new-password' : 'off'}" data-lpignore="true" spellcheck="false" placeholder="${esc(ph)}"></div>`;
  const sec = st.gmailSecret || (st.gmailSecret = randSecret());
  el.innerHTML = `<p class="hint">بعد الربط تسأل سونه بالعربية: «ما التعليقات الجديدة على صفحة الإبداع؟»، «كم بعنا هذا الأسبوع؟»، «ما الرسائل المهمة اليوم؟». أي نشر أو رد يُعرض عليك أولاً للموافقة. المفاتيح تُحفظ مشفّرة على خادمك.</p>

  <details class="card"${c.meta && c.meta.connected ? '' : ' open'}><summary style="cursor:pointer">${head('فيسبوك وإنستغرام', c.meta && c.meta.connected)}</summary>
   ${c.meta && c.meta.connected ? `<p class="hint">الصفحات: ${esc((c.meta.pages || []).map(p => p.name + (p.ig ? ' (+ إنستغرام)' : '')).join('، '))}</p>` : ''}
   <ol class="hint" style="padding-inline-start:1.2em;margin:6px 0">
    <li>افتح developers.facebook.com/apps ← Create App ← نوع Business.</li>
    <li>من App settings ← Basic انسخ App ID وApp Secret.</li>
    <li>افتح developers.facebook.com/tools/explorer، اختر تطبيقك، ثم Get User Access Token مع الصلاحيات: pages_show_list, pages_read_engagement, pages_manage_posts, pages_manage_engagement, pages_read_user_content, instagram_basic, instagram_content_publish, business_management. اختر كل صفحاتك وانسخ الرمز.</li>
   </ol>
   ${field('cmApp', 'App ID')}${field('cmSecret', 'App Secret', '', 'password')}${field('cmTok', 'Access Token', 'EAA...', 'password')}
   <div class="rowb" style="margin-top:8px"><button class="primary" style="width:auto;padding:0 20px" data-csave="meta">ربط</button>${c.meta && c.meta.connected ? del('meta') : ''}</div>
  </details>

  <details class="card"><summary style="cursor:pointer">${head('Stripe (للقراءة فقط)', c.stripe && c.stripe.connected)}</summary>
   ${c.stripe && c.stripe.connected ? `<p class="hint">الحسابات: ${esc((c.stripe.accounts || []).join('، '))}</p>` : ''}
   <p class="hint">dashboard.stripe.com/apikeys ← Create restricted key ← Read لـ Balance وCharges فقط ← انسخ المفتاح (rk_live_...). كرّر لكل حساب (Sonne Market، Sonne Travel).</p>
   ${field('csName', 'اسم الحساب', 'Sonne Market')}${field('csKey', 'Restricted key', 'rk_live_...', 'password')}
   <div class="rowb" style="margin-top:8px"><button class="primary" style="width:auto;padding:0 20px" data-csave="stripe">ربط</button>${c.stripe && c.stripe.connected ? del('stripe') : ''}</div>
  </details>

  <details class="card"><summary style="cursor:pointer">${head('Polar (مبيعات التطبيقات)', c.polar && c.polar.connected)}</summary>
   <p class="hint">polar.sh ← Settings ← Developers ← New token بصلاحيات orders:read وsubscriptions:read.</p>
   ${field('cpTok', 'Token', 'polar_oat_...', 'password')}${field('cpOrg', 'Organization ID', POLAR_ORG)}
   <div class="rowb" style="margin-top:8px"><button class="primary" style="width:auto;padding:0 20px" data-csave="polar">ربط</button>${c.polar && c.polar.connected ? del('polar') : ''}</div>
  </details>

  <details class="card"><summary style="cursor:pointer">${head('Gmail والتقويم', c.gmail && c.gmail.connected)}</summary>
   <ol class="hint" style="padding-inline-start:1.2em;margin:6px 0">
    <li>افتح script.google.com ← New project.</li>
    <li>امسح كل شيء والصق الكود (زر النسخ تحته)، ثم احفظ.</li>
    <li>Deploy ← New deployment ← Web app. Execute as: Me. Who has access: Anyone ← Deploy، ووافق على الصلاحيات.</li>
    <li>انسخ رابط Web app والصقه هنا.</li>
   </ol>
   <div class="two"><button class="sec2" id="cgCopy">نسخ الكود</button><button class="sec2" id="cgNew">كلمة سرية جديدة</button></div>
   ${field('cgUrl', 'رابط Web app', 'https://script.google.com/macros/s/.../exec')}
   <div class="rowb" style="margin-top:8px"><button class="primary" style="width:auto;padding:0 20px" data-csave="gmail">ربط</button>${c.gmail && c.gmail.connected ? del('gmail') : ''}</div>
   <p class="hint">السكربت يقرأ فقط ولا يرسل ولا يحذف شيئاً، ويعمل من حسابك على Google.</p>
  </details>

  <details class="card"><summary style="cursor:pointer">${head('تطبيقاتي (تقارير)', c.apps && c.apps.connected)}</summary>
   ${c.apps && c.apps.connected ? `<p class="hint">المربوطة: ${esc((c.apps.apps || []).join('، '))}</p>` : ''}
   <p class="hint">لكل تطبيق رابط تقرير (مثلاً https://sonnetravel.de/api/ops/summary) ورمز سري. أضيف هذا الرابط داخل كل تطبيق في المرحلة الثانية.</p>
   ${field('caName', 'اسم التطبيق', 'Sonne Travel')}${field('caUrl', 'رابط التقرير', 'https://...')}${field('caTok', 'الرمز السري', '', 'password')}
   <div class="rowb" style="margin-top:8px"><button class="primary" style="width:auto;padding:0 20px" data-csave="apps">إضافة</button>${c.apps && c.apps.connected ? del('apps') : ''}</div>
  </details>`;
  $('#cpOrg').value = POLAR_ORG;
  $('#cgCopy').addEventListener('click', () => S.copy(gmailScript(st.gmailSecret)));
  $('#cgNew').addEventListener('click', () => { st.gmailSecret = randSecret(); S.save(); toast('كلمة سرية جديدة — انسخ الكود من جديد'); });
  el.addEventListener('click', async e => {
    const b = e.target.closest('[data-csave],[data-cdel]'); if (!b) return;
    const v = id => (document.getElementById(id) || {}).value || '';
    b.disabled = true; const old = b.textContent; b.textContent = 'لحظة…';
    try {
      if (b.dataset.cdel) { st.conn = await S.connAPI('DELETE', 'connect?service=' + b.dataset.cdel); toast('تم الفصل'); }
      else {
        const svc = b.dataset.csave;
        const data = svc === 'meta' ? { app_id: v('cmApp'), app_secret: v('cmSecret'), token: v('cmTok') }
          : svc === 'stripe' ? { name: v('csName'), key: v('csKey') }
          : svc === 'polar' ? { token: v('cpTok'), org_id: v('cpOrg') }
          : svc === 'gmail' ? { url: v('cgUrl'), secret: st.gmailSecret }
          : { name: v('caName'), url: v('caUrl'), token: v('caTok') };
        st.conn = await S.connAPI('POST', 'connect', { service: svc, data });
        toast('تم الربط ✓');
      }
      S.save(true); openTool('connect');
    } catch (err) { toast(err.message || 'تعذّر الربط'); b.disabled = false; b.textContent = old; }
  });
}

/* تنبيه بالمواعيد القريبة عند فتح التطبيق */
setTimeout(() => {
 const soon = st.reminders.filter(r => { const l = daysLeft(r.date); return l >= 0 && l <= 3; });
 if (soon.length) toast(`لديك ${soon.length} موعد نهائي خلال 3 أيام — افتح «مواعيدي»`);
}, 1500);
})();
