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
/* 🎨 a small icon library: bold stroke icons on a 24-grid, picked from the slide's own words (pickIcon) */
const ICONS = {
  bank: '<path d="M3 10 12 4l9 6"/><path d="M5 10v8M9.5 10v8M14.5 10v8M19 10v8"/><path d="M3 20h18"/>',
  shield: '<path d="M12 3 5 6v5c0 5 3 8 7 10 4-2 7-5 7-10V6z"/><path d="m9 12 2 2 4-4"/>',
  chart: '<path d="M4 20V4"/><path d="M4 20h16"/><path d="M8 16v-4M12 16V8M16 16v-6"/>',
  doc: '<path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5"/><path d="M10 13h6M10 17h6"/>',
  receipt: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6M9 16h4"/>',
  people: '<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.5 2.7-6 6-6s6 2.5 6 6"/><circle cx="17" cy="9" r="2.6"/><path d="M16 14c3 0 5 2.2 5 5"/>',
  truck: '<path d="M2 7h11v9H2z"/><path d="M13 10h4l3 3v3h-7"/><circle cx="6" cy="18" r="2"/><circle cx="17" cy="18" r="2"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/><path d="M8 14h3v3H8z"/>',
  scale: '<path d="M12 4v16M7 20h10"/><path d="M4 7h16"/><path d="m4 7-3 6a3 3 0 0 0 6 0zM20 7l-3 6a3 3 0 0 0 6 0z"/>',
  coins: '<ellipse cx="9" cy="7" rx="6" ry="3"/><path d="M3 7v4c0 1.7 2.7 3 6 3s6-1.3 6-3V7"/><path d="M9 14v3c0 1.7 2.7 3 6 3s6-1.3 6-3v-4c0-1.7-2.7-3-6-3"/>',
  check: '<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',
  warn: '<path d="M12 3 2 20h20z"/><path d="M12 10v4M12 17v.5"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9 7 7M17 17l2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1"/>',
  search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5"/>',
  card: '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20M6 15h4"/>',
  badge: '<rect x="4" y="3" width="16" height="18" rx="2"/><circle cx="12" cy="10" r="3"/><path d="M7.5 18c.8-2.4 2.5-3.5 4.5-3.5s3.7 1.1 4.5 3.5"/>',
  percent: '<path d="M19 5 5 19"/><circle cx="7" cy="7" r="2.5"/><circle cx="17" cy="17" r="2.5"/>',
  lock: '<rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/><path d="M12 14v3"/>',
  link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7L11.5 6.8"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1.5-1.5"/>',
  book: '<path d="M4 4h6a2 2 0 0 1 2 2v14a2 2 0 0 0-2-2H4z"/><path d="M20 4h-6a2 2 0 0 0-2 2v14a2 2 0 0 1 2-2h6z"/>',
  flag: '<path d="M5 21V4"/><path d="M5 4h12l-2 4 2 4H5"/>',
  repeat: '<path d="M4 11V9a3 3 0 0 1 3-3h12"/><path d="m16 3 3 3-3 3"/><path d="M20 13v2a3 3 0 0 1-3 3H5"/><path d="m8 21-3-3 3-3"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
  star: '<path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.3 6.5 20.2l1-6.2L3 9.6l6.2-.9z"/>',
  gavel: '<path d="m14 4 6 6M11 7l6 6M12.5 5.5l-4 4 6 6 4-4"/><path d="m9.5 12.5-6.5 6.5"/><path d="M13 21h8"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  ledger: '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M12 3v18M7 8h2M7 12h2M15 8h2M15 12h2"/>',
  box: '<path d="m12 3 9 5v8l-9 5-9-5V8z"/><path d="m3 8 9 5 9-5M12 13v8"/>',
  arrows: '<path d="M4 8h14l-3-3M20 16H6l3 3"/>',
  home: '<path d="m3 11 9-7 9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5"/>',
};
const KEYS = [
  [/trust|iolta|client fund|1\.15|ctapp|retainer/i, 'scale'], [/secur|mfa|password|login|confiden|breach|protect|access/i, 'lock'],
  [/bank feed|bank rule|bank|deposit|statement|transfer/i, 'bank'], [/reconcil|match|tie out|difference/i, 'check'],
  [/payroll|employee|wage|w-2|timesheet|paycheck/i, 'badge'], [/sales tax|1099|tax|irs|cdtfa|edd|w-9|percent|%/i, 'percent'],
  [/report|p&l|profit|balance sheet|chart|trend|dashboard|kpi/i, 'chart'], [/invoice|estimate|sales receipt|credit memo|statement/i, 'doc'],
  [/receipt|bill|expense|purchase/i, 'receipt'], [/vendor|supplier|contractor/i, 'truck'], [/customer|client|people|user|accountant|team/i, 'people'],
  [/card|credit card|processor|stripe|square|fee/i, 'card'], [/journal|debit|credit|entry|ledger|account|equity|asset|liabilit/i, 'ledger'],
  [/close|month-end|year-end|period|date|calendar|deadline|due|weekly|daily|routine/i, 'calendar'], [/recurring|repeat|again/i, 'repeat'],
  [/review|find|search|detect|check|audit|look/i, 'search'], [/setting|setup|set up|gear|configure|preferences/i, 'gear'],
  [/product|service|item|inventory/i, 'box'], [/email|send|portal|message|route|marisol|ask/i, 'mail'], [/rule|policy|never|always|must/i, 'gavel'],
  [/cash|money|pay|payment|income|revenue|\$/i, 'coins'], [/learn|term|read|guide|lesson|objective/i, 'book'], [/goal|aim|target/i, 'target'],
];
// one slide doesn't repeat an icon: the first matching icon not used yet, else a spare one (USED resets per slide)
let USED = new Set();
const SPARE = ['target', 'check', 'flag', 'star', 'book', 'search', 'link', 'clock', 'shield', 'home', 'user', 'gear'];
const pickIcon = (t, fb = 'flag') => { const x = String(t || '').replace(/\*\*|`/g, ''); let k = KEYS.filter(([re]) => re.test(x)).map(([, k]) => k).find((k) => !USED.has(k));
  if (!k) k = [fb].concat(SPARE).find((k) => !USED.has(k)) || fb; USED.add(k); return k; };
const icon = (k, cls = '') => `<svg class="ico ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[k] || ICONS.flag}</svg>`;
const CHEV = '<svg class="chev" viewBox="0 0 40 60" aria-hidden="true"><path d="M8 6l22 24L8 54" fill="none" stroke="#F59E0B" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const rowsOf = (items) => { const n = items.length, per = n <= 3 ? n : n === 4 ? 2 : 3; const out = []; for (let i = 0; i < n; i += per) out.push(items.slice(i, i + per)); return out; };
const takeaway = (t) => t ? `<div class="take"><span class="take-k">${icon('star')}Key takeaway</span><p>${md(t)}</p></div>` : '';

const CSS = `
*{box-sizing:border-box;margin:0;padding:0}
:root{--navy:#1A2238;--deep:#111827;--soft:#2B3654;--orange:#D97724;--odeep:#A85A16;--osoft:#E8B84B;--gold:linear-gradient(135deg,#E8B84B 0%,#D49A2A 100%);
  --ink:#1B1E2E;--line:#DCE0EA;--green:#2E7D4F;--greenbg:#E6F3EA;--red:#9B3A30;--redbg:#F8E7E4;--blue:#1E40AF;--bluebg:#E5ECFB}
body{width:2160px;height:1080px;overflow:hidden;font-family:'League Spartan',sans-serif;color:var(--ink);background:#F4F5FA;position:relative}
.bg{position:absolute;inset:0;background:radial-gradient(1200px 700px at 100% 100%,rgba(219,132,55,.20),transparent 60%),radial-gradient(1000px 600px at 0% 0%,rgba(60,66,104,.16),transparent 60%),#F6F7FB}
.top{position:absolute;left:0;right:0;top:0;height:140px;background:radial-gradient(700px 240px at 100% 0%,rgba(232,184,75,.22),transparent 70%),var(--navy);display:flex;align-items:center;justify-content:center;padding:0 90px;gap:28px}
.top .chip{position:absolute;right:90px;top:50%;transform:translateY(-50%)}
.top::after{content:"";position:absolute;left:0;right:0;bottom:-6px;height:6px;background:var(--orange)}
.top .ttl{min-width:0;max-width:1540px;display:flex;flex-direction:column;align-items:center;text-align:center}
.top.has-chip .ttl{max-width:1180px}
.top .acc{display:block;width:140px;height:7px;border-radius:4px;background:#F59E0B;margin-top:14px}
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

/* ─── Centered Big & Bold + Visuals (LSH Academy View 3) ─── */
.ico{width:1em;height:1em;flex:0 0 auto}
.body.ctr{align-items:center;text-align:center;gap:30px}
.lead.c{font-size:50px;font-weight:800;line-height:1.2;color:#0F172A;margin:0;max-width:1800px;text-align:center}
.take{display:flex;flex-direction:column;align-items:center;gap:8px;max-width:1720px;background:#FFFBEB;border:4px solid #F59E0B;border-radius:24px;padding:18px 44px;box-shadow:0 14px 34px -22px rgba(217,119,6,.65)}
.take-k{display:inline-flex;align-items:center;gap:10px;font-weight:900;font-size:24px;letter-spacing:.14em;text-transform:uppercase;color:#B45309}
.take-k .ico{font-size:30px;color:#D97706}
.take p{font-size:36px;font-weight:800;line-height:1.28;color:#0F172A;text-align:center}
/* bullets: numbered icon cards, linked by gold chevrons */
.flow{display:flex;flex-direction:column;gap:26px;align-items:center;width:100%}
.flow-row{display:flex;align-items:center;justify-content:center;gap:10px;width:100%}
.chev{width:34px;height:50px;flex:0 0 34px}
.ic-card{position:relative;display:flex;align-items:center;gap:26px;text-align:left;background:#fff;border:2px solid #CBD5E1;border-radius:24px;padding:24px 30px 24px 26px;box-shadow:0 16px 36px -24px rgba(15,23,42,.55);width:600px;min-height:190px}
.flow.w4 .ic-card{width:860px}.flow.w1 .ic-card{width:1300px}.flow.w2 .ic-card{width:860px}
.ic-card .ic{position:relative;flex:0 0 104px;height:104px;border-radius:50%;background:#0F172A;color:#F59E0B;display:flex;align-items:center;justify-content:center;font-size:56px;box-shadow:inset 0 0 0 5px #1E293B,0 0 0 4px #FDE68A}
.ic-card .no{position:absolute;right:-8px;top:-8px;width:46px;height:46px;border-radius:50%;background:linear-gradient(135deg,#F59E0B,#D97706);color:#0F172A;font-weight:900;font-size:26px;display:flex;align-items:center;justify-content:center;padding-top:4px;border:4px solid #fff}
.ic-card .tx{font-size:42px;font-weight:700;line-height:1.25;color:#1E293B}
.flow.sm .ic-card .tx{font-size:35px}.flow.sm .ic-card{min-height:150px;padding:18px 26px 18px 22px}
.flow.sm .ic-card .ic{flex-basis:92px;height:92px;font-size:48px}
/* two: a comparison diagram */
.vs{display:grid;grid-template-columns:1fr 150px 1fr;align-items:stretch;gap:0;width:100%}
.vs-card{background:#fff;border:2px solid #CBD5E1;border-radius:26px;overflow:hidden;box-shadow:0 16px 40px -24px rgba(15,23,42,.55);display:flex;flex-direction:column;text-align:left}
.vs-h{display:flex;align-items:center;justify-content:center;gap:20px;padding:22px 30px;background:#0F172A;color:#fff}
.vs-card.r .vs-h{background:linear-gradient(135deg,#D97706,#B45309)}
.vs-h .ico{font-size:54px;color:#F59E0B}.vs-card.r .vs-h .ico{color:#FFFBEB}
.vs-h h2{font-weight:900;font-size:44px;line-height:1.05;color:#fff;padding-top:6px}
.vs-h h2 b{color:#fff}
.vs-card ul{list-style:none;display:flex;flex-direction:column;gap:14px;padding:24px 32px 26px}
.vs-card li{display:flex;gap:18px;align-items:flex-start;font-size:40px;font-weight:700;line-height:1.25;color:#1E293B}
.vs-card li .ico{font-size:36px;margin-top:2px;color:#10B981}
.vs-card.r li .ico{color:#D97706}
.vs.sm .vs-card li{font-size:35px}.vs.sm .vs-card ul{gap:10px;padding:18px 30px 20px}
.vs-mid{display:flex;align-items:center;justify-content:center;position:relative}
.vs-mid::before{content:"";position:absolute;top:8%;bottom:8%;left:50%;width:6px;margin-left:-3px;background:repeating-linear-gradient(180deg,#F59E0B 0 18px,transparent 18px 32px)}
.vs-mid span{position:relative;width:120px;height:120px;border-radius:50%;background:#0F172A;color:#F59E0B;border:6px solid #F59E0B;font-weight:900;font-size:44px;display:flex;align-items:center;justify-content:center;padding-top:6px;box-shadow:0 12px 28px -12px rgba(15,23,42,.6)}
/* callout: a big emblem, the rule centered, its points as icon cards */
.cl{display:flex;flex-direction:column;align-items:center;gap:26px;width:100%}
.cl-em{display:flex;align-items:center;gap:26px}
.cl-ring{width:150px;height:150px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:84px;color:#fff;background:#0F172A;box-shadow:0 0 0 10px #FDE68A,0 18px 40px -16px rgba(15,23,42,.6)}
.cl.warn .cl-ring{background:#EF4444;box-shadow:0 0 0 10px #FECACA,0 18px 40px -16px rgba(239,68,68,.6)}
.cl.tip .cl-ring{background:#10B981;box-shadow:0 0 0 10px #A7F3D0,0 18px 40px -16px rgba(16,185,129,.6)}
.cl-k{font-weight:900;font-size:32px;letter-spacing:.16em;text-transform:uppercase;color:#0F172A;background:#fff;border:3px solid #0F172A;border-radius:999px;padding:14px 30px 10px}
.cl.warn .cl-k{color:#B91C1C;border-color:#EF4444}.cl.tip .cl-k{color:#047857;border-color:#10B981}
.cl-t{font-size:58px;font-weight:800;line-height:1.24;color:#0F172A;max-width:1800px}
.cl-row{display:flex;gap:24px;justify-content:center;width:100%}
.cl-card{flex:1 1 0;max-width:470px;display:flex;flex-direction:column;align-items:center;gap:14px;background:#fff;border:2px solid #CBD5E1;border-top:8px solid #0F172A;border-radius:22px;padding:22px 22px 24px;box-shadow:0 14px 32px -22px rgba(15,23,42,.5)}
.cl.warn .cl-card{border-top-color:#EF4444}.cl.tip .cl-card{border-top-color:#10B981}
.cl-card .ico{font-size:64px;color:#D97706}
.cl-card span{font-size:39px;font-weight:700;line-height:1.24;color:#1E293B}
.cl-row.n5 .cl-card span{font-size:35px}
/* terms: an icon-badge card grid */
.tg{display:flex;flex-direction:column;gap:26px;align-items:center;width:100%}
.tg-row{display:flex;gap:26px;justify-content:center;width:100%}
.tm-card{width:620px;display:flex;flex-direction:column;align-items:center;gap:12px;background:#fff;border:2px solid #CBD5E1;border-radius:24px;padding:24px 28px 26px;box-shadow:0 16px 36px -24px rgba(15,23,42,.55)}
.tm-card .ic{width:92px;height:92px;border-radius:50%;background:#0F172A;color:#F59E0B;display:flex;align-items:center;justify-content:center;font-size:50px;box-shadow:0 0 0 5px #FDE68A}
.tm-card b{font-size:42px;line-height:1.05;color:#0F172A;padding-top:4px}
.tm-card span{font-size:34px;font-weight:700;line-height:1.28;color:#334155}
/* agenda: a numbered timeline */
.tl{display:flex;flex-direction:column;gap:36px;width:100%}
.tl-row{position:relative;display:grid;gap:30px}
.tl-row::before{content:"";position:absolute;left:4%;right:4%;top:44px;height:8px;border-radius:4px;background:linear-gradient(90deg,#0F172A,#F59E0B)}
.ag-node{position:relative;display:flex;flex-direction:column;align-items:center;gap:14px}
.ag-node .dot{width:96px;height:96px;border-radius:50%;background:#0F172A;color:#F59E0B;border:7px solid #F59E0B;font-family:'IBM Plex Mono',monospace;font-weight:700;font-size:38px;display:flex;align-items:center;justify-content:center;box-shadow:0 10px 24px -10px rgba(15,23,42,.6)}
.ag-node .lb{display:flex;align-items:center;gap:14px;background:#fff;border:2px solid #CBD5E1;border-radius:18px;padding:14px 22px 12px;font-size:38px;font-weight:800;line-height:1.2;color:#0F172A;box-shadow:0 12px 28px -20px rgba(15,23,42,.5)}
.ag-node .lb .ico{font-size:38px;color:#D97706;margin-top:-4px}
/* cover and section: centered, with a visual emblem */
.cv{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:60px 160px 80px}
.cv .kick{margin-bottom:18px}
.cv h1{max-width:1560px}
.cv .bar2{margin:32px auto 0}
.cv .sub{margin-top:30px;max-width:1600px}
.full .cv .logo{top:56px;height:190px}
.emb{display:flex;align-items:center;gap:30px;margin-bottom:34px}
.emb .chv{display:flex;gap:4px;opacity:.9}
.emb .chv svg{width:30px;height:46px}
.emb .ring{position:relative;width:230px;height:230px;border-radius:50%;display:flex;align-items:center;justify-content:center;background:radial-gradient(circle at 50% 40%,#1E293B,#0F172A);border:10px solid #F59E0B;box-shadow:0 0 0 14px rgba(245,158,11,.18),0 24px 60px -20px rgba(0,0,0,.7);color:#F59E0B;font-size:118px}
.emb .ring .num{position:absolute;bottom:-26px;left:50%;transform:translateX(-50%);background:linear-gradient(135deg,#F59E0B,#D97706);color:#0F172A;font-family:'IBM Plex Mono',monospace;font-weight:700;font-size:34px;padding:6px 22px;border-radius:999px;border:5px solid #0F172A}
.journey{display:flex;align-items:center;gap:0;margin-top:56px}
.journey .jn{display:flex;flex-direction:column;align-items:center;gap:10px;width:200px}
.journey .jc{width:110px;height:110px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:56px;color:#CBD5E1;background:rgba(255,255,255,.06);border:5px solid rgba(203,213,225,.45)}
.journey .jn.on .jc{color:#0F172A;background:linear-gradient(135deg,#F59E0B,#D97706);border-color:#FDE68A;box-shadow:0 0 0 10px rgba(245,158,11,.25)}
.journey .jn.done .jc{color:#F59E0B;border-color:#F59E0B}
.journey .jl{font-weight:900;font-size:26px;letter-spacing:.14em;text-transform:uppercase;color:#CBD5E1}
.journey .jn.on .jl{color:#F59E0B}
.journey .jline{width:70px;height:6px;border-radius:3px;background:rgba(203,213,225,.35);margin-bottom:40px}
`;

function frame(s, n, inner) {
  const chip = s.qb ? '<span class="chip qb">QuickBooks Lesson</span>' : (s.chip ? `<span class="chip">${esc(s.chip)}</span>` : '');
  return `<div class="bg"></div><div class="top${chip ? ' has-chip' : ''}"><div class="ttl"><h1 class="${s.title.length > 50 ? 'long' : ''}">${md(s.title)}</h1><span class="acc"></span></div>${chip}</div>
  <div class="body ${/^<div class="(app|shot)/.test(inner) ? 'full-h' : /^<!--ctr-->/.test(inner) ? 'ctr' : ''}">${inner}</div>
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
  cover: (s) => `<div class="full"><div class="cv"><img class="logo" src="${LOGO}"><div class="kick">Bookkeeping &amp; QuickBooks Training · Day ${DAY}</div><h1 class="${s.title.length > 40 ? 'm' : ''}">${md(s.title)}</h1><div class="bar2"></div><div class="sub">${md(s.subtitle || '')}</div>
    <div class="journey">${['book', 'bank', 'receipt', 'check', 'chart'].map((k, i) => `${i ? '<span class="jline"></span>' : ''}<div class="jn ${i + 1 === DAY ? 'on' : i + 1 < DAY ? 'done' : ''}"><span class="jc">${icon(k)}</span><span class="jl">Day ${i + 1}</span></div>`).join('')}</div></div></div>`,
  section: (s) => { const k = pickIcon(s.title + ' ' + (s.subtitle || ''), 'flag'), num = (String(s.kicker || '').match(/\d+/) || [''])[0];
    const chv = `<span class="chv">${CHEV.repeat(3)}</span>`;
    return `<div class="full"><div class="cv"><img class="logo" src="${LOGO}"><div class="emb">${chv}<span class="ring">${icon(k)}${num ? `<span class="num">${num.padStart(2, '0')}</span>` : ''}</span>${chv}</div><div class="kick">${esc(s.kicker || 'Section')}</div><h1 class="${s.title.length > 40 ? 'm' : ''}">${md(s.title)}</h1><div class="bar2"></div>${s.subtitle ? `<div class="sub">${md(s.subtitle)}</div>` : ''}</div></div>`; },
  agenda: (s, n) => { const per = s.items.length <= 4 ? s.items.length : s.items.length <= 8 ? 4 : 3, rows = []; for (let i = 0; i < s.items.length; i += per) rows.push(s.items.slice(i, i + per));
    return frame(s, n, `<!--ctr--><div class="tl">${rows.map((r, ri) => `<div class="tl-row" style="grid-template-columns:repeat(${per},1fr)">${r.map((x, j) => `<div class="ag-node"><span class="dot">${String(ri * per + j + 1).padStart(2, '0')}</span><span class="lb">${icon(pickIcon(x, 'book'))}<span>${md(x)}</span></span></div>`).join('')}</div>`).join('')}</div>`); },
  bullets: (s, n) => { const rows = rowsOf(s.bullets), w = rows[0].length, len = s.bullets.join('').length, sm = (s.lead && s.note) || len > 340 || s.bullets.length > 5 && w === 3 && (s.lead || s.note);
    let k = 0;
    return frame(s, n, `<!--ctr-->${s.lead ? `<div class="lead c">${md(s.lead)}</div>` : ''}<div class="flow ${w === 2 ? 'w2' : w === 1 ? 'w1' : ''} ${sm ? 'sm' : ''}">${rows.map((r) => `<div class="flow-row">${r.map((x, j) => { k++; return `${j ? CHEV : ''}<div class="ic-card"><span class="ic">${icon(pickIcon(x, ['target', 'check', 'flag', 'star', 'book', 'search'][k % 6]))}<span class="no">${k}</span></span><span class="tx">${md(x)}</span></div>`; }).join('')}</div>`).join('')}</div>${takeaway(s.note)}`); },
  two: (s, n) => { const many = Math.max(s.left.bullets.length, s.right.bullets.length), sm = many >= 5 || (s.lead && s.note && many >= 4);
    const card = (c, r) => `<div class="vs-card ${r ? 'r' : ''}"><div class="vs-h">${icon(pickIcon(c.h, r ? 'arrows' : 'check'))}<h2>${md(c.h)}</h2></div><ul>${c.bullets.map((x) => `<li>${icon(r ? 'arrows' : 'check')}<span>${md(x)}</span></li>`).join('')}</ul></div>`;
    return frame(s, n, `<!--ctr-->${s.lead ? `<div class="lead c">${md(s.lead)}</div>` : ''}<div class="vs ${sm ? 'sm' : ''}">${card(s.left, 0)}<div class="vs-mid"><span>VS</span></div>${card(s.right, 1)}</div>${takeaway(s.note)}`); },
  table: (s, n) => {
    const numCol = s.head.map((_, i) => s.rows.every((r) => /^[-$(]?[\d$,.()\s-]+%?\)?$|^—$|^$/.test(String(r[i] || ''))) && i > 0);
    const small = s.rows.length > 5 || JSON.stringify(s.rows).length > 520;
    return frame(s, n, `${s.lead ? `<div class="lead">${md(s.lead)}</div>` : ''}<table class="${small ? 'sm' : ''}"><tr>${s.head.map((h, i) => `<th class="${numCol[i] ? 'num' : ''}">${md(h)}</th>`).join('')}</tr>${s.rows.map((r) => `<tr>${r.map((c, i) => `<td class="${numCol[i] ? 'num' : ''}">${md(c)}</td>`).join('')}</tr>`).join('')}</table>${s.note ? `<div class="note">${md(s.note)}</div>` : ''}`);
  },
  steps: (s, n) => s.qb && s.path ? frame(s, n, `<div class="shot"><div class="steps qbs ${s.steps.length > 5 || s.steps.join('').length > 380 ? 'sm' : ''}">${s.steps.map((x) => `<div class="step"><span>${md(x)}</span></div>`).join('')}${s.note ? `<div class="note">${md(s.note)}</div>` : ''}</div>${qbo(s.path, skeleton(s.path, s.title), { company: spec.company })}</div>`)
    : frame(s, n, `${s.path ? `<div class="path">${md(s.path)}</div>` : ''}<div class="steps ${s.qb ? 'qbs' : ''} ${s.steps.length > 5 || s.steps.join('').length > 420 ? 'sm' : ''}">${s.steps.map((x) => `<div class="step"><span>${md(x)}</span></div>`).join('')}</div>${s.note ? `<div class="note">${md(s.note)}</div>` : ''}`),
  callout: (s, n) => { const t = s.tone || 'rule', b = s.bullets || [];
    return frame(s, n, `<!--ctr--><div class="cl ${t}"><div class="cl-em"><span class="cl-ring">${icon({ warn: 'warn', tip: 'check', rule: 'gavel' }[t])}</span><span class="cl-k">${{ warn: 'Watch out', tip: 'Best practice', rule: 'The rule' }[t]}</span></div><p class="cl-t">${md(s.text)}</p>${b.length ? `<div class="cl-row n${b.length}">${b.map((x) => `<div class="cl-card">${icon(pickIcon(x, t === 'warn' ? 'shield' : 'check'))}<span>${md(x)}</span></div>`).join('')}</div>` : ''}</div>`); },
  journal: (s, n) => {
    const rows = s.lines.map((l) => `<tr><td class="${l.credit ? 'cr' : ''}">${md(l.account)}</td><td class="num">${esc(l.debit || '')}</td><td class="num">${esc(l.credit || '')}</td></tr>`).join('');
    const tot = (k) => s.lines.reduce((a, l) => a + (parseFloat(String(l[k] || '0').replace(/[$,]/g, '')) || 0), 0);
    const f = (x) => '$' + x.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    return frame(s, n, `<div class="je"><div class="hd"><span>Journal entry${s.date ? ' · ' + esc(s.date) : ''}</span><span>Debits = Credits</span></div><table><tr><th>Account</th><th class="num">Debit</th><th class="num">Credit</th></tr>${rows}<tr class="tot"><td>Totals</td><td class="num">${f(tot('debit'))}</td><td class="num">${f(tot('credit'))}</td></tr></table></div>${s.memo ? `<div class="memo">📝 ${md(s.memo)}</div>` : ''}${s.note ? `<div class="note">${md(s.note)}</div>` : ''}`);
  },
  form: (s, n) => s.path ? frame(s, n, qbo(s.path, `<div class="h">${esc(s.screen)}</div><div class="qbw"><div class="grid">${s.fields.map(([k, v], i) => `<div class="fld ${s.fields.length % 2 && i === s.fields.length - 1 ? 'wide' : ''}"><label>${esc(k)}</label><div>${esc(v)}</div></div>`).join('')}</div></div>${s.note ? `<div class="note">${md(s.note)}</div>` : ''}`, { company: spec.company, noMenu: true }))
    : frame(s, n, `${s.path ? `<div class="path">${md(s.path)}</div>` : ''}<div class="qbw"><div class="bar"><i></i>${esc(s.screen)}<span class="tag">QuickBooks Online · practice view</span></div><div class="grid">${s.fields.map(([k, v], i) => `<div class="fld ${s.fields.length % 2 && i === s.fields.length - 1 ? 'wide' : ''}"><label>${esc(k)}</label><div>${esc(v)}</div></div>`).join('')}</div></div>${s.note ? `<div class="note">${md(s.note)}</div>` : ''}`),
  terms: (s, n) => frame(s, n, `<!--ctr--><div class="tg">${rowsOf(s.items).map((r) => `<div class="tg-row">${r.map((t) => `<div class="tm-card"><span class="ic">${icon(pickIcon(t.term + ' ' + t.def, 'book'))}</span><b>${md(t.term)}</b><span>${md(t.def)}</span></div>`).join('')}</div>`).join('')}</div>`),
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
    USED = new Set();
    await pg.setContent(`<!doctype html><html><head><meta charset="utf-8">${FONTS}<style>${CSS}</style></head><body>${L[s.layout](s, n)}</body></html>`);
    await pg.evaluate(() => document.fonts.ready);
    // content that runs past the frame is a mistake in the spec: report it
    const over = await pg.evaluate(() => {
      const bd = document.querySelector('.body'); if (!bd) return 0;
      const r = bd.getBoundingClientRect(); let max = 0;
      for (const el of bd.querySelectorAll('*')) { const e = el.getBoundingClientRect(); max = Math.max(max, e.bottom - r.bottom, r.top - e.top, e.right - r.right, r.left - e.left); }
      for (const el of document.querySelectorAll('.cv, .cv *')) { const e = el.getBoundingClientRect(); max = Math.max(max, e.bottom - 1080, -e.top, e.right - 2160, -e.left); }
      // text cut inside a card (a fixed-size box whose text runs past it)
      for (const el of bd.querySelectorAll('.ic-card, .vs-card, .tm-card, .cl-card, .ag-node')) max = Math.max(max, el.scrollHeight - el.clientHeight);
      return Math.round(max);
    });
    if (over > 4) problems.push(`slide ${n} (${s.layout}: ${s.title}) overflows by ${over}px`);
    await pg.screenshot({ path: path.join(outDir, `${n}.png`) });
  }
  await b.close();
  if (problems.length) { console.error(problems.join('\n')); process.exitCode = 2; }
  console.log(`rendered ${only.length || spec.slides.length} slides of day ${DAY}`);
})();
