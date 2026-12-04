// Renders a day's lesson deck from slides/dayN.json to PNG (2160x1080, a wide 2:1 deck), one file per slide: <outDir>/K.png.
// The look is the LSH Nexus standard: Deep Midnight Navy #1A2238, gold #E8B84B and the emblem's burnt orange #D97724,
// big and bold League Spartan, the LSH lesson-content standard, and a large LSH logo on every slide.
// Every QuickBooks lesson shows the screen: a QuickBooks Online practice-view window (qbo()), with the menu path
// opened and numbered. Layouts are documented in slides/README.md.
// Usage: node tools/render_deck.js slides/day1.json <outDir> [K ...]
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const root = path.resolve(__dirname, '..');
const [specFile, outDir, ...only] = process.argv.slice(2);
const spec = JSON.parse(fs.readFileSync(specFile, 'utf8'));
const DAY = spec.day;
// the company on the QuickBooks screens: the day's Practice Lab client (content/dayN.json)
try { spec.company = spec.company || JSON.parse(fs.readFileSync(path.join(root, `content/day${DAY}.json`), 'utf8')).practiceLab.company; } catch (e) {}
const LOGO = 'data:image/svg+xml;base64,' + fs.readFileSync(path.join(root, 'logo.svg')).toString('base64');

const esc = (t) => String(t == null ? '' : t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
// **bold** and `code` inside a line; "Term: rest" is not auto-bolded (write **Term:** rest).
const md = (t) => esc(t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/`(.+?)`/g, '<code>$1</code>').replace(/ → /g, ' <span class="ar">→</span> ');

const W = 2160, H = 1080;
const FONTS = '<link href="https://fonts.googleapis.com/css2?family=League+Spartan:wght@500;600;700;800;900&family=IBM+Plex+Mono:wght@500;600;700&display=block" rel="stylesheet">';
const CSS = `
*{box-sizing:border-box;margin:0;padding:0}
:root{--navy:#1A2238;--deep:#111827;--soft:#2B3654;--orange:#D97724;--odeep:#A85A16;--osoft:#E8B84B;--gold:linear-gradient(135deg,#E8B84B 0%,#D49A2A 100%);
  --ink:#1B1E2E;--line:#DCE0EA;--green:#2E7D4F;--greenbg:#E6F3EA;--red:#9B3A30;--redbg:#F8E7E4;--blue:#1E40AF;--bluebg:#E5ECFB}
body{width:2160px;height:1080px;overflow:hidden;font-family:'League Spartan',sans-serif;color:var(--ink);background:#F4F5FA;position:relative}
.bg{position:absolute;inset:0;background:radial-gradient(1200px 700px at 100% 100%,rgba(219,132,55,.20),transparent 60%),radial-gradient(1000px 600px at 0% 0%,rgba(60,66,104,.16),transparent 60%),#F6F7FB}
.top{position:absolute;left:0;right:0;top:0;height:140px;background:radial-gradient(700px 240px at 100% 0%,rgba(232,184,75,.22),transparent 70%),var(--navy);display:flex;align-items:center;padding:0 90px;gap:28px}
.top::after{content:"";position:absolute;left:0;right:0;bottom:-6px;height:6px;background:var(--orange)}
.top .ttl{flex:1;min-width:0}
.top .acc{display:block;width:120px;height:6px;border-radius:3px;background:#E8B84B;margin-top:14px}
.top h1{font-family:'League Spartan',sans-serif;font-weight:800;font-size:62px;color:#fff;letter-spacing:-.01em;line-height:1.05;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.top h1.long{font-size:56px}
.chip{font-weight:900;font-size:22px;letter-spacing:.12em;text-transform:uppercase;color:var(--deep);background:var(--gold);padding:12px 22px;border-radius:999px;white-space:nowrap}
.chip.qb{background:linear-gradient(180deg,#bff0cf,#5cc98a 55%,#2e9e5e);color:#0b3a20}
.foot{position:absolute;left:90px;right:90px;bottom:16px;display:flex;align-items:center;justify-content:space-between;font-weight:800;font-size:22px;color:#5A607A;letter-spacing:.04em}
.foot img{height:88px;background:#fff;border-radius:12px;padding:6px 10px;box-shadow:0 6px 18px -10px rgba(17,24,39,.5)}
.foot .pg{font-family:'IBM Plex Mono',monospace;font-weight:700;color:var(--navy)}
.body{position:absolute;left:90px;right:90px;top:180px;bottom:126px;display:flex;flex-direction:column;justify-content:center}
.body.full-h{justify-content:stretch}
.body.full-h > .app{flex:1}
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
.steps{display:flex;flex-direction:column;gap:15px;counter-reset:s}
.step{display:flex;align-items:center;gap:28px;background:#fff;border-radius:18px;padding:16px 26px;box-shadow:0 10px 30px -20px rgba(22,24,41,.45);font-size:34px;font-weight:700;line-height:1.25}
.step::before{counter-increment:s;content:counter(s);flex:0 0 66px;height:66px;border-radius:50%;background:var(--navy);color:#fff;font-family:'League Spartan',sans-serif;font-weight:900;font-size:40px;display:flex;align-items:center;justify-content:center;padding-top:6px}
.qbs .step::before{background:#2e9e5e}
.steps.sm .step{font-size:30px;padding:13px 24px}
.path{display:inline-flex;align-self:flex-start;align-items:center;gap:14px;font-family:'IBM Plex Mono',monospace;font-weight:700;font-size:30px;color:#0b3a20;background:#E6F6EC;border:3px solid #5cc98a;border-radius:14px;padding:12px 24px;margin-bottom:26px}
.path::before{content:"🖱";font-family:'League Spartan'}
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
/* 📗 QuickBooks Online · practice view: the app window (qbo()) */
.app{display:grid;grid-template-columns:250px 1fr;grid-template-rows:74px 1fr;background:#fff;border-radius:18px;overflow:hidden;border:3px solid #CBD5E1;box-shadow:0 22px 60px -28px rgba(17,24,39,.6);height:100%;position:relative}
.app .nav{grid-row:1 / 3;background:#1A2238;color:#CBD5E1;padding:18px 0;display:flex;flex-direction:column;gap:4px}
.app .brand{display:flex;align-items:center;gap:10px;padding:0 18px 16px;font-weight:800;font-size:20px;color:#fff;border-bottom:1px solid rgba(255,255,255,.12);margin-bottom:8px}
.app .brand i{width:30px;height:30px;border-radius:8px;background:#E8B84B;display:inline-block}
.app .newb{position:relative;margin:6px 16px 10px;border-radius:9999px;border:2px solid rgba(255,255,255,.7);color:#fff;font-weight:800;font-size:22px;padding:8px 0;text-align:center}
.app .nav .it{position:relative;display:flex;align-items:center;gap:12px;padding:11px 20px;font-weight:700;font-size:22px}
.app .nav .it.on{background:rgba(232,184,75,.16);color:#fff;box-shadow:inset 6px 0 0 #E8B84B}
.app .newb.on{background:#E8B84B;border-color:#E8B84B;color:#1A2238}
.app .topb{display:flex;align-items:center;gap:16px;padding:0 22px;border-bottom:2px solid #E2E8F0;background:#F8FAFC}
.app .co{font-weight:800;font-size:22px;color:#1A2238;white-space:nowrap}
.app .srch{flex:1;max-width:520px;margin-left:auto;border:2px solid #CBD5E1;border-radius:9999px;padding:8px 18px;font-weight:600;font-size:20px;color:#64748B;background:#fff}
.app .gear{position:relative;width:46px;height:46px;border-radius:50%;display:grid;place-items:center;font-size:26px;color:#1A2238;border:2px solid #CBD5E1;background:#fff}
.app .gear.on{background:#E8B84B;border-color:#E8B84B}
.app .pv{font-size:15px;font-weight:800;letter-spacing:.12em;text-transform:uppercase;color:#15803D;background:#DCFCE7;border-radius:9999px;padding:6px 12px;white-space:nowrap}
.app .main{position:relative;padding:20px 26px;overflow:hidden;display:flex;flex-direction:column;gap:14px;background:#fff}
.app .crumb{display:flex;align-items:center;flex-wrap:wrap;gap:10px;font-weight:800;font-size:22px;color:#1A2238}
.app .crumb .ar{color:#D97724}
.app .crumb.then{margin-top:auto;position:relative;z-index:3;background:#FFFBEB;border:2px solid #FDE68A;border-radius:12px;padding:10px 16px}
.app .crumb.then b{font-size:18px;letter-spacing:.12em;text-transform:uppercase;color:#B45309;margin-right:6px}
.mk{display:inline-grid;place-items:center;width:38px;height:38px;border-radius:50%;background:#E8B84B;color:#1A2238;font-weight:800;font-size:22px;box-shadow:0 0 0 4px #fff,0 4px 12px -2px rgba(17,24,39,.5);flex:0 0 auto;font-variant-numeric:tabular-nums}
.app .nav .mk,.app .gear .mk,.app .menu .mk{position:absolute;right:-12px;top:50%;transform:translateY(-50%);z-index:3}
.app .menu .mk{right:-20px}
.app .gear .mk{right:auto;left:-30px;top:-14px;transform:none}
.app .h{font-weight:800;font-size:32px;color:#1A2238}
.menu{position:absolute;z-index:2;background:#fff;border-radius:14px;border:2px solid #CBD5E1;box-shadow:0 24px 60px -20px rgba(17,24,39,.55);padding:18px 22px;display:grid;gap:4px 30px}
.menu .c b{display:block;font-size:16px;font-weight:800;letter-spacing:.12em;text-transform:uppercase;color:#64748B;margin:4px 0 6px}
.menu .c div{position:relative;font-weight:700;font-size:20px;color:#1E293B;padding:5px 10px;border-radius:8px;white-space:nowrap}
.menu .c div.on{padding-right:36px}
.menu .c div.on{background:#FEF3C7;color:#1A2238;font-weight:800;outline:3px solid #E8B84B}
.sk{display:flex;flex-direction:column;gap:10px}
.sk .row{display:grid;gap:14px;align-items:center;padding:10px 14px;border-radius:10px;background:#F8FAFC;border:1.5px solid #E2E8F0}
.sk .row.hd{background:#F1F5F9;border-color:#CBD5E1}
.sk .bar{height:16px;border-radius:8px;background:#E2E8F0}
.sk .row.hd .bar{background:#CBD5E1}
.sk .btn{height:34px;border-radius:9999px;background:#2CA01C;opacity:.85}
.sk .btn.o{background:#fff;border:2px solid #94A3B8}
.sk .tile{border-radius:12px;background:#F8FAFC;border:1.5px solid #E2E8F0;padding:14px 16px;display:flex;flex-direction:column;gap:10px}
.sk .tiles{display:grid;grid-template-columns:repeat(4,1fr);gap:12px}
.sk .lbl{font-size:18px;font-weight:800;color:#64748B;letter-spacing:.06em;text-transform:uppercase}
.app .qbw{border:0;box-shadow:none;border-radius:0}
.app .qbw .grid{padding:6px 0;gap:12px 26px}
.app .fld div{font-size:27px;padding:8px 16px}
.app .fld label{font-size:19px}
.shot{display:grid;grid-template-columns:minmax(0,43fr) minmax(0,57fr);gap:40px;height:100%;align-items:stretch}
.shot .steps{justify-content:center}
.shot .step{font-size:29px;padding:13px 22px;gap:20px}
.shot .step::before{flex-basis:56px;height:56px;font-size:32px}
.shot .steps.sm .step{font-size:26px;padding:10px 20px}
/* cover and section */
.full{position:absolute;inset:0;background:radial-gradient(1100px 700px at 90% 110%,rgba(232,184,75,.34),transparent 60%),linear-gradient(135deg,#111827,#1A2238 55%,#2B3654);color:#fff;padding:110px 120px;display:flex;flex-direction:column;justify-content:center}
.full::after{content:"";position:absolute;left:0;right:0;bottom:0;height:16px;background:var(--gold)}
.full .kick,.chip{font-variant-numeric:tabular-nums}
.full .kick{font-weight:900;font-size:34px;letter-spacing:.2em;text-transform:uppercase;color:var(--osoft);margin-bottom:28px}
.full h1{font-family:'League Spartan',sans-serif;font-weight:900;font-size:104px;line-height:1.12;max-width:1620px;letter-spacing:-.005em}
.full h1.m{font-size:88px}
.full .sub{margin-top:40px;font-size:44px;font-weight:700;line-height:1.3;color:#E4E7F3;max-width:1500px}
.full .bar2{width:220px;height:14px;background:var(--gold);border-radius:8px;margin:44px 0 0}
.full .logo{position:absolute;right:110px;top:70px;height:250px;background:#fff;padding:16px 20px;border-radius:22px;box-shadow:0 12px 40px -12px rgba(0,0,0,.5)}
.full .dayb{position:absolute;right:120px;bottom:90px;font-family:'League Spartan',sans-serif;font-weight:900;font-size:240px;line-height:1;color:rgba(255,255,255,.08)}
.agenda{display:grid;grid-template-columns:1fr 1fr;gap:18px 40px;counter-reset:a}
.agenda div{display:flex;align-items:center;gap:22px;background:#fff;border-radius:18px;padding:18px 26px;font-size:33px;font-weight:800;box-shadow:0 10px 30px -20px rgba(22,24,41,.45);line-height:1.2}
.agenda div::before{counter-increment:a;content:counter(a,decimal-leading-zero);font-family:'IBM Plex Mono',monospace;font-weight:700;color:var(--orange);font-size:34px}
`;

function frame(s, n, inner) {
  const chip = s.qb ? '<span class="chip qb">QuickBooks Lesson</span>' : (s.chip ? `<span class="chip">${esc(s.chip)}</span>` : '');
  return `<div class="bg"></div><div class="top"><div class="ttl"><h1 class="${s.title.length > 50 ? 'long' : ''}">${md(s.title)}</h1><span class="acc"></span></div>${chip}</div>
  <div class="body ${/^<div class="(app|shot)/.test(inner) ? 'full-h' : ''}">${inner}</div>
  <div class="foot"><img src="${LOGO}"><span>Bookkeeping &amp; QuickBooks Training · Day ${DAY}</span><span class="pg">${n}</span></div>`;
}
const list = (items, cls = '') => `<ul class="b ${cls}">${items.map((x) => `<li>${md(x)}</li>`).join('')}</ul>`;
const size = (items, big = 5, mid = 7) => { const len = items.join('').length; return items.length > mid || len > 620 ? 'xs' : (items.length > big || len > 430 ? 'sm' : ''); };

/* 📗 the QuickBooks Online practice-view window: the left navigation and the top bar, the slide's click path opened and
   numbered (+ New and ⚙ open their menus, a left-nav menu lights up), and the screen itself: a form with its values, or
   the screen's layout in neutral placeholder bars (no made-up data). It's a practice view, not QuickBooks' own artwork. */
const NAV = ['Dashboard', 'Transactions', 'Sales', 'Expenses', 'Payroll', 'Reports', 'Taxes'];
const NEW_MENU = [['Customers', ['Invoice', 'Receive payment', 'Estimate', 'Credit memo', 'Sales receipt', 'Delayed charge']],
  ['Vendors', ['Expense', 'Check', 'Bill', 'Pay bills', 'Vendor credit', 'Purchase order']],
  ['Employees', ['Payroll', 'Single time activity', 'Weekly timesheet']],
  ['Other', ['Bank deposit', 'Transfer', 'Journal entry', 'Statement']]];
const GEAR_MENU = [['Your company', ['Account and settings', 'Manage users', 'Custom form styles', 'Chart of accounts']],
  ['Lists', ['All lists', 'Products and services', 'Recurring transactions', 'Attachments']],
  ['Tools', ['Reconcile', 'Audit log', 'Budgeting', 'Import data']]];
function qbo(pathText, inner, opts = {}) {
  const segs = String(pathText || '').split('→').map((x) => x.replace(/\(.*?\)/g, '').trim()).filter(Boolean);
  const first = (segs[0] || '').replace(/^⚙\s*/, '').replace(/^Settings$/, '⚙');
  const isNew = /^\+\s*New/.test(segs[0] || ''), isGear = /^⚙/.test(segs[0] || '') || /^Reconcile$/.test(segs[0] || '');
  const navOn = NAV.find((n) => first.toLowerCase().startsWith(n.toLowerCase().replace(/s$/, ''))) || (/^Report/.test(first) ? 'Reports' : '');
  let k = 0; const mk = () => `<span class="mk">${++k}</span>`;
  const nav = `<div class="nav"><div class="brand"><i></i>QBO Practice</div><div class="newb ${isNew ? 'on' : ''}">+ New${isNew ? mk() : ''}</div>${NAV.map((n) => `<div class="it ${n === navOn ? 'on' : ''}">${n}${n === navOn ? mk() : ''}</div>`).join('')}</div>`;
  const gearMk = isGear ? mk() : '';
  const top = `<div class="topb"><span class="co">${esc(opts.company || 'Practice company')}</span><span class="srch">🔍 Search</span><span class="gear ${isGear ? 'on' : ''}">⚙${gearMk}</span><span class="pv">Practice view</span></div>`;
  // the open menu, with the next click lit
  const rest = segs.slice(1);
  let menu = '';
  const target = (rest[0] || '').toLowerCase();
  const pick = (cols, left, topPx) => `<div class="menu" style="left:${left}px;top:${topPx}px;grid-template-columns:repeat(${cols.length},auto)">${cols.map(([h, items]) => `<div class="c"><b>${h}</b>${items.map((it) => { const on = target && it.toLowerCase().startsWith(target.split(' ')[0]) && target.startsWith(it.toLowerCase().slice(0, Math.min(it.length, target.length))); return `<div class="${on ? 'on' : ''}">${esc(it)}${on ? mk() : ''}</div>`; }).join('')}</div>`).join('')}</div>`;
  // a form slide shows the screen already open: the path is numbered, but no menu covers the form
  if (opts.noMenu) menu = '';
  else if (isNew) menu = pick(NEW_MENU, 236, 96);
  else if (isGear && !/^Reconcile$/.test(segs[0])) menu = pick(GEAR_MENU, -1, 70).replace('style="left:-1px;', 'style="right:18px;');
  const shown = menu ? segs.slice(menu.includes('class="on"') ? 2 : 1) : segs.slice(navOn || isNew || isGear ? 1 : 0);
  const crumb = segs.length ? `<div class="crumb">${segs.map((x, i) => `${i ? '<span class="ar">→</span>' : ''}<span>${esc(x)}</span>`).join('')}</div>` : '';
  const rem = shown.length ? `<div class="crumb">${shown.map((x, i) => `${i ? '<span class="ar">→</span>' : ''}${mk()}<span>${esc(x)}</span>`).join('')}</div>` : crumb;
  // with a menu open, the rest of the path is a "Then" strip at the foot of the screen (the menu covers the top)
  if (menu) return `<div class="app">${nav}${top}<div class="main">${inner}${shown.length ? `<div class="crumb then"><b>Then</b>${shown.map((x, i) => `${i ? '<span class="ar">→</span>' : ''}${mk()}<span>${esc(x)}</span>`).join('')}</div>` : ''}</div>${menu}</div>`;
  return `<div class="app">${nav}${top}<div class="main">${rem}${inner}</div>${menu}</div>`;
}
// the screen's layout in neutral bars, by what the path opens
function skeleton(pathText, title) {
  const t = String(pathText || '') + ' ' + String(title || '');
  const bars = (ws) => ws.map((w) => w === 'btn' ? '<span class="btn"></span>' : w === 'obtn' ? '<span class="btn o"></span>' : `<span class="bar" style="width:${w}%"></span>`).join('');
  const rows = (n, cols, cells, hd) => `<div class="sk">${hd ? `<div class="row hd" style="grid-template-columns:${cols}">${bars(hd)}</div>` : ''}${Array.from({ length: n }, (_, i) => `<div class="row" style="grid-template-columns:${cols}">${bars(cells.map((c) => (typeof c === 'number' ? Math.max(30, c - (i * 13) % 35) : c)))}</div>`).join('')}</div>`;
  const tiles = (labels) => `<div class="sk"><div class="tiles">${labels.map((l) => `<div class="tile"><span class="lbl">${esc(l)}</span><span class="bar" style="width:70%;height:22px"></span></div>`).join('')}</div></div>`;
  const name = esc(String(pathText || '').split('→').pop().replace(/\(.*?\)/g, '').trim() || title);
  if (/reconcil/i.test(t)) return `<div class="h">${name}</div>${tiles(['Statement ending balance', 'Cleared balance', 'Beginning balance', 'Difference'])}${rows(5, '40px 1fr 1fr 2fr 1fr 1fr', ['obtn', 70, 60, 90, 60, 60], [80, 80, 80, 80, 80, 80])}`;
  if (/bank transactions|for review|connect account/i.test(t)) return `<div class="h">${/connect/i.test(t) ? 'Connect an account' : 'Bank transactions · For review'}</div>${tiles(['Checking', 'Savings', 'Business card', 'For review'])}${rows(5, '1fr 3fr 1fr 2fr 140px', [70, 90, 60, 80, 'btn'], [60, 60, 60, 60, 60])}`;
  if (/rule/i.test(t)) return `<div class="h">${name}</div>${rows(6, '1fr 2fr', [80, 90])}`;
  if (/report|audit log|transaction detail/i.test(t)) return `<div class="h">${name}</div>${tiles(['Report period', 'Accounting method', 'Compare', 'Run report'])}${rows(6, '3fr 1fr 1fr', [80, 60, 60], [60, 70, 70])}`;
  if (/payroll|employee|contractor|1099/i.test(t)) return `<div class="h">${name}</div>${rows(5, '2fr 1fr 1fr 1fr 140px', [80, 60, 60, 60, 'btn'], [60, 60, 60, 60, 60])}`;
  if (/sales tax/i.test(t)) return `<div class="h">${name}</div>${tiles(['Tax period', 'Taxable sales', 'Tax due', 'Due date'])}${rows(4, '2fr 1fr 1fr 140px', [80, 60, 60, 'btn'], [60, 60, 60, 60])}`;
  if (/settings|advanced|close the books|chart of accounts|manage users|recurring|products/i.test(t)) return `<div class="h">${name}</div>${rows(6, '1fr 2fr 140px', [70, 90, 'obtn'], [60, 60, 60])}`;
  return `<div class="h">${name}</div>${rows(3, '1fr 1fr 1fr', [80, 80, 80])}${rows(4, '3fr 1fr 1fr', [90, 60, 60], [60, 60, 60])}<div class="sk"><div class="row" style="grid-template-columns:1fr 160px 160px"><span></span><span class="btn o"></span><span class="btn"></span></div></div>`;
}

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
  steps: (s, n) => s.qb && s.path ? frame(s, n, `<div class="shot"><div class="steps qbs ${s.steps.length > 5 || s.steps.join('').length > 380 ? 'sm' : ''}">${s.steps.map((x) => `<div class="step"><span>${md(x)}</span></div>`).join('')}${s.note ? `<div class="note">${md(s.note)}</div>` : ''}</div>${qbo(s.path, skeleton(s.path, s.title), { company: spec.company })}</div>`)
    : frame(s, n, `${s.path ? `<div class="path">${md(s.path)}</div>` : ''}<div class="steps ${s.qb ? 'qbs' : ''} ${s.steps.length > 5 || s.steps.join('').length > 420 ? 'sm' : ''}">${s.steps.map((x) => `<div class="step"><span>${md(x)}</span></div>`).join('')}</div>${s.note ? `<div class="note">${md(s.note)}</div>` : ''}`),
  callout: (s, n) => frame(s, n, `<div class="call ${s.tone || 'rule'}"><div class="k">${esc({ warn: '⚠ Watch out', tip: '✔ Best practice', rule: '★ The rule' }[s.tone || 'rule'])}</div><p>${md(s.text)}</p>${s.bullets ? list(s.bullets) : ''}</div>`),
  journal: (s, n) => {
    const rows = s.lines.map((l) => `<tr><td class="${l.credit ? 'cr' : ''}">${md(l.account)}</td><td class="num">${esc(l.debit || '')}</td><td class="num">${esc(l.credit || '')}</td></tr>`).join('');
    const tot = (k) => s.lines.reduce((a, l) => a + (parseFloat(String(l[k] || '0').replace(/[$,]/g, '')) || 0), 0);
    const f = (x) => '$' + x.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    return frame(s, n, `<div class="je"><div class="hd"><span>Journal entry${s.date ? ' · ' + esc(s.date) : ''}</span><span>Debits = Credits</span></div><table><tr><th>Account</th><th class="num">Debit</th><th class="num">Credit</th></tr>${rows}<tr class="tot"><td>Totals</td><td class="num">${f(tot('debit'))}</td><td class="num">${f(tot('credit'))}</td></tr></table></div>${s.memo ? `<div class="memo">📝 ${md(s.memo)}</div>` : ''}${s.note ? `<div class="note">${md(s.note)}</div>` : ''}`);
  },
  form: (s, n) => s.path ? frame(s, n, qbo(s.path, `<div class="h">${esc(s.screen)}</div><div class="qbw"><div class="grid">${s.fields.map(([k, v], i) => `<div class="fld ${s.fields.length % 2 && i === s.fields.length - 1 ? 'wide' : ''}"><label>${esc(k)}</label><div>${esc(v)}</div></div>`).join('')}</div></div>${s.note ? `<div class="note">${md(s.note)}</div>` : ''}`, { company: spec.company, noMenu: true }))
    : frame(s, n, `${s.path ? `<div class="path">${md(s.path)}</div>` : ''}<div class="qbw"><div class="bar"><i></i>${esc(s.screen)}<span class="tag">QuickBooks Online · practice view</span></div><div class="grid">${s.fields.map(([k, v], i) => `<div class="fld ${s.fields.length % 2 && i === s.fields.length - 1 ? 'wide' : ''}"><label>${esc(k)}</label><div>${esc(v)}</div></div>`).join('')}</div></div>${s.note ? `<div class="note">${md(s.note)}</div>` : ''}`),
  terms: (s, n) => frame(s, n, `<div class="terms">${s.items.map((t) => `<div class="term"><b>${md(t.term)}</b><span>${md(t.def)}</span></div>`).join('')}</div>`),
};

(async () => {
  fs.mkdirSync(outDir, { recursive: true });
  const b = await chromium.launch();
  const pg = await b.newPage({ viewport: { width: W, height: H } });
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
