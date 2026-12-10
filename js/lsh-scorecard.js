/* ============================================================
   🏅 LSH SCORECARD: THE STANDARD SCORECARD OF EVERY LINEAR LSH COURSE (all but Foundational Training)
   The same file in every course repo: change it in one, copy it to all. A course plugs in what it grades with one
   call, LSHScorecard.setup({...}) in its own js/<course>-scorecard-setup.js; everything else is here:

   📥 EVERY TRAINEE, BY THEMSELVES. A trainee the LSH Training Portal signs in gets an approved trainee:<id> record
      (the course's Worker); from then on they are on the Scorecard with nothing done by hand:
      · every trainee:<id> record is read (the store's list, then 100 at a time), and each one's other records (setup keys);
      · approved, not rejected, not archived, not merged into another account (merged:<id>), each counted once;
      · a key the list names with no record behind it (KV's list runs up to a minute behind a delete, a merged account
        removed) is left out, never taken for a failed read, so the trainee who registered meanwhile is still taken in;
        a read is failed only when a whole 100-key request went unanswered, and then the rows shown stay;
      · while the trainer's page is open it is read again once a minute, and redrawn only when something changed, so a
        new trainee, a new batch or a new score shows by itself (↻ Refresh reads at once).
   🏷 ONE BATCH PER DATE. Batch IDs are B + the date the batch started (MMDDYY): b 11-28-26, B112826, B281126 (day-first)
      and B11282026 are one batch, shown as B112826; a code that isn't a date is shown as typed.
   🏅 THE TRAINER'S PAGE (Admin → 🏅 Scorecards): a navy hero (the course, the batch picker, the count of trainees and
      passing, ⬇ Download, ↻ Refresh), 🏅 Scores (a row per trainee: each day's score, the Overall and the Result, sorted
      best first), then one trainee's card (the row picked, or the hero's picker): their days, each with its score,
      result and remark, and every graded piece under it with why it scored what it did.
   🙋 THE TRAINEE'S PAGE (🏅 My Scorecard): the pass mark, their Overall and Result, their row and their card.

   setup({
     course: "Lien Verification Training",        the hero's title line
     pass: 80,                                    the pass mark (a day's and the Overall's)
     days: () => [{n: 1, title: "…"}, …],          the course's days, in order
     keys: id => ["progress:" + id],              the other records of a trainee to read (with trainee:<id>)
     compute: (rec, extra) => ({                   rec: trainee:<id>; extra: {key: value} of keys(id)
       days: [{n, score, result, remark, pieces: [{name, sub, score, why: [], great: [], wrong: [], better: []}]}],
       overall, result                            score: 0–100 or null; result: "Passed", "Needs work", "In progress",
     }),                                          "Not started" (a day) or the course's own word for the whole
     list: prefix => keys,  getMany: keys => values (null where nothing; a failed 100-key request: null for each),
     me: () => ({rec, extra}) or a Promise of it (the signed-in trainee's own records), for 🏅 My Scorecard
     redraw: () => …                              redraws the page (the course's render())
     (optional) set: (key, obj) => Promise         saves a record (the trainer's feedback); else sharedSet, else api()
     (optional) dims: [{id, icon, label}]          the rubric's dimensions (default: the Case Management rubric's four)
     (optional) dimsOf: piece => ["pc", …]         a piece's dimensions (default: piece.dims, else read from its name)
     (optional) focus: {id, label, note}           a rubric dimension shown as its own pill and ranking column (Academy layout);
                                                  kicker: "…" a line after the course in the header; a day may carry `law` (a line under it)
     (optional) layout: "academy"                 the trainer's page as the LSH Academy Batch Sheet (header actions, pickers,
                                                  summary pills, tabs, collapsible days, the cohort ranking); onTab: t => … on a tab change
     (optional) show: v => "4.5", unit: "1–5", passText: "3.5 / 5"   how a 0–100 score is shown, its column label and the
                                                  pass mark as shown (default: a percentage, "%" and "<pass>%")
   })
   A day may also carry `progress` (a line such as "📚 Slides 12 / 30") and a piece `dims`. And, as Case Management's Scorecard has them (the standard every course follows):
   💬 TRAINER FEEDBACK on each graded piece: a trainer writes it under the piece on the trainee's card (Save); it is kept
      in scfb:<id> ({pieces: {"<day>|<piece>": {text, at}}}: a trainer writes it, the trainee only reads it: each course's
      Worker lets a trainee read their own scfb:<id> and refuses their write) and the trainee reads it on 🏅 My Scorecard.
   📐 RUBRIC PROFILE on every card: each dimension's average over the graded pieces that feed it.
   📚 THE DAY'S PROGRESS on every card: the day's own progress line (a day's `progress`, e.g. "📚 Slides 12 / 30") and how
      many of its graded pieces are done.
   ============================================================ */
