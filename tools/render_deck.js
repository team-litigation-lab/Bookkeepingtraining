// Renders a day's lesson deck from slides/dayN.json to PNG (1920x1080), one file per slide: <outDir>/K.png.
// The look is the LSH Elite standard: navy and orange, the gold accent, big and bold type (League Spartan headings,
// Inter body), the LSH logo on every slide. Layouts are documented in slides/README.md.
// Usage: node tools/render_deck.js slides/day1.json <outDir> [K ...]
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const root = path.resolve(__dirname, '..');
const [specFile, outDir, ...only] = process.argv.slice(2);
const spec = JSON.parse(fs.readFileSync(specFile, 'utf8'));
const DAY = spec.day;
const LOGO = 'data:image/svg+xml;base64,' + fs.readFileSync(path.join(root, 'logo.svg')).toString('base64');

const esc = (t) => String(t == null ? '' : t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
// **bold** and `code` inside a line; "Term: rest" is not auto-bolded (write **Term:** rest).
const md = (t) => esc(t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/`(.+?)`/g, '<code>$1</code>').replace(/ → /g, ' <span class="ar">→</span> ');

const FONTS = '<link href="https://fonts.googleapis.com/css2?family=League+Spartan:wght@700;800;900&family=Inter:wght@500;600;700;800;900&family=IBM+Plex+Mono:wght@500;600;700&display=block" rel="stylesheet">';
const CSS = `
*{box-sizing:border-box;margin:0;padding:0}
:root{--navy:#262B45;--deep:#161829;--soft:#3C4268;--orange:#DB8437;--odeep:#B5651F;--osoft:#F0C08A;--gold:linear-gradient(180deg,#fde7b0 0%,#f5c451 50%,#e0a43a 100%);
  --ink:#1B1E2E;--line:#DCE0EA;--green:#2E7D4F;--greenbg:#E6F3EA;--red:#9B3A30;--redbg:#F8E7E4;--blue:#1E40AF;--bluebg:#E5ECFB}
body{width:1920px;height:1080px;overflow:hidden;font-family:Inter,sans-serif;color:var(--ink);background:#F4F5FA;position:relative}
.bg{position:absolute;inset:0;background:radial-gradient(1200px 700px at 100% 100%,rgba(219,132,55,.20),transparent 60%),radial-gradient(1000px 600px at 0% 0%,rgba(60,66,104,.16),transparent 60%),#F6F7FB}
.top{position:absolute;left:0;right:0;top:0;height:132px;background:var(--navy);display:flex;align-items:center;padding:0 90px;gap:28px}
.top::after{content:"";position:absolute;left:0;right:0;bottom:-8px;height:8px;background:var(--gold)}
.top h1{font-family:'League Spartan',sans-serif;font-weight:900;font-size:66px;color:#fff;letter-spacing:-.005em;line-height:1;padding-top:10px;flex:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.top h1.long{font-size:56px}
.chip{font-weight:900;font-size:22px;letter-spacing:.12em;text-transform:uppercase;color:var(--deep);background:var(--gold);padding:12px 22px;border-radius:999px;white-space:nowrap}
.chip.qb{background:linear-gradient(180deg,#bff0cf,#5cc98a 55%,#2e9e5e);color:#0b3a20}
.foot{position:absolute;left:90px;right:90px;bottom:30px;display:flex;align-items:center;justify-content:space-between;font-weight:800;font-size:22px;color:#5A607A;letter-spacing:.04em}
.foot img{height:54px}
.foot .pg{font-family:'IBM Plex Mono',monospace;font-weight:700;color:var(--navy)}
.body{position:absolute;left:90px;right:90px;top:180px;bottom:110px;display:flex;flex-direction:column;justify-content:center}
.lead{font-size:38px;font-weight:700;line-height:1.35;color:#2B2F3E;margin-bottom:26px}
ul.b{list-style:none;display:flex;flex-direction:column;gap:20px}
ul.b li{position:relative;padding-left:52px;font-size:40px;font-weight:700;line-height:1.28;color:var(--ink)}
ul.b li::before{content:"";position:absolute;left:4px;top:15px;width:22px;height:22px;border-radius:6px;background:var(--orange);transform:rotate(45deg)}
ul.b.sm li{font-size:34px}ul.b.xs li{font-size:30px;gap:14px}
b{font-weight:900;color:var(--navy)}
code{font-family:'IBM Plex Mono',monospace;font-weight:700;background:#EEF0F6;border:2px solid var(--line);border-radius:8px;padding:0 10px;font-size:.88em;color:var(--navy)}
.ar{color:var(--orange);font-weight:900}
.note{margin-top:30px;font-size:30px;font-weight:800;color:var(--navy);background:#fff;border-left:12px solid var(--orange);border-radius:14px;padding:20px 28px;box-shadow:0 10px 30px -18px rgba(22,24,41,.4)}
.cols{display:grid;grid-template-columns:1fr 1fr;gap:44px}
.card{background:#fff;border-radius:22px;padding:34px 38px;box-shadow:0 14px 40px -22px rgba(22,24,41,.45);border-top:12px solid var(--navy)}
.card.o{border-top-color:var(--orange)}
.card h2{font-family:'League Spartan',sans-serif;font-weight:900;font-size:46px;color:var(--navy);margin-bottom:22px;line-height:1.05}
.card ul.b li{font-size:33px}
table{width:100%;border-collapse:separate;border-spacing:0;background:#fff;border-radius:20px;overflow:hidden;box-shadow:0 14px 40px -22px rgba(22,24,41,.45)}
th{background:var(--navy);color:#fff;font-family:'League Spartan',sans-serif;font-weight:900;font-size:36px;text-align:left;padding:22px 28px;line-height:1.05}
td{font-size:30px;font-weight:700;padding:18px 28px;border-top:2px solid var(--line);line-height:1.25;vertical-align:top}
tr:nth-child(even) td{background:#F7F8FC}
td:first-child{font-weight:900;color:var(--navy)}
td.num,th.num{text-align:right;font-family:'IBM Plex Mono',monospace}
table.sm td{font-size:26px;padding:14px 24px}table.sm th{font-size:30px;padding:18px 24px}
.steps{display:flex;flex-direction:column;gap:18px;counter-reset:s}
.step{display:flex;align-items:center;gap:28px;background:#fff;border-radius:18px;padding:16px 26px;box-shadow:0 10px 30px -20px rgba(22,24,41,.45);font-size:34px;font-weight:700;line-height:1.25}
.step::before{counter-increment:s;content:counter(s);flex:0 0 66px;height:66px;border-radius:50%;background:var(--navy);color:#fff;font-family:'League Spartan',sans-serif;font-weight:900;font-size:40px;display:flex;align-items:center;justify-content:center;padding-top:6px}
.qbs .step::before{background:#2e9e5e}
.steps.sm .step{font-size:30px;padding:13px 24px}
.path{display:inline-flex;align-self:flex-start;align-items:center;gap:14px;font-family:'IBM Plex Mono',monospace;font-weight:700;font-size:30px;color:#0b3a20;background:#E6F6EC;border:3px solid #5cc98a;border-radius:14px;padding:12px 24px;margin-bottom:26px}
.path::before{content:"🖱";font-family:Inter}
.call{border-radius:26px;padding:50px 60px;background:#fff;box-shadow:0 18px 50px -24px rgba(22,24,41,.5);border-left:22px solid var(--orange)}
.call.warn{border-left-color:var(--red);background:linear-gradient(90deg,#FDF3F1,#fff 40%)}
.call.tip{border-left-color:var(--green);background:linear-gradient(90deg,#EFF8F2,#fff 40%)}
.call.rule{border-left-color:var(--navy);background:linear-gradient(90deg,#EEF0F8,#fff 40%)}
.call .k{font-weight:900;font-size:28px;letter-spacing:.14em;text-transform:uppercase;margin-bottom:16px;color:var(--orange)}
.call.warn .k{color:var(--red)}.call.tip .k{color:var(--green)}.call.rule .k{color:var(--navy)}
.call p{font-size:46px;font-weight:800;line-height:1.3;color:var(--ink)}
.call ul.b{margin-top:26px}.call ul.b li{font-size:34px}
.je{background:#fff;border-radius:20px;overflow:hidden;box-shadow:0 14px 40px -22px rgba(22,24,41,.45)}
.je .hd{display:flex;justify-content:space-between;background:var(--navy);color:#fff;padding:18px 30px;font-weight:900;font-size:30px}
.je .hd span:last-child{color:var(--osoft)}
.je table{box-shadow:none;border-radius:0}
.je td{font-size:34px}.je td.cr{padding-left:90px;font-weight:700;color:var(--ink)}
.je tr.tot td{background:#FFF6EA;font-weight:900;border-top:4px solid var(--orange)}
.memo{margin-top:22px;font-size:30px;font-weight:700;color:#3a3f55}
.qbw{background:#fff;border-radius:20px;overflow:hidden;box-shadow:0 18px 50px -24px rgba(22,24,41,.5);border:3px solid #CFD5E3}
.qbw .bar{display:flex;align-items:center;gap:14px;background:#EEF1F6;border-bottom:3px solid #CFD5E3;padding:14px 26px;font-weight:900;font-size:30px;color:var(--navy)}
.qbw .bar i{width:18px;height:18px;border-radius:50%;background:#2e9e5e;display:inline-block}
.qbw .bar .tag{margin-left:auto;font-size:22px;letter-spacing:.1em;color:#2e7d4f;text-transform:uppercase}
.qbw .grid{display:grid;grid-template-columns:1fr 1fr;gap:16px 34px;padding:26px 34px}
.fld label{display:block;font-size:22px;font-weight:800;color:#5A607A;letter-spacing:.06em;text-transform:uppercase;margin-bottom:6px}
.fld div{font-size:31px;font-weight:800;border:3px solid #D5DAE6;border-radius:12px;padding:10px 18px;background:#FBFCFE;color:var(--ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.fld.wide{grid-column:1 / -1}
.terms{display:grid;grid-template-columns:1fr;gap:16px}
.term{display:grid;grid-template-columns:420px 1fr;gap:30px;align-items:center;background:#fff;border-radius:18px;padding:18px 30px;box-shadow:0 10px 30px -20px rgba(22,24,41,.45)}
.term b{font-family:'League Spartan',sans-serif;font-size:40px;line-height:1.05;padding-top:6px}
.term span{font-size:30px;font-weight:700;line-height:1.3}
/* cover and section */
.full{position:absolute;inset:0;background:radial-gradient(1100px 700px at 85% 110%,rgba(219,132,55,.45),transparent 60%),linear-gradient(135deg,#161829,#262B45 55%,#3C4268);color:#fff;padding:110px 120px;display:flex;flex-direction:column;justify-content:center}
.full::after{content:"";position:absolute;left:0;right:0;bottom:0;height:16px;background:var(--gold)}
.full .kick{font-weight:900;font-size:34px;letter-spacing:.2em;text-transform:uppercase;color:var(--osoft);margin-bottom:28px}
.full h1{font-family:'League Spartan',sans-serif;font-weight:900;font-size:120px;line-height:.98;max-width:1560px;letter-spacing:-.01em}
.full h1.m{font-size:100px}
.full .sub{margin-top:40px;font-size:44px;font-weight:700;line-height:1.3;color:#E4E7F3;max-width:1500px}
.full .bar2{width:220px;height:14px;background:var(--gold);border-radius:8px;margin:44px 0 0}
.full .logo{position:absolute;right:110px;top:80px;height:170px;background:#fff;padding:16px 20px;border-radius:22px;box-shadow:0 12px 40px -12px rgba(0,0,0,.5)}
.full .dayb{position:absolute;right:120px;bottom:90px;font-family:'League Spartan',sans-serif;font-weight:900;font-size:240px;line-height:1;color:rgba(255,255,255,.08)}
.agenda{display:grid;grid-template-columns:1fr 1fr;gap:18px 40px;counter-reset:a}
.agenda div{display:flex;align-items:center;gap:22px;background:#fff;border-radius:18px;padding:18px 26px;font-size:33px;font-weight:800;box-shadow:0 10px 30px -20px rgba(22,24,41,.45);line-height:1.2}
.agenda div::before{counter-increment:a;content:counter(a,decimal-leading-zero);font-family:'IBM Plex Mono',monospace;font-weight:700;color:var(--orange);font-size:34px}
`;

function frame(s, n, inner) {
  const chip = s.qb ? '<span class="chip qb">QuickBooks Lesson</span>' : (s.chip ? `<span class="chip">${esc(s.chip)}</span>` : '');
  return `<div class="bg"></div><div class="top"><h1 class="${s.title.length > 44 ? 'long' : ''}">${md(s.title)}</h1>${chip}</div>
  <div class="body">${inner}</div>
  <div class="foot"><img src="${LOGO}"><span>Bookkeeping &amp; QuickBooks Training · Day ${DAY}</span><span class="pg">${n}</span></div>`;
}
const list = (items, cls = '') => `<ul class="b ${cls}">${items.map((x) => `<li>${md(x)}</li>`).join('')}</ul>`;
const size = (items, big = 5, mid = 7) => { const len = items.join('').length; return items.length > mid || len > 620 ? 'xs' : (items.length > big || len > 430 ? 'sm' : ''); };

const L = {
  cover: (s) => `<div class="full"><img class="logo" src="${LOGO}"><div class="kick">Bookkeeping &amp; QuickBooks Training · Day ${DAY}</div><h1 class="${s.title.length > 40 ? 'm' : ''}">${md(s.title)}</h1><div class="bar2"></div><div class="sub">${md(s.subtitle || '')}</div><div class="dayb">0${DAY}</div></div>`,
  section: (s) => `<div class="full"><img class="logo" src="${LOGO}"><div class="kick">${esc(s.kicker || 'Section')}</div><h1 class="${s.title.length > 40 ? 'm' : ''}">${md(s.title)}</h1><div class="bar2"></div>${s.subtitle ? `<div class="sub">${md(s.subtitle)}</div>` : ''}</div>`,
  agenda: (s, n) => frame(s, n, `<div class="agenda">${s.items.map((x) => `<div>${md(x)}</div>`).join('')}</div>`),
  bullets: (s, n) => frame(s, n, `${s.lead ? `<div class="lead">${md(s.lead)}</div>` : ''}${list(s.bullets, size(s.bullets))}${s.note ? `<div class="note">${md(s.note)}</div>` : ''}`),
  two: (s, n) => frame(s, n, `${s.lead ? `<div class="lead">${md(s.lead)}</div>` : ''}<div class="cols">${[s.left, s.right].map((c, i) => `<div class="card ${i ? 'o' : ''}"><h2>${md(c.h)}</h2>${list(c.bullets, size(c.bullets, 4, 5) || '')}</div>`).join('')}</div>${s.note ? `<div class="note">${md(s.note)}</div>` : ''}`),
  table: (s, n) => {
    const numCol = s.head.map((_, i) => s.rows.every((r) => /^[-$(]?[\d$,.()\s-]+%?\)?$|^—$|^$/.test(String(r[i] || ''))) && i > 0);
    const small = s.rows.length > 5 || JSON.stringify(s.rows).length > 520;
    return frame(s, n, `${s.lead ? `<div class="lead">${md(s.lead)}</div>` : ''}<table class="${small ? 'sm' : ''}"><tr>${s.head.map((h, i) => `<th class="${numCol[i] ? 'num' : ''}">${md(h)}</th>`).join('')}</tr>${s.rows.map((r) => `<tr>${r.map((c, i) => `<td class="${numCol[i] ? 'num' : ''}">${md(c)}</td>`).join('')}</tr>`).join('')}</table>${s.note ? `<div class="note">${md(s.note)}</div>` : ''}`);
  },
  steps: (s, n) => frame(s, n, `${s.path ? `<div class="path">${md(s.path)}</div>` : ''}<div class="steps ${s.qb ? 'qbs' : ''} ${s.steps.length > 5 || s.steps.join('').length > 420 ? 'sm' : ''}">${s.steps.map((x) => `<div class="step"><span>${md(x)}</span></div>`).join('')}</div>${s.note ? `<div class="note">${md(s.note)}</div>` : ''}`),
  callout: (s, n) => frame(s, n, `<div class="call ${s.tone || 'rule'}"><div class="k">${esc({ warn: '⚠ Watch out', tip: '✔ Best practice', rule: '★ The rule' }[s.tone || 'rule'])}</div><p>${md(s.text)}</p>${s.bullets ? list(s.bullets) : ''}</div>`),
  journal: (s, n) => {
    const rows = s.lines.map((l) => `<tr><td class="${l.credit ? 'cr' : ''}">${md(l.account)}</td><td class="num">${esc(l.debit || '')}</td><td class="num">${esc(l.credit || '')}</td></tr>`).join('');
    const tot = (k) => s.lines.reduce((a, l) => a + (parseFloat(String(l[k] || '0').replace(/[$,]/g, '')) || 0), 0);
    const f = (x) => '$' + x.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    return frame(s, n, `<div class="je"><div class="hd"><span>Journal entry${s.date ? ' · ' + esc(s.date) : ''}</span><span>Debits = Credits</span></div><table><tr><th>Account</th><th class="num">Debit</th><th class="num">Credit</th></tr>${rows}<tr class="tot"><td>Totals</td><td class="num">${f(tot('debit'))}</td><td class="num">${f(tot('credit'))}</td></tr></table></div>${s.memo ? `<div class="memo">📝 ${md(s.memo)}</div>` : ''}${s.note ? `<div class="note">${md(s.note)}</div>` : ''}`);
  },
  form: (s, n) => frame(s, n, `${s.path ? `<div class="path">${md(s.path)}</div>` : ''}<div class="qbw"><div class="bar"><i></i>${esc(s.screen)}<span class="tag">QuickBooks Online · practice view</span></div><div class="grid">${s.fields.map(([k, v], i) => `<div class="fld ${s.fields.length % 2 && i === s.fields.length - 1 ? 'wide' : ''}"><label>${esc(k)}</label><div>${esc(v)}</div></div>`).join('')}</div></div>${s.note ? `<div class="note">${md(s.note)}</div>` : ''}`),
  terms: (s, n) => frame(s, n, `<div class="terms">${s.items.map((t) => `<div class="term"><b>${md(t.term)}</b><span>${md(t.def)}</span></div>`).join('')}</div>`),
};

(async () => {
  fs.mkdirSync(outDir, { recursive: true });
  const b = await chromium.launch();
  const pg = await b.newPage({ viewport: { width: 1920, height: 1080 } });
  const problems = [];
  for (const [i, s] of spec.slides.entries()) {
    const n = i + 1;
    if (only.length && !only.includes(String(n))) continue;
    if (!L[s.layout]) throw new Error(`slide ${n}: unknown layout ${s.layout}`);
    await pg.setContent(`<!doctype html><html><head><meta charset="utf-8">${FONTS}<style>${CSS}</style></head><body>${L[s.layout](s, n)}</body></html>`);
    await pg.evaluate(() => document.fonts.ready);
    // content that runs past the frame is a mistake in the spec: report it
    const over = await pg.evaluate(() => {
      const bd = document.querySelector('.body'); if (!bd) return 0;
      const r = bd.getBoundingClientRect(); let max = 0;
      for (const el of bd.querySelectorAll('*')) { const e = el.getBoundingClientRect(); max = Math.max(max, e.bottom - r.bottom, r.top - e.top); }
      return Math.round(max);
    });
    if (over > 4) problems.push(`slide ${n} (${s.layout}: ${s.title}) overflows by ${over}px`);
    await pg.screenshot({ path: path.join(outDir, `${n}.png`) });
  }
  await b.close();
  if (problems.length) { console.error(problems.join('\n')); process.exitCode = 2; }
  console.log(`rendered ${only.length || spec.slides.length} slides of day ${DAY}`);
})();