(function(){
"use strict";
if(typeof window === "undefined" || window.LSHScorecard) return;
const E = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"})[c]);
const fin = v => typeof v === "number" && isFinite(v);
const pct = v => !fin(v) ? "—" : C && C.show ? C.show(v) : Math.max(0, Math.min(100, Math.round(v))) + "%";
const csvN = v => C && C.show ? C.show(v) : Math.round(v);
const unit = () => (C && C.unit) || "%";
const passTxt = () => (C && C.passText) || (((C && C.pass) || 80) + "%");
let C = null;   // the course's setup

/* ---------- 🏷 the Batch ID: B + MMDDYY, whatever was typed (the same rule as every LSH platform's canonicalBatch) ---------- */
const realDay = (mm, dd, yy) => { const d = new Date(Date.UTC(2000 + yy, mm - 1, dd)); return mm >= 1 && mm <= 12 && dd >= 1 && d.getUTCMonth() === mm - 1; };
function canonicalBatch(raw){
  const v = String(raw || "").toUpperCase().replace(/[\s\-]/g, "");
  const m = /^B?(\d{2})(\d{2})(\d{4}|\d{2})(?:LSH[A-Z]*\d+)?$/.exec(v); if(!m) return "";
  const yy = m[3].slice(-2);
  if(!realDay(+m[1], +m[2], +yy) && !realDay(+m[2], +m[1], +yy)) return "";
  return "B" + m[1] + m[2] + yy;
}
// shown month-first: a batch saved day-first (the day over 12) shows as B + MMDDYY
function batchShow(b){
  const c = canonicalBatch(b);
  if(!c) return String(b || "").trim();
  return +c.slice(1, 3) > 12 ? "B" + c.slice(3, 5) + c.slice(1, 3) + c.slice(5) : c;
}

/* ---------- 📥 reading every trainee ---------- */
const S = {rows: null, loading: false, failed: false, at: 0, batch: "", pick: "", tab: "days", seen: new Set(), sig: ""};
const FRESH_MS = 60000, LOAD_MS = 45000;
const inTime = (p, ms) => Promise.race([p, new Promise((res, rej) => setTimeout(() => rej(new Error("timed out")), ms))]);
// a read where every 100-key request was answered: a failed request answers null for every one of its keys
const answered = (keys, got) => Array.isArray(got) && got.length === keys.length && keys.every((k, i) => i % 100 || got.slice(i, i + 100).some(v => v != null));
const asObj = v => { if(v && typeof v === "string"){ try{ v = JSON.parse(v); }catch(e){ return null; } } return v && typeof v === "object" ? v : null; };
async function loadAll(){
  if(!C || S.loading) return;
  S.loading = true; S.at = Date.now();
  const had = S.rows, bg = !!had;
  let rows = null;
  try{
    const keys = ((await inTime(Promise.resolve(C.list("trainee:")), LOAD_MS)) || []).map(k => typeof k === "string" ? k : k && (k.name || k.key)).filter(k => /^trainee:[^:]+$/.test(k || ""));
    const got = keys.length ? await inTime(Promise.resolve(C.getMany(keys)), LOAD_MS) : [];
    // a 100-key block that came back empty is asked once more; a short block (5 keys or fewer) still empty is keys the list
    // names with no record behind them (a merged account removed a moment ago, KV's list lagging), not a failed read
    for(let i = 0; Array.isArray(got) && i < keys.length; i += 100){
      const blk = keys.slice(i, i + 100); if(got.slice(i, i + 100).some(v => v != null)) continue;
      let again = null; try{ again = await inTime(Promise.resolve(C.getMany(blk)), LOAD_MS); }catch(e){}
      if(Array.isArray(again) && again.length === blk.length && again.some(v => v != null)) again.forEach((v, j) => { got[i + j] = v; });
      else if(blk.length <= 5) blk.forEach((k, j) => { got[i + j] = got[i + j] === undefined ? null : got[i + j]; });
      else throw new Error("the trainee records didn't come back");
    }
    if(keys.length && !(Array.isArray(got) && got.length === keys.length)) throw new Error("the trainee records didn't come back");
    // merged into another account: not a second row (merged:<id> = {into})
    let merged = new Set();
    try{ const mk = ((await inTime(Promise.resolve(C.list("merged:")), LOAD_MS)) || []).map(k => typeof k === "string" ? k : k && (k.name || k.key)).filter(Boolean);
      merged = new Set(mk.map(k => k.slice(7))); }catch(e){}
    const people = (got || []).map(asObj).filter(r => r && r.id && r.approved === true && !r.rejected && !r.archived && !merged.has(r.id));
    // (trainee:<id> is read again with the grades: it always exists, so a 100-key read that comes back all empty is a failed
    // one, never a block of trainees who simply have no grades yet)
    const want = []; people.forEach(r => ["trainee:" + r.id, "scfb:" + r.id].concat((C.keys ? C.keys(r.id) : []).filter(k => k !== "trainee:" + r.id && k !== "scfb:" + r.id)).forEach(k => want.push([r.id, k])));
    const vals = want.length ? await inTime(Promise.resolve(C.getMany(want.map(x => x[1]))), LOAD_MS * 2) : [];
    // a background read whose grades came back empty where the last read found some: failed, the rows shown stay
    if(bg && want.length && !answered(want, vals)) throw new Error("the grades didn't come back");
    const extra = {}; want.forEach(([id, k], i) => { (extra[id] = extra[id] || {})[k] = asObj(vals[i]); });
    rows = people.map(r => rowOf(r, extra[r.id] || {}));
  }catch(e){ rows = null; }
  S.loading = false;
  if(!rows){ if(!had){ S.failed = true; redraw(); } return; }
  S.failed = false;
  const sig = JSON.stringify(rows.map(r => [r.id, r.name, r.batch, r.c.overall, r.c.result, r.c.days.map(d => [d.score, d.result, d.progress, (d.pieces || []).map(p => p.score)]), r.fb]));
  S.rows = rows;
  if(sig !== S.sig){ S.sig = sig; redraw(); }
}
function rowOf(rec, extra){
  let c = null; try{ c = C.compute(rec, extra) || null; }catch(e){ console.warn("[scorecard]", rec.id, e); }
  c = c || {days: [], overall: null, result: "Not started"};
  c.days = Array.isArray(c.days) ? c.days : [];
  const fb = asObj((extra || {})["scfb:" + rec.id]) || {}; fb.pieces = fb.pieces && typeof fb.pieces === "object" ? fb.pieces : {};
  return {id: rec.id, name: rec.fullName || rec.name || rec.id, batch: batchShow(rec.batch), rec, extra, c, fb};
}
const onPage = () => !!document.querySelector(".lsc-page");
const typingFb = () => { const a = document.activeElement; return !!(a && a.closest && a.closest(".lsc-fb") && /^(TEXTAREA|INPUT)$/.test(a.tagName)); };
function redraw(force){ if(onPage() && C && typeof C.redraw === "function" && (force || !typingFb())) try{ C.redraw(); }catch(e){} }
// once a minute while the page is open (the course's page may not redraw by itself)
setInterval(() => { if(onPage() && document.querySelector(".lsc-admin") && !S.loading && Date.now() - S.at > FRESH_MS && !document.hidden) loadAll(); }, 15000);

/* ---------- 🏅 the trainer's page ---------- */
const days = () => (C && C.days ? C.days() : []) || [];
const tierOf = v => !fin(v) ? "none" : v >= (C.pass || 80) ? "ok" : v >= (C.pass || 80) - 15 ? "mid" : "bad";
const RES = {"Passed": "ok", "Needs work": "bad", "In progress": "mid", "Not started": "none"};
const resPill = t => `<span class="lsc-res lsc-${RES[t] || (/ready|pass|certif/i.test(t) ? "ok" : /work|fail/i.test(t) ? "bad" : /progress/i.test(t) ? "mid" : "none")}">${E(t || "Not started")}</span>`;
const dayOf = (r, n) => r.c.days.find(d => Number(d.n) === Number(n)) || {};
const shown = () => (S.rows || []).filter(r => !S.batch || r.batch === S.batch)
  .sort((a, b) => (fin(b.c.overall) - fin(a.c.overall)) || ((b.c.overall || 0) - (a.c.overall || 0)) || a.name.localeCompare(b.name));
function scoresHtml(rows, mine){
  const D = days();
  const nCols = 1 + (mine ? 0 : 1) + D.length + 2, letter = i => (i >= 26 ? String.fromCharCode(64 + Math.floor(i / 26)) : "") + String.fromCharCode(65 + i % 26);
  const letters = `<tr class="lsc-letters">${Array.from({length: nCols}, (_, i) => `<th${i === 0 ? ` class="lsc-name"` : ""}>${letter(i)}</th>`).join("")}</tr>`;
  const head = letters + `<tr class="lsc-head"><th class="lsc-name">Trainee</th>${mine ? "" : "<th>Batch</th>"}${D.map(d => `<th title="${E(d.title || "")}">Day ${E(d.n)} ${E(unit())}</th>`).join("")}<th>Overall ${E(unit())}</th><th>Result</th></tr>`;
  const body = rows.map(r => `<tr${mine ? "" : ` tabindex="0" onclick="LSHScorecard.pick('${E(r.id)}')" onkeydown="if(event.key==='Enter')LSHScorecard.pick('${E(r.id)}')"`} class="${r.id === S.pick ? "on" : ""}">
    <td class="lsc-name">${E(r.name)}</td>${mine ? "" : `<td>${E(r.batch)}</td>`}
    ${D.map(d => { const x = dayOf(r, d.n); return `<td class="lsc-n lsc-c lsc-v-${tierOf(x.score)}" title="${E((x.result || "Not started") + (x.remark ? " · " + x.remark : ""))}">${pct(x.score)}</td>`; }).join("")}
    <td class="lsc-n lsc-c lsc-v-${tierOf(r.c.overall)}"><b>${pct(r.c.overall)}</b></td><td class="lsc-resc">${resPill(r.c.result)}</td></tr>`).join("");
  return `<section class="lsc-sec" id="lsc-scores"><h3>🏅 Scores <span>${rows.length} trainee${rows.length === 1 ? "" : "s"}</span></h3>
    ${mine ? "" : `<p class="lsc-note">Click a trainee for their card. Hover a day for its result and what's left. ${E(passTxt())} passes.</p>`}
    <div class="lsc-wrap"><table class="lsc-t lsc-sheet"><thead>${head}</thead><tbody>${body || `<tr><td colspan="${nCols}" class="lsc-none">No approved trainee in this batch yet.</td></tr>`}</tbody></table></div>
    <p class="lsc-key">What each column measures: ${D.length ? `Day 1–${E(D[D.length - 1].n)} = the day's score, every activity of the day (one not done counts as 0); its graded pieces are in the trainee's card, 📅 Day scores; ` : ""}Overall = the average of the days; Result = a pass at ${E(passTxt())}.</p></section>`;
}
/* 📐 the rubric: the Case Management rubric's four dimensions unless the course gives its own */
const DIMS = () => (C && C.dims) || [
  {id: "pc", icon: "⏱", label: "Procedural Compliance & Timeliness"}, {id: "na", icon: "🔍", label: "Needs Assessment & Risk Identification"},
  {id: "cp", icon: "🗺", label: "Care/Action Plan Quality"}, {id: "cd", icon: "✉️", label: "Communication & Documentation"}];
// a piece's dimensions: the course's own (dimsOf, or the piece's dims), else read from what the piece is
function dimsOf(p){
  if(C && typeof C.dimsOf === "function"){ try{ const d = C.dimsOf(p); if(Array.isArray(d)) return d; }catch(e){} }
  if(Array.isArray(p.dims)) return p.dims;
  const t = `${p.name || ""} ${p.sub || ""}`.toLowerCase();
  if(/knowledge check|quick check|quiz|process question|test\b/.test(t)) return ["pc"];
  if(/email|letter|memo|note|message|follow.?up|outreach|response|draft|writ/.test(t)) return ["cd"];
  if(/net ?sheet|ledger|reconcil|audit|invoice|verif|lien|risk|complian/.test(t)) return ["na", "pc"];
  if(/call|roleplay|interview|negotiat|gatekeep|client/.test(t)) return ["cd", "na"];
  if(/plan|case|desk|lab|practice|skill|simulat|build|calendar|schedul/.test(t)) return ["cp", "na"];
  return ["cp"];
}
function rubricHtml(r){
  const acc = {}; r.c.days.forEach(d => (d.pieces || []).forEach(p => { if(!fin(p.score)) return; dimsOf(p).forEach(k => { (acc[k] = acc[k] || []).push(p.score); }); }));
  const rows = DIMS().map(x => { const v = acc[x.id] || []; return {x, n: v.length, avg: v.length ? v.reduce((a, b) => a + b, 0) / v.length : null}; });
  if(!rows.some(y => y.n)) return "";
  // the standard card's table: the dimension on the side, its average, then how it is made
  return `<table class="lsc-pt-t lsc-rubric"><colgroup><col class="lsc-c1"><col class="lsc-c2"><col></colgroup>
    <thead><tr class="lsc-pt-sec"><th colspan="3">📐 Rubric profile: every graded piece, by dimension</th></tr></thead><tbody>${rows.map(y =>
    `<tr><td class="lsc-pt-m lsc-rub-d">${E(y.x.icon || "")} ${E(y.x.label)}</td><td class="lsc-pt-v lsc-v-${tierOf(y.avg)}">${pct(y.avg)}<span class="lsc-bar"><i style="width:${fin(y.avg) ? Math.max(0, Math.min(100, Math.round(y.avg))) : 0}%"></i></span></td>
      <td class="lsc-pt-f">${y.n ? `The average of ${y.n} graded piece${y.n === 1 ? "" : "s"} that feed${y.n === 1 ? "s" : ""} it.` : "No graded piece that feeds it has a score yet."}</td></tr>`).join("")}</tbody></table>`;
}
const fmtDay = at => { try{ return at ? new Date(at).toLocaleDateString(undefined, {month: "short", day: "numeric"}) : ""; }catch(e){ return ""; } };
/* 💬 the trainer's feedback on one piece: a box for the trainer, the words for the trainee */
function fbHtml(r, d, p, mine){
  const k = `${d.n}|${p.name}`, f = r.fb.pieces[k];
  if(mine) return f && f.text ? `<div class="lsc-fb lsc-fb-read"><b>💬 From your trainer</b><p>${E(f.text)}</p>${f.at ? `<small>${E(fmtDay(f.at))}</small>` : ""}</div>` : "";
  return `<div class="lsc-fb" data-id="${E(r.id)}" data-k="${E(k)}"><b>💬 Your feedback to ${E(r.name.split(" ")[0])}</b>
    <textarea rows="2" placeholder="What they did well and what to work on (the trainee sees this on their Scorecard)">${E((f && f.text) || "")}</textarea>
    <span class="lsc-fb-row"><button type="button" onclick="LSHScorecard.saveFb(this)">💾 Save feedback</button><small class="lsc-fb-st">${f && f.at ? `Saved ${E(fmtDay(f.at))}` : ""}</small></span></div>`;
}
/* the trainee card, in the standard format of every LSH scorecard (Foundational's Batch Sheet card, as Case Management's
   Scorecard has it): the name and the pills in a navy band, then wide tables, each row a label on the side, its score and how */
// a day's results table is open when the day has a scored piece (as Foundational's days in detail), unless the reader closed
// or opened it: their choice is kept through a redraw
const OPEN = new Map(), isOpen = (k, dflt) => OPEN.has(k) ? OPEN.get(k) : dflt;
function whyTable(r, d, ps, mine){
  const cell = (ys, none) => (ys = (ys || []).filter(Boolean)).length ? `<ul>${ys.map(y => `<li>${E(y)}</li>`).join("")}</ul>` : `<i>${E(none)}</i>`;
  return `<div class="lsc-why-sw"><table class="lsc-parts lsc-why-t"><thead><tr><th>Activity</th><th>Score</th><th>🧾 Why this score</th><th>⭐ What you did great</th><th>❌ What was wrong</th><th>💡 What could have been done better</th></tr></thead>
    <tbody>${ps.map(p => { const sc = fin(p.score), fb = fbHtml(r, d, p, mine);
      return `<tr><th scope="row" class="lsc-parts-n"><b>${E(p.name)}</b>${p.sub ? `<small>${E(p.sub)}</small>` : ""}</th>
        <td class="lsc-parts-v"><b class="lsc-sbox lsc-v-${tierOf(p.score)}">${pct(p.score)}</b></td>
        <td class="lsc-w-why">${cell(p.why, "—")}</td><td class="lsc-w-great">${cell(p.great, sc ? "Nothing noted." : "—")}</td>
        <td class="lsc-w-wrong">${cell(p.wrong, sc ? (p.score >= 100 ? "Nothing — full marks." : "Nothing noted.") : "—")}</td><td class="lsc-w-better">${cell(p.better, sc ? "Keep the same approach." : "—")}</td></tr>
      ${fb ? `<tr class="lsc-fb-row-t"><td colspan="6">${fb}</td></tr>` : ""}`; }).join("")}</tbody></table></div>`;
}
function cardHtml(r, mine){
  const D = days(); r.fb = r.fb || {pieces: {}};
  const passed = r.c.days.filter(d => d.result === "Passed").length;
  const pill = (l, v, cls) => `<span class="lsc-pt-k${cls ? " " + cls : ""}">${E(l)} <b>${v}</b></span>`;
  const dayRow = d => { const x = dayOf(r, d.n), ps = x.pieces || [], done = ps.filter(p => fin(p.score)).length;
    const parts = ps.length ? whyTable(r, x.n != null ? x : d, ps, mine) : "";
    // the day's pieces in one line (as Case Management's card: "✍️ Knowledge Check 90% · …"), the detail under ▸ What makes up this score
    const line = ps.map(p => `${E(p.name)} <b class="lsc-v-${tierOf(p.score)}">${fin(p.score) ? pct(p.score) : "not done"}</b>`).join(" · ");
    return `<tr class="lsc-day"><td class="lsc-pt-m">Day ${E(d.n)}${d.title ? `: ${E(d.title)}` : ""}<span class="lsc-dres">${resPill(x.result || "Not started")}</span></td>
      <td class="lsc-pt-v lsc-v-${tierOf(x.score)}">${pct(x.score)}</td>
      <td class="lsc-pt-f"><p class="lsc-dayline">${x.progress ? `<span>${E(x.progress)}</span>` : ""}<span>🧩 ${done} of ${ps.length} graded piece${ps.length === 1 ? "" : "s"} done</span></p>
        ${line ? `<div class="lsc-pt-line">${line}</div>` : ""}${x.remark ? `<p class="lsc-remark">${E(x.remark)}</p>` : ""}
        ${parts || x.remark ? "" : `<p class="lsc-remark">Nothing graded on this day yet.</p>`}</td></tr>
      ${parts ? `<tr class="lsc-day-why"><td colspan="3"><details class="lsc-parts-d"${isOpen(r.id + "|" + d.n, done > 0) ? " open" : ""} ontoggle="LSHScorecard.toggled('${E(r.id)}|${E(d.n)}',this.open)"><summary><span class="lsc-pd-arr" aria-hidden="true"></span>Day ${E(d.n)}: what makes up this score</summary>${parts}</details></td></tr>` : ""}`; };
  return `<section class="lsc-sec lsc-card" id="lsc-card-${E(r.id)}"><h3 class="lsc-pt-h"><b class="lsc-pt-name">👤 ${E(r.name)}</b>${r.batch ? `<i>${E(r.batch)}</i>` : ""}
      ${pill("Overall", pct(r.c.overall), "lsc-v-" + tierOf(r.c.overall))}${pill("Days passed", `${passed} / ${D.length}`)}${pill("Pass mark", E(passTxt()))}${resPill(r.c.result)}</h3>
    <div class="lsc-pt-wrap">
    <table class="lsc-pt-t lsc-days"><colgroup><col class="lsc-c1"><col class="lsc-c2"><col></colgroup>
      <thead><tr class="lsc-pt-sec"><th colspan="3">📅 Day scores</th></tr></thead><tbody>
      <tr class="lsc-pt-all"><td class="lsc-pt-m">Overall<small class="lsc-dt">${E(r.c.result || "Not started")}</small></td><td class="lsc-pt-v lsc-v-${tierOf(r.c.overall)}">${pct(r.c.overall)}</td>
        <td class="lsc-pt-f">${passed} of the ${D.length} days passed. ${E(passTxt())} passes, a day and the course.</td></tr>
      ${D.map(dayRow).join("")}</tbody></table>
    ${rubricHtml(r)}</div></section>`;
}
function hero(title, sub, tools, chips){
  return `<div class="lsc-hero"><div><p class="lsc-k">Legal Support Help · ${E(C.course || "Training")}</p><h2>🏅 ${E(title)}</h2><p class="lsc-sub">${sub}</p>${tools ? `<div class="lsc-tools">${tools}</div>` : ""}</div>${chips ? `<div class="lsc-chips">${chips}</div>` : ""}</div>`;
}
/* 🎓 the LSH Academy Batch Sheet (setup layout: "academy"): a navy header with the actions, the batch and trainee pickers,
   summary score pills, then tabs (Daily Outputs & Day Scores, Task Tracker Evaluation, Knowledge Checks, Rubric Profile,
   Weekly Progress & Ranking). The same rows, the same handlers and the same records as the standard page. */
const isKC = p => /knowledge check|quick check|quiz|assessment|test\b/i.test(`${p.name || ""} ${p.sub || ""}`);
const avgOf = a => (a = a.filter(fin)).length ? a.reduce((x, y) => x + y, 0) / a.length : null;
function sumOf(r){
  const ps = []; r.c.days.forEach(d => (d.pieces || []).forEach(p => ps.push(Object.assign({day: d.n}, p))));
  const done = ps.filter(p => fin(p.score)).length;
  const fid = C.focus && C.focus.id, focus = fid ? avgOf(ps.filter(p => dimsOf(p).includes(fid)).map(p => p.score)) : null;
  return {ps, done, focus, assess: avgOf(ps.filter(isKC).map(p => p.score)), comply: ps.length ? done / ps.length * 100 : null,
    passed: r.c.days.filter(d => d.result === "Passed").length};
}
const AC_TABS = [["days", "Daily Outputs & Day Scores"], ["tasks", "Task Tracker Evaluation"], ["kc", "Knowledge Checks"], ["rubric", "Rubric Profile"], ["cohort", "Weekly Progress & Ranking"]];
const acPill = (l, v, raw) => `<span class="lsc-ac-pill lsc-ac-${tierOf(raw)}"><small>${E(l)}</small><b>${v}</b></span>`;
function acDays(r){
  const D = days();
  return D.map(d => { const x = dayOf(r, d.n), ps = x.pieces || [], done = ps.filter(p => fin(p.score)).length, k = r.id + "|" + d.n;
    const pass = (C.pass || 80), miss = ps.filter(p => !fin(p.score)), low = ps.filter(p => fin(p.score) && p.score < pass);
    const started = done > 0 || fin(x.score);
    const alert = started && (miss.length || low.length) ? `<div class="lsc-ac-alert" role="note"><b>⚠ ${miss.length + low.length} item${miss.length + low.length === 1 ? "" : "s"} to follow up</b><ul>${
      miss.map(p => `<li>${E(p.name)}: <b>missed</b> (not done, counts as 0)</li>`).join("")}${low.map(p => `<li>${E(p.name)}: <b>${pct(p.score)}</b>, under the ${E(passTxt())} pass mark</li>`).join("")}</ul></div>` : "";
    return `<details class="lsc-ac-day lsc-day"${isOpen(k, false) ? " open" : ""} ontoggle="LSHScorecard.toggled('${E(k)}',this.open)">
      <summary><span class="lsc-ac-dn">Day ${E(d.n)}</span><span class="lsc-ac-dt">${E(d.title || "")}</span>
        <span class="lsc-ac-meta">${x.progress ? `<span>${E(x.progress)}</span>` : ""}<span>🧩 ${done} / ${ps.length} done</span>${started && (miss.length || low.length) ? `<span class="lsc-ac-flag">⚠ ${miss.length + low.length}</span>` : ""}</span>
        <b class="lsc-sbox lsc-v-${tierOf(x.score)}">${pct(x.score)}</b>${resPill(x.result || "Not started")}<span class="lsc-ac-chev" aria-hidden="true"></span></summary>
      <div class="lsc-ac-body">${d.law ? `<p class="lsc-ac-law"><b>⚖ In a law firm</b>${E(d.law)}</p>` : ""}${x.remark ? `<p class="lsc-remark">${E(x.remark)}</p>` : ""}${alert}${ps.length ? whyTable(r, x.n != null ? x : d, ps, false) : `<p class="lsc-remark">Nothing graded on this day yet.</p>`}</div></details>`; }).join("");
}
function acTasks(r, s){
  if(!s.ps.length) return `<p class="lsc-ac-empty">No graded task yet.</p>`;
  const pass = C.pass || 80;
  return `<div class="lsc-wrap"><table class="lsc-t lsc-ac-tt"><thead><tr><th>Day</th><th class="lsc-name">Task</th><th>Score</th><th>Status</th><th>Trainer feedback</th></tr></thead><tbody>${s.ps.map(p => {
    const f = r.fb.pieces[`${p.day}|${p.name}`], st = !fin(p.score) ? ["bad", "Missed / not done"] : p.score >= pass ? ["ok", "Passed"] : ["mid", "Below pass mark"];
    return `<tr><td class="lsc-n">Day ${E(p.day)}</td><td class="lsc-name">${E(p.name)}${p.sub ? `<small>${E(p.sub)}</small>` : ""}</td><td class="lsc-n lsc-c lsc-v-${tierOf(p.score)}">${pct(p.score)}</td>
      <td class="lsc-n"><span class="lsc-res lsc-${st[0]}">${st[1]}</span></td><td>${f && f.text ? `💬 ${E(f.text.length > 90 ? f.text.slice(0, 90) + "…" : f.text)}` : `<i class="lsc-ac-mute">None yet: add it under the day in Daily Outputs</i>`}</td></tr>`; }).join("")}</tbody></table></div>`;
}
function acKC(r, s){
  const k = s.ps.filter(isKC);
  if(!k.length) return `<p class="lsc-ac-empty">No Knowledge Check graded yet.</p>`;
  return `<div class="lsc-ac-kcs">${k.map(p => `<div class="lsc-ac-kc lsc-ac-${tierOf(p.score)}"><small>Day ${E(p.day)}</small><b>${pct(p.score)}</b><span>${E(p.name)}</span>${fin(p.score) ? resPill(p.score >= (C.pass || 80) ? "Passed" : "Needs work") : resPill("Not started")}</div>`).join("")}</div>
    <p class="lsc-key">Assessment = the average of the graded Knowledge Checks: <b>${pct(s.assess)}</b>. ${E(passTxt())} passes.${C.focus ? ` ${E(C.focus.label)} = ${E(C.focus.note || "")}: <b>${pct(s.focus)}</b>.` : ""}</p>`;
}
function acNarr(r, s){
  const ds = r.c.days.filter(d => fin(d.score)), best = ds.slice().sort((a, b) => b.score - a.score)[0], worst = ds.slice().sort((a, b) => a.score - b.score)[0];
  const fbs = Object.values(r.fb.pieces || {}).filter(f => f && f.text).sort((a, b) => String(b.at || "").localeCompare(String(a.at || "")));
  const say = !ds.length ? "Not started yet: no day has a score." : `${s.passed} of ${days().length} days passed, ${s.done} of ${s.ps.length} graded pieces done. Strongest: Day ${E(best.n)} (${pct(best.score)}).${worst && worst !== best && worst.score < (C.pass || 80) ? ` Focus next: Day ${E(worst.n)} (${pct(worst.score)}).` : ""}`;
  return `<article class="lsc-ac-nar lsc-ac-${tierOf(r.c.overall)}" tabindex="0" onclick="LSHScorecard.pick('${E(r.id)}')" onkeydown="if(event.key==='Enter')LSHScorecard.pick('${E(r.id)}')">
    <header><b>${E(r.name)}</b><span class="lsc-sbox lsc-v-${tierOf(r.c.overall)}">${pct(r.c.overall)}</span></header><p>${say}</p>${fbs[0] ? `<p class="lsc-ac-q">💬 “${E(fbs[0].text.length > 120 ? fbs[0].text.slice(0, 120) + "…" : fbs[0].text)}”</p>` : ""}</article>`;
}
function acCohort(rows){
  const rk = rows.map(r => ({r, s: sumOf(r)}));
  const letters = ["A", "B", "C", "D", "E", "F", "G", "H", "I"].slice(0, C.focus ? 9 : 8);
  return `${scoresHtml(rows, false)}
    <section class="lsc-sec lsc-ac-sec"><h3>📝 Narrative feedback <span>a line per trainee, from their scores and the trainer's latest note</span></h3><div class="lsc-ac-nars">${rk.map(x => acNarr(x.r, x.s)).join("") || `<p class="lsc-ac-empty">No approved trainee in this batch yet.</p>`}</div></section>
    <section class="lsc-sec lsc-ac-sec" id="lsc-ac-rank"><h3>🏆 Weekly Ranking <span>best first</span></h3><div class="lsc-wrap"><table class="lsc-t lsc-sheet lsc-ac-rank">
      <thead><tr class="lsc-letters">${letters.map((l, i) => `<th${i === 1 ? ` class="lsc-name"` : ""}>${l}</th>`).join("")}</tr>
      <tr class="lsc-head"><th>Rank</th><th class="lsc-name">Trainee</th><th>Batch</th><th>Overall ${E(unit())}</th><th>Assessment</th><th>Daily compliance</th>${C.focus ? `<th>${E(C.focus.label)}</th>` : ""}<th>Days passed</th><th>Result</th></tr></thead>
      <tbody>${rk.map((x, i) => `<tr tabindex="0" onclick="LSHScorecard.pick('${E(x.r.id)}')" onkeydown="if(event.key==='Enter')LSHScorecard.pick('${E(x.r.id)}')"><td class="lsc-n lsc-ac-rk">${fin(x.r.c.overall) ? ["🥇", "🥈", "🥉"][i] || i + 1 : "—"}</td><td class="lsc-name">${E(x.r.name)}</td><td class="lsc-n">${E(x.r.batch)}</td>
        <td class="lsc-n lsc-c lsc-v-${tierOf(x.r.c.overall)}"><b>${pct(x.r.c.overall)}</b></td><td class="lsc-n lsc-c lsc-v-${tierOf(x.s.assess)}">${pct(x.s.assess)}</td><td class="lsc-n lsc-c lsc-v-${tierOf(x.s.comply)}">${fin(x.s.comply) ? Math.round(x.s.comply) + "%" : "—"}</td>${C.focus ? `<td class="lsc-n lsc-c lsc-v-${tierOf(x.s.focus)}">${pct(x.s.focus)}</td>` : ""}
        <td class="lsc-n">${x.s.passed} / ${days().length}</td><td class="lsc-resc">${resPill(x.r.c.result)}</td></tr>`).join("") || `<tr><td colspan="${letters.length}" class="lsc-none">No approved trainee in this batch yet.</td></tr>`}</tbody></table></div></section>`;
}
function academyHtml(rows, on, batches){
  const tab = AC_TABS.some(t => t[0] === S.tab) ? S.tab : "days";
  const s = on ? sumOf(on) : null;
  const head = `<header class="lsc-ac-head"><div class="lsc-ac-ht"><p class="lsc-ac-k">LSH Academy · ${E(C.course || "Training")}${C.kicker ? ` · ${E(C.kicker)}` : ""}</p><h2>Batch Sheet</h2>
      <p class="lsc-ac-sub">${tab === "cohort" ? "Cohort view" : "Individual trainee view"} · ${S.batch ? `Batch <b>${E(S.batch)}</b>` : "All batches"} · ${rows.length} trainee${rows.length === 1 ? "" : "s"}, ${rows.filter(r => /pass|ready|certif/i.test(r.c.result || "")).length} passing</p></div>
    <div class="lsc-ac-acts"><button type="button" class="lsc-ac-b" onclick="LSHScorecard.csv()">⬇ Download</button><button type="button" class="lsc-ac-b" onclick="LSHScorecard.reload()">↻ Refresh</button>
      <button type="button" class="lsc-ac-b lsc-ac-gold" onclick="LSHScorecard.refresh()" title="Read every trainee's records again and recompute every score">★ Update all scores</button></div></header>`;
  const bar = `<div class="lsc-ac-bar"><label class="lsc-pick lsc-ac-sel"><small>Batch</small><select onchange="LSHScorecard.batch(this.value)"><option value="">All batches</option>${batches.map(b => `<option value="${E(b)}"${b === S.batch ? " selected" : ""}>${E(b)}</option>`).join("")}</select></label>
    ${rows.length ? `<label class="lsc-pick lsc-ac-sel"><small>Trainee</small><select onchange="LSHScorecard.pick(this.value)">${rows.map(r => `<option value="${E(r.id)}"${on && r.id === on.id ? " selected" : ""}>${E(r.name)}</option>`).join("")}</select></label>` : ""}
    ${on ? `<div class="lsc-ac-pills">${acPill("Overall", pct(on.c.overall), on.c.overall)}${acPill("Assessment", pct(s.assess), s.assess)}${acPill("Daily compliance", fin(s.comply) ? Math.round(s.comply) + "%" : "—", s.comply)}
      ${C.focus ? acPill(C.focus.label, pct(s.focus), s.focus) : ""}<span class="lsc-ac-pill lsc-ac-plain"><small>Days passed</small><b>${s.passed} / ${days().length}</b></span>${resPill(on.c.result)}</div>` : ""}</div>`;
  const tabs = `<nav class="lsc-ac-tabs" role="tablist">${AC_TABS.map(([id, l]) => `<button type="button" role="tab" aria-selected="${id === tab}" class="lsc-ac-tab${id === tab ? " on" : ""}" onclick="LSHScorecard.tab('${id}')">${E(l)}</button>`).join("")}</nav>`;
  let body;
  if(tab === "cohort") body = acCohort(rows);
  else if(!on) body = `<p class="lsc-ac-empty">No approved trainee in this batch yet: a trainee appears here when they sign in from the Training Portal.</p>`;
  else body = `<section class="lsc-sec lsc-card lsc-ac-card" id="lsc-card-${E(on.id)}"><h3 class="lsc-ac-ch"><b>👤 ${E(on.name)}</b>${on.batch ? `<i>${E(on.batch)}</i>` : ""}<span>${E(AC_TABS.find(t => t[0] === tab)[1])}</span></h3>
    <div class="lsc-ac-pane">${tab === "days" ? acDays(on) : tab === "tasks" ? acTasks(on, s) : tab === "kc" ? acKC(on, s) : (rubricHtml(on) || `<p class="lsc-ac-empty">No graded piece has a score yet.</p>`)}</div></section>`;
  return `<div class="lsc-page lsc-admin lsc-ac">${head}${bar}${tabs}${body}</div>`;
}
function adminHtml(){
  if(!C) return "";
  if(!S.rows && !S.loading) loadAll();
  else if(S.rows && !S.loading && Date.now() - S.at > FRESH_MS) loadAll();   // in the background: the rows shown stay
  if(!S.rows) return `<div class="lsc-page lsc-admin">${hero("Scorecards", S.failed ? "The trainees couldn't be read just now (the connection didn't answer)." : "Collecting every trainee's grades…", S.failed ? `<button type="button" onclick="LSHScorecard.refresh()">↻ Try again</button>` : "", "")}</div>`;
  const batches = [...new Set(S.rows.map(r => r.batch).filter(Boolean))].sort((a, b) => b.localeCompare(a));
  const rows = shown(), on = rows.find(r => r.id === S.pick) || rows[0] || null;
  const tools = `<label class="lsc-pick">Batch <select onchange="LSHScorecard.batch(this.value)"><option value="">All batches</option>${batches.map(b => `<option value="${E(b)}"${b === S.batch ? " selected" : ""}>${E(b)}</option>`).join("")}</select></label>
    ${rows.length ? `<label class="lsc-pick">Trainee <select onchange="LSHScorecard.pick(this.value)">${rows.map(r => `<option value="${E(r.id)}"${on && r.id === on.id ? " selected" : ""}>${E(r.name)}</option>`).join("")}</select></label>` : ""}
    <button type="button" onclick="LSHScorecard.csv()">⬇ Download</button><button type="button" onclick="LSHScorecard.refresh()">↻ Refresh</button>`;
  if(C.layout === "academy") return academyHtml(rows, on, batches);
  const chips = `<span>${rows.length} trainee${rows.length === 1 ? "" : "s"}</span><span>${rows.filter(r => /pass|ready|certif/i.test(r.c.result || "")).length} passing</span>`;
  return `<div class="lsc-page lsc-admin">${hero("Scorecards", S.batch ? `Batch <b>${E(S.batch)}</b>` : "All batches", tools, chips)}
    ${scoresHtml(rows, false)}${on ? cardHtml(on, false) : ""}</div>`;
}

/* ---------- 🙋 the trainee's own page ---------- */
const M = {row: null, loading: false, at: 0};
async function loadMine(){
  if(!C || !C.me || M.loading) return;
  M.loading = true; M.at = Date.now();
  try{ const x = await Promise.resolve(C.me());
    if(x && x.rec){ const id = x.rec.id || "me", extra = Object.assign({}, x.extra || {});
      // 💬 their trainer's feedback (scfb:<id>, theirs to read)
      if(!extra["scfb:" + id] && C.getMany){ try{ const v = await inTime(Promise.resolve(C.getMany(["scfb:" + id])), LOAD_MS); extra["scfb:" + id] = (v || [])[0] || null; }catch(e){} }
      M.row = rowOf(Object.assign({id}, x.rec), extra); } }catch(e){}
  M.loading = false; redraw();
}
function mineHtml(){
  if(!C) return "";
  if(!M.loading && (!M.row || Date.now() - M.at > 20000)) loadMine();
  if(!M.row) return `<div class="lsc-page lsc-mine">${hero("My Scorecard", "Collecting your grades…", "", "")}</div>`;
  const r = M.row;
  return `<div class="lsc-page lsc-mine">${hero("My Scorecard", `${E(r.name)}${r.batch ? ` · Batch <b>${E(r.batch)}</b>` : ""}`, `<button type="button" onclick="window.print()">🖨 Print</button>`,
    `<span>Overall ${pct(r.c.overall)}</span><span>${E(r.c.result || "Not started")}</span>`)}
    <p class="lsc-passline">✅ <b>${E(passTxt())}</b> passes, a day and the course. Your Overall: <b>${pct(r.c.overall)}</b>.</p>
    ${scoresHtml([r], true)}${cardHtml(r, true)}</div>`;
}

/* ---------- ⬇ Download: 🏅 Scores, then each graded piece ---------- */
function csv(){
  const D = days(), rows = shown(), q = v => { const t = String(v == null ? "" : v); return `"${(/^[=+\-@\t\r]/.test(t) ? "'" + t : t).replace(/"/g, '""')}"`; };
  const lines = [["Trainee", "Batch"].concat(D.map(d => `Day ${d.n} ${unit()}`), [`Overall ${unit()}`, "Result"]).map(q).join(",")];
  rows.forEach(r => lines.push([r.name, r.batch].concat(D.map(d => { const x = dayOf(r, d.n); return fin(x.score) ? csvN(x.score) : ""; }), [fin(r.c.overall) ? csvN(r.c.overall) : "", r.c.result || ""]).map(q).join(",")));
  lines.push("", ["Trainee", "Batch", "Day", "Graded piece", "Score", "Day result"].map(q).join(","));
  rows.forEach(r => r.c.days.forEach(d => (d.pieces || []).forEach(p => lines.push([r.name, r.batch, d.n, p.name, fin(p.score) ? csvN(p.score) : "", d.result || ""].map(q).join(",")))));
  const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob(["﻿" + lines.join("\r\n")], {type: "text/csv"}));
  a.download = `Scorecards${S.batch ? " - " + S.batch : ""}.csv`; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
}

/* 💾 a trainer's feedback on one piece, into scfb:<id> */
async function setRec(key, obj){
  if(C && typeof C.set === "function") return C.set(key, obj);
  if(typeof window.sharedSet === "function") return window.sharedSet(key, obj);
  if(typeof window.api === "function") return window.api("/api/storage/set", {key, value: JSON.stringify(obj)});
  throw new Error("nowhere to save");
}
async function saveFb(btn){
  const box = btn && btn.closest(".lsc-fb"); if(!box) return;
  const id = box.dataset.id, k = box.dataset.k, text = String((box.querySelector("textarea") || {}).value || "").trim().slice(0, 4000);
  const r = (S.rows || []).find(x => x.id === id), st = box.querySelector(".lsc-fb-st"); if(!r) return;
  const fb = JSON.parse(JSON.stringify(r.fb || {pieces: {}})); fb.pieces = fb.pieces || {};
  if(text) fb.pieces[k] = {text, at: new Date().toISOString()}; else delete fb.pieces[k];
  btn.disabled = true; if(st) st.textContent = "Saving…";
  try{ await setRec("scfb:" + id, fb); r.fb = fb; r.extra = Object.assign({}, r.extra, {["scfb:" + id]: fb}); if(st) st.textContent = text ? "Saved ✓" : "Removed ✓"; }
  catch(e){ if(st) st.textContent = "Not saved: " + (e && e.message ? e.message : "try again"); }
  btn.disabled = false;
}

window.LSHScorecard = {
  setup(cfg){ C = cfg || null; S.rows = null; S.sig = ""; M.row = null; },
  adminHtml, mineHtml, cardHtml, scoresHtml, saveFb, dimsOf, rubricHtml,
  toggled(k, on){ OPEN.set(k, !!on); },
  tab(t){ S.tab = t || "days"; if(C && typeof C.onTab === "function") try{ C.onTab(S.tab); }catch(e){} redraw(true); },
  batch(b){ S.batch = b || ""; S.pick = ""; redraw(); },
  pick(id){ S.pick = id || ""; if(S.tab === "cohort") S.tab = "days"; redraw(); setTimeout(() => { const c = document.querySelector(".lsc-card"); if(c) c.scrollIntoView({behavior: "smooth", block: "start"}); }, 30); },
  refresh(){ S.rows = null; S.failed = false; S.sig = ""; M.row = null; loadAll(); redraw(); },
  reload: () => loadAll(), reloadMine: () => loadMine(),
  rows: () => S.rows || [], shown, csv, canonicalBatch, batchShow
};

const st = document.createElement("style"); st.id = "lsh-scorecard"; st.textContent = `
.lsc-page{width:100%;max-width:none;box-sizing:border-box;margin:0 auto;display:flex;flex-direction:column;gap:16px;font-family:'Inter',Arial,sans-serif;color:#1E2340;}
.lsc-hero{display:flex;justify-content:space-between;align-items:flex-start;gap:16px;flex-wrap:wrap;padding:18px 22px;border-radius:16px;background:linear-gradient(135deg,#1E2340 0%,#2B3266 100%);color:#fff;}
.lsc-hero .lsc-k{margin:0 0 2px;font:800 13px/1.3 'Inter',sans-serif;letter-spacing:.08em;text-transform:uppercase;color:#F2C08A;}
.lsc-hero h2{margin:0;font:900 28px/1.2 'Poppins','Inter',sans-serif;color:#fff;} .lsc-hero .lsc-sub{margin:4px 0 0;font:700 16px/1.4 'Inter',sans-serif;color:#DDE1EE;}
.lsc-tools{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px;align-items:center;}
.lsc-tools button,.lsc-tools select{font:800 15px/1 'Inter',sans-serif;padding:9px 14px;border-radius:10px;border:0;background:#fff;color:#1E2340;cursor:pointer;}
.lsc-pick{display:flex;align-items:center;gap:6px;font:800 15px/1 'Inter',sans-serif;color:#fff;}
.lsc-chips{display:flex;gap:8px;flex-wrap:wrap;} .lsc-chips span{padding:6px 12px;border-radius:999px;border:1px solid rgba(255,255,255,.35);font:800 14px/1 'Inter',sans-serif;}
.lsc-sec{background:#fff;border-radius:14px;box-shadow:0 10px 26px -18px rgba(20,24,48,.6);overflow:hidden;}
.lsc-sec > h3{display:flex;align-items:baseline;gap:10px;margin:0;padding:10px 16px;background:#1E2340;color:#fff;font:900 20px/1.2 'Poppins','Inter',sans-serif;}
.lsc-sec > h3 span{font:700 14px/1 'Inter',sans-serif;color:#C9CFE0;}
.lsc-note,.lsc-remark,.lsc-passline{margin:10px 16px;font:700 15px/1.45 'Inter',sans-serif;color:#2B3147;}
.lsc-passline{margin:0;padding:12px 16px;border-radius:12px;background:#fff;}
.lsc-wrap{overflow-x:auto;padding:0 16px 14px;}
.lsc-t{width:100%;border-collapse:collapse;font:700 15px/1.35 'Inter',sans-serif;}
.lsc-t th{background:#F1F3F8;color:#1E2340;font-weight:800;padding:9px 10px;border:1px solid #DDE1EA;text-align:center;white-space:nowrap;}
.lsc-t td{padding:8px 10px;border:1px solid #E3E6EE;vertical-align:middle;}
.lsc-t .lsc-name{text-align:left;position:sticky;left:0;background:#fff;font-weight:800;white-space:nowrap;min-width:180px;}
.lsc-t tbody tr[tabindex]{cursor:pointer;} .lsc-t tbody tr[tabindex]:hover td:not(.lsc-c),.lsc-t tbody tr.on td:not(.lsc-c){background:#FFF7EE;} .lsc-t tbody tr.on td.lsc-name{box-shadow:inset 4px 0 0 #DB8437;}
.lsc-n{text-align:center;white-space:nowrap;}
/* 🏅 Scores as a spreadsheet (Case Management's sheet): lettered columns, the name fixed on the side, each score's cell toned */
.lsc-sheet .lsc-letters th{background:#F8F9FA;color:#5F6368;font:600 13px/1 'Inter',sans-serif;padding:4px 6px;}
.lsc-sheet .lsc-head th{white-space:normal;min-width:84px;vertical-align:middle;}
.lsc-sheet td,.lsc-sheet th{border-color:#C9CED8;} .lsc-sheet .lsc-name{border-right:3px solid #C9CED8;}
.lsc-sheet td.lsc-c{font:800 17px 'Inter',sans-serif;} .lsc-sheet td.lsc-resc{white-space:nowrap;}
.lsc-c.lsc-v-ok{background:#E6F4EA;color:#0B5D1E;} .lsc-c.lsc-v-mid{background:#FFF4E0;color:#7A4B00;} .lsc-c.lsc-v-bad{background:#FDE8E8;color:#A50E0E;} .lsc-c.lsc-v-none{color:#5F6368;}
.lsc-t tbody tr[tabindex]:hover td.lsc-name,.lsc-t tbody tr.on td.lsc-name{background:#FFF7EE;}
.lsc-key{margin:0 16px 14px;font:600 15px/1.45 'Inter',sans-serif;color:#1E2340;}
.lsc-t-ok{color:#166534;} .lsc-t-mid{color:#92400E;} .lsc-t-bad{color:#B42318;} .lsc-t-none{color:#8A90A6;}
.lsc-res{display:inline-block;padding:3px 10px;border-radius:999px;font:800 13px/1.3 'Inter',sans-serif;white-space:nowrap;}
.lsc-res.lsc-ok{background:#DCFCE7;color:#166534;} .lsc-res.lsc-bad{background:#FDECEC;color:#B42318;} .lsc-res.lsc-mid{background:#FEF3C7;color:#92400E;} .lsc-res.lsc-none{background:#EEF0F6;color:#4A5170;}
td.lsc-none{text-align:center;font-style:italic;}
/* the trainee card: the standard LSH card (Foundational's Batch Sheet card) — a navy band, then wide label · score · how tables */
.lsc-card{border:1px solid #DDE1EC;}
.lsc-sec > h3.lsc-pt-h{display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:10px 14px;padding:14px 16px;background:linear-gradient(135deg,#1E2340,#33406B);}
.lsc-pt-name{color:#fff;font:800 24px 'Poppins','Inter',Arial,sans-serif;margin-right:6px;} .lsc-pt-h > i{color:#FFD9A8;font:700 15px 'Inter',sans-serif;font-style:normal;}
.lsc-pt-k{display:inline-flex;align-items:baseline;gap:7px;padding:5px 14px;border-radius:999px;background:#fff;border:2px solid #C9D1E6;color:#1E2340;font:700 16px 'Poppins','Inter',Arial,sans-serif;}
.lsc-pt-k b{font-size:22px;} .lsc-sec > h3 span.lsc-pt-k{color:#1E2340;font:700 16px 'Poppins','Inter',Arial,sans-serif;} .lsc-pt-h .lsc-res{font-size:16px;padding:6px 14px;}
.lsc-pt-wrap{overflow-x:auto;padding:12px 14px 14px;}
.lsc-pt-t{border-collapse:collapse;width:100%;table-layout:fixed;font:16.5px/1.45 'Inter',Arial,sans-serif;color:#1F2433;} .lsc-pt-t + .lsc-pt-t{margin-top:14px;}
.lsc-pt-t > * > tr > th,.lsc-pt-t > * > tr > td{border:1px solid #9AA3B5;padding:8px 10px;text-align:left;vertical-align:top;}
.lsc-pt-t col.lsc-c1{width:250px;} .lsc-pt-t col.lsc-c2{width:120px;}
.lsc-pt-sec th{background:#1E2340;color:#fff;font:800 17px 'Poppins','Inter',Arial,sans-serif;}
.lsc-pt-m{font-weight:800;color:#1E2340;vertical-align:middle !important;} .lsc-pt-m .lsc-res{margin-top:6px;}
.lsc-pt-m .lsc-dn{display:inline-block;} .lsc-pt-m .lsc-dt{display:block;margin:4px 0 0;font:700 14px/1.35 'Inter',sans-serif;color:#475569;}
.lsc-pt-v{font-weight:800;font-size:20px;text-align:center !important;vertical-align:middle !important;}
.lsc-pt-v.lsc-v-ok{background:#E6F4EA;color:#0B5D1E;} .lsc-pt-v.lsc-v-mid{background:#FFF4E0;color:#7A4B00;} .lsc-pt-v.lsc-v-bad{background:#FDE8E8;color:#A50E0E;} .lsc-pt-v.lsc-v-none{background:#F1F3F4;color:#5F6368;}
.lsc-pt-k.lsc-v-ok b{color:#137333;} .lsc-pt-k.lsc-v-mid b{color:#B06000;} .lsc-pt-k.lsc-v-bad b{color:#C5221F;}
.lsc-pt-f{font-weight:600;font-size:15.5px;} .lsc-pt-f .lsc-dayline{margin:0 0 6px;} .lsc-pt-f .lsc-remark{margin:4px 0 8px;}
.lsc-pt-all td{border-bottom:3px solid #1E2340 !important;}
.lsc-parts{width:100%;border-collapse:collapse;font:700 14.5px/1.4 'Inter',Arial,sans-serif;color:#1E2340;}
.lsc-parts th{background:#E8ECF6;color:#1E2340;font:800 14px 'Inter',sans-serif;text-align:left;padding:6px 8px;border:1px solid #AEB6C6;}
.lsc-parts td{border:1px solid #AEB6C6;padding:6px 8px;vertical-align:top;}
.lsc-parts-n{width:30%;} .lsc-parts-n small{display:block;font:700 13px/1.3 'Inter',sans-serif;color:#5F6368;} .lsc-parts-v{width:90px;text-align:center;white-space:nowrap;}
.lsc-sbox{display:inline-block;min-width:44px;text-align:center;border:1px solid #DADCE0;border-radius:6px;padding:2px 6px;font:800 15px 'Inter',Arial,sans-serif;background:#F8F9FA;color:#202124;}
.lsc-sbox.lsc-v-ok{background:#E6F4EA;border-color:#B7DFC2;color:#137333;} .lsc-sbox.lsc-v-mid{background:#FEF7E0;border-color:#F3DC8F;color:#8A5A00;} .lsc-sbox.lsc-v-bad{background:#FCE8E6;border-color:#F5C2BC;color:#B3261E;}
.lsc-dn{padding:3px 10px;border-radius:8px;background:#1E2340;color:#fff;font:800 14px/1.3 'Inter',sans-serif;white-space:nowrap;}
.lsc-dayline{display:flex;flex-wrap:wrap;gap:6px 14px;font:800 14px/1.4 'Inter',sans-serif;color:#2B3147;}
.lsc-dayline span{padding:3px 10px;border-radius:999px;background:#EEF0F6;}
.lsc-dres{display:block;margin-top:6px;} .lsc-pt-line{font:700 15px/1.55 'Inter',sans-serif;color:#1E2340;margin:2px 0 4px;} .lsc-pt-line b{font-weight:800;}
/* the results table (Foundational's "Why this score"): the full width under its day, the four notes side by side */
.lsc-day-why > td{padding:4px 10px 12px !important;background:#FBFCFE;}
.lsc-why-sw{overflow-x:auto;} .lsc-why-t{min-width:960px;table-layout:fixed;}
.lsc-why-t th[scope=row]{text-align:left;background:#fff;font-weight:800;} .lsc-why-t thead th:nth-child(1){width:17%;} .lsc-why-t thead th:nth-child(2){width:80px;}
.lsc-why-t ul{margin:0;padding-left:18px;} .lsc-why-t li{margin:2px 0;} .lsc-why-t i{color:#4A4F5C;font-weight:700;}
.lsc-w-great{background:#F3FAF5;} .lsc-w-wrong{background:#FDF5F4;} .lsc-w-better{background:#FFFAF0;}
.lsc-fb-row-t > td{background:#fff;padding:2px 8px 8px !important;}
.lsc-fb-row-t .lsc-fb:not(.lsc-fb-read){flex-direction:row;flex-wrap:wrap;align-items:center;margin:4px 0;padding:6px 10px;} .lsc-fb-row-t .lsc-fb:not(.lsc-fb-read) textarea{flex:1 1 380px;min-height:40px;height:40px;} .lsc-fb-row-t .lsc-fb-row{flex:0 0 auto;}
.lsc-parts-d{margin-top:4px;}
/* the day's results heading: a band of its own, so each day's table stands apart from the day above it */
.lsc-parts-d > summary{cursor:pointer;list-style:none;display:flex;align-items:center;gap:10px;font:800 18px/1.3 'Poppins','Inter',sans-serif;color:#fff;background:#1E2340;border-left:6px solid #DB8437;border-radius:8px;padding:10px 14px;}
.lsc-parts-d > summary::-webkit-details-marker{display:none;}
.lsc-parts-d > summary:hover{background:#2A3160;}
.lsc-parts-d[open] > summary{color:#fff;background:#1F5FAD;border-left-color:#DB8437;border-radius:8px 8px 0 0;}
.lsc-pd-arr::before{content:"▸";font-size:20px;} .lsc-parts-d[open] .lsc-pd-arr::before{content:"▾";} .lsc-parts-d > .lsc-parts{margin-top:6px;}
.lsc-rubric .lsc-bar{display:block;height:6px;margin:6px auto 0;max-width:80px;border-radius:3px;background:#E3E6EE;overflow:hidden;} .lsc-rubric .lsc-bar i{display:block;height:100%;background:#1E2340;}
@media (max-width:760px){ .lsc-pt-t col.lsc-c1{width:120px;} .lsc-pt-t col.lsc-c2{width:72px;} .lsc-pt-t{font-size:15px;} .lsc-pt-name{font-size:20px;}
  .lsc-parts tr{display:block;border-top:1px solid #EEF0F4;padding:4px 0;} .lsc-parts td,.lsc-parts th{display:block;width:auto !important;border:0 !important;padding:2px 6px;} }
.lsc-fb{margin:8px 0 2px;padding:8px 10px;border-radius:10px;background:#FFF8EE;border:1px solid #F2D9B8;display:flex;flex-direction:column;gap:6px;}
.lsc-fb b{font:800 14px/1.3 'Inter',sans-serif;color:#8E3A0B;} .lsc-fb p{margin:0;font:700 15px/1.45 'Inter',sans-serif;color:#1E2340;white-space:pre-wrap;}
.lsc-fb textarea{width:100%;box-sizing:border-box;font:700 15px/1.4 'Inter',sans-serif;padding:8px 10px;border:1.5px solid #E2C9A6;border-radius:8px;resize:vertical;}
.lsc-fb-row{display:flex;align-items:center;gap:10px;} .lsc-fb button{font:800 14px/1 'Inter',sans-serif;padding:8px 12px;border:0;border-radius:8px;background:#1E2340;color:#fff;cursor:pointer;}
.lsc-fb small{font:700 13px/1.3 'Inter',sans-serif;color:#5F6368;}
.lsc-pieces{margin:0 0 4px;} .lsc-pieces td small{display:block;font:700 13px/1.3 'Inter',sans-serif;color:#5F6368;}
.lsc-why > div{margin:2px 0 6px;} .lsc-why b{font:800 14px/1.3 'Inter',sans-serif;} .lsc-why ul{margin:2px 0 0 18px;padding:0;font:600 14px/1.4 'Inter',sans-serif;}
@media print{ .lsc-tools{display:none;} .lsc-day{break-inside:avoid;} .lsc-pt-h,.lsc-pt-k,.lsc-pt-sec th,.lsc-pt-v,.lsc-sbox{-webkit-print-color-adjust:exact;print-color-adjust:exact;} }
/* 🎓 the LSH Academy Batch Sheet (layout: "academy"): navy #0F172A/#1E293B, amber #F59E0B, emerald #10B981, coral #EF4444 */
.lsc-ac{gap:12px;font-family:'Inter',Arial,sans-serif;color:#0F172A;}
.lsc-ac-head{display:flex;justify-content:space-between;align-items:center;gap:12px 20px;flex-wrap:wrap;padding:12px 22px;border-radius:12px;background:linear-gradient(135deg,#0F172A 0%,#1E293B 100%);color:#fff;box-shadow:0 14px 30px -20px rgba(15,23,42,.8);}
.lsc-ac-k{margin:0 0 4px;font:700 12.5px/1.2 'JetBrains Mono',ui-monospace,monospace;letter-spacing:.12em;text-transform:uppercase;color:#F59E0B;}
.lsc-ac-head h2{margin:0;font:800 32px/1.1 'Poppins','Inter',sans-serif;color:#fff;letter-spacing:-.01em;}
.lsc-ac-sub{margin:6px 0 0;font:600 16px/1.35 'Inter',sans-serif;color:#CBD5E1;} .lsc-ac-sub b{color:#fff;}
.lsc-ac-acts{display:flex;flex-wrap:wrap;gap:10px;}
.lsc-ac-b{font:700 15px/1 'Inter',sans-serif;padding:11px 16px;border-radius:10px;border:1px solid rgba(203,213,225,.45);background:rgba(255,255,255,.08);color:#fff;cursor:pointer;transition:background .15s,transform .15s;}
.lsc-ac-b:hover{background:rgba(255,255,255,.16);transform:translateY(-1px);}
.lsc-ac-b.lsc-ac-gold{background:#F59E0B;border-color:#F59E0B;color:#0F172A;font-weight:800;} .lsc-ac-b.lsc-ac-gold:hover{background:#D97706;border-color:#D97706;}
.lsc-ac-bar{display:flex;flex-wrap:wrap;align-items:center;gap:10px 14px;padding:10px 16px;background:#fff;border:1px solid #CBD5E1;border-radius:12px;}
.lsc-ac-sel{display:flex;flex-direction:column;align-items:flex-start;gap:4px;color:#0F172A;}
.lsc-ac-sel small,.lsc-ac-pill small{font:700 12px/1 'Inter',sans-serif;letter-spacing:.08em;text-transform:uppercase;color:#475569;}
.lsc-ac-sel select{font:700 15px/1 'Inter',sans-serif;padding:9px 12px;min-width:170px;border-radius:10px;border:1px solid #CBD5E1;background:#fff;color:#0F172A;cursor:pointer;}
.lsc-ac-pills{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-left:auto;}
.lsc-ac-pill{display:inline-flex;flex-direction:column;gap:4px;padding:7px 14px;border-radius:12px;border:1px solid #CBD5E1;background:#F8FAFC;min-width:92px;}
.lsc-ac-pill b{font:800 21px/1 'JetBrains Mono',ui-monospace,monospace;color:#0F172A;}
.lsc-ac-pill.lsc-ac-ok{border-color:#10B981;background:#ECFDF5;} .lsc-ac-pill.lsc-ac-ok b{color:#047857;}
.lsc-ac-pill.lsc-ac-mid{border-color:#F59E0B;background:#FFFBEB;} .lsc-ac-pill.lsc-ac-mid b{color:#92400E;}
.lsc-ac-pill.lsc-ac-bad{border-color:#EF4444;background:#FEF2F2;} .lsc-ac-pill.lsc-ac-bad b{color:#B91C1C;}
.lsc-ac-pills > .lsc-res{font-size:15px;padding:8px 14px;}
.lsc-ac-tabs{display:flex;flex-wrap:wrap;gap:6px;padding:6px;background:#1E293B;border-radius:12px;}
.lsc-ac-tab{font:700 15px/1.2 'Inter',sans-serif;padding:10px 16px;border-radius:9px;border:0;background:transparent;color:#CBD5E1;cursor:pointer;}
.lsc-ac-tab:hover{background:rgba(255,255,255,.08);color:#fff;} .lsc-ac-tab.on{background:#F59E0B;color:#0F172A;font-weight:800;}
.lsc-ac-card{border:1px solid #CBD5E1;border-radius:12px;box-shadow:none;}
.lsc-sec > h3.lsc-ac-ch{display:flex;flex-wrap:wrap;align-items:center;gap:8px 14px;padding:12px 16px;background:#0F172A;}
.lsc-ac-ch b{font:800 20px/1.2 'Poppins','Inter',sans-serif;color:#fff;} .lsc-ac-ch i{font:700 14px/1 'JetBrains Mono',monospace;font-style:normal;color:#F59E0B;}
.lsc-sec > h3.lsc-ac-ch span{margin-left:auto;font:700 12.5px/1 'Inter',sans-serif;letter-spacing:.08em;text-transform:uppercase;color:#CBD5E1;}
.lsc-ac-pane{padding:12px 14px 14px;display:flex;flex-direction:column;gap:8px;}
.lsc-ac-day{border:1px solid #CBD5E1;border-radius:12px;background:#fff;overflow:hidden;}
.lsc-ac-day > summary{list-style:none;display:flex;align-items:center;gap:12px;padding:10px 14px;cursor:pointer;background:#F8FAFC;}
.lsc-ac-day > summary::-webkit-details-marker{display:none;}
.lsc-ac-day > summary:hover{background:#F1F5F9;} .lsc-ac-day[open] > summary{background:#1E293B;color:#fff;}
.lsc-ac-dn{flex:0 0 auto;padding:5px 10px;border-radius:8px;background:#0F172A;color:#F59E0B;font:800 14px/1 'JetBrains Mono',monospace;}
.lsc-ac-day[open] .lsc-ac-dn{background:#F59E0B;color:#0F172A;}
.lsc-ac-dt{flex:1 1 auto;min-width:0;font:700 17px/1.3 'Poppins','Inter',sans-serif;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
.lsc-ac-meta{display:flex;gap:6px;flex-wrap:wrap;font:700 13px/1 'Inter',sans-serif;}
.lsc-ac-meta span{padding:5px 9px;border-radius:999px;background:#E2E8F0;color:#1E293B;}
.lsc-ac-meta .lsc-ac-flag{background:#DC2626;color:#fff;}
.lsc-ac-day > summary .lsc-sbox{min-width:58px;font-size:16px;}
.lsc-ac-chev::before{content:"▾";display:inline-block;font-size:18px;transition:transform .2s;transform:rotate(-90deg);} .lsc-ac-day[open] .lsc-ac-chev::before{transform:none;}
.lsc-ac-body{padding:10px 12px 12px;display:flex;flex-direction:column;gap:8px;} .lsc-ac-body .lsc-remark{margin:0;}
.lsc-ac-law{margin:0;padding:8px 12px;border-radius:10px;background:#EFF6FF;border:1px solid #BFDBFE;border-left:5px solid #1E293B;font:600 14.5px/1.45 'Inter',sans-serif;color:#0F172A;}
.lsc-ac-law b{display:inline-block;margin-right:8px;font:800 12.5px/1 'Inter',sans-serif;letter-spacing:.08em;text-transform:uppercase;color:#1E3A8A;}
.lsc-ac-alert{border:1px solid #FCA5A5;border-left:5px solid #EF4444;background:#FEF2F2;border-radius:10px;padding:8px 12px;color:#7F1D1D;}
.lsc-ac-alert b{font:800 15px/1.3 'Inter',sans-serif;color:#991B1B;} .lsc-ac-alert ul{margin:4px 0 0;padding-left:20px;font:600 14.5px/1.45 'Inter',sans-serif;} .lsc-ac-alert li b{font-size:14.5px;}
.lsc-ac-tt td small{display:block;font:600 13px/1.3 'Inter',sans-serif;color:#475569;} .lsc-ac-tt .lsc-name{min-width:220px;white-space:normal;}
.lsc-ac-mute{color:#64748B;font-weight:600;}
.lsc-ac-kcs{display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:10px;}
.lsc-ac-kc{display:flex;flex-direction:column;align-items:flex-start;gap:6px;padding:14px;border-radius:12px;border:1px solid #CBD5E1;border-top:5px solid #94A3B8;background:#fff;}
.lsc-ac-kc small{font:700 12px/1 'JetBrains Mono',monospace;letter-spacing:.08em;text-transform:uppercase;color:#475569;}
.lsc-ac-kc b{font:800 30px/1 'JetBrains Mono',monospace;color:#0F172A;} .lsc-ac-kc span:not(.lsc-res){font:700 15px/1.3 'Inter',sans-serif;}
.lsc-ac-kc.lsc-ac-ok{border-top-color:#10B981;} .lsc-ac-kc.lsc-ac-ok b{color:#047857;} .lsc-ac-kc.lsc-ac-mid{border-top-color:#F59E0B;} .lsc-ac-kc.lsc-ac-mid b{color:#92400E;} .lsc-ac-kc.lsc-ac-bad{border-top-color:#EF4444;} .lsc-ac-kc.lsc-ac-bad b{color:#B91C1C;}
.lsc-ac-empty{margin:0;padding:18px;text-align:center;font:600 16px/1.4 'Inter',sans-serif;color:#475569;background:#fff;border:1px dashed #CBD5E1;border-radius:12px;}
.lsc-ac .lsc-sec{border:1px solid #CBD5E1;border-radius:12px;box-shadow:none;} .lsc-ac .lsc-sec > h3{background:#0F172A;}
.lsc-ac .lsc-sec > h3:not(.lsc-ac-ch) span{color:#CBD5E1;}
.lsc-ac-nars{display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:10px;padding:12px 14px 14px;}
.lsc-ac-nar{padding:12px 14px;border-radius:12px;border:1px solid #CBD5E1;border-left:5px solid #94A3B8;background:#fff;cursor:pointer;}
.lsc-ac-nar:hover{background:#F8FAFC;} .lsc-ac-nar.lsc-ac-ok{border-left-color:#10B981;} .lsc-ac-nar.lsc-ac-mid{border-left-color:#F59E0B;} .lsc-ac-nar.lsc-ac-bad{border-left-color:#EF4444;}
.lsc-ac-nar header{display:flex;justify-content:space-between;align-items:center;gap:8px;} .lsc-ac-nar header b{font:800 17px/1.2 'Poppins','Inter',sans-serif;}
.lsc-ac-nar p{margin:6px 0 0;font:600 14.5px/1.45 'Inter',sans-serif;color:#1E293B;} .lsc-ac-nar .lsc-ac-q{color:#475569;font-style:italic;}
.lsc-ac-rk{font-size:18px;font-weight:800;}
.lsc-ac .lsc-c.lsc-v-ok{background:#D1FAE5;color:#065F46;} .lsc-ac .lsc-c.lsc-v-mid{background:#FEF3C7;color:#92400E;} .lsc-ac .lsc-c.lsc-v-bad{background:#FEE2E2;color:#991B1B;}
.lsc-ac .lsc-t tbody tr[tabindex]:hover td:not(.lsc-c),.lsc-ac .lsc-t tbody tr.on td:not(.lsc-c){background:#FFFBEB;} .lsc-ac .lsc-t tbody tr.on td.lsc-name{box-shadow:inset 4px 0 0 #F59E0B;}
@media (max-width:760px){ .lsc-ac-head h2{font-size:26px;} .lsc-ac-pills{margin-left:0;} .lsc-ac-day > summary{flex-wrap:wrap;} .lsc-ac-dt{white-space:normal;flex-basis:100%;order:2;} .lsc-ac-tab{flex:1 1 45%;} }
@media (prefers-reduced-motion:reduce){ .lsc-ac-b,.lsc-ac-chev::before{transition:none;} }
@media print{ .lsc-ac-acts,.lsc-ac-tabs{display:none;} .lsc-ac-head,.lsc-ac-pill,.lsc-ac-dn,.lsc-ac-alert{-webkit-print-color-adjust:exact;print-color-adjust:exact;} }
`;
document.head.appendChild(st);
})();
