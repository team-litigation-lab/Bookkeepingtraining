/* ============================================================
   🏅 This course on the standard LSH Scorecard (js/lsh-scorecard.js, the same file in every linear LSH course).
   It plugs in what this course grades, with CSScore's own computation (js/cs-scorecard.js): each day's score, result
   and remark, and a row per graded piece with its 🧾 why, ⭐ done well, ❌ what was wrong and 💡 to do better.
   Every approved trainee (trainee:<id>, written by the Worker when the LSH Training Portal signs them in) is on the
   trainer's 🏅 Scorecards by themselves, in their batch, read again once a minute while the page is open.

   It reads, per trainee: trainee:<id> (dayProgress; the standard reads it with the grades) and progress:<id> (practice,
   answerGrades, answers, desk), in one get-many.
   CSScoreSource.list / getMany are the store reads (the Worker's /api/storage/list and /api/storage/get-many).
   ============================================================ */
(function(){
"use strict";
if(!window.LSHScorecard || !window.CSScore || !window.LN_COURSE) return;
const COURSE = () => window.LN_COURSE;
const asObj = (v) => { if(v && typeof v === "string"){ try{ v = JSON.parse(v); }catch(e){ return null; } } return v && typeof v === "object" ? v : null; };

// the store, 100 keys a request: values in key order, null where there is nothing, null for every key of a request that failed
const SRC = window.CSScoreSource = {
  async list(prefix){ const j = await window.api("/api/storage/list", { prefix }); return (j && j.keys) || []; },
  async getMany(keys){
    const out = [];
    for(let i = 0; i < keys.length; i += 100){
      const part = keys.slice(i, i + 100);
      let vals = null;
      try{ vals = ((await window.api("/api/storage/get-many", { keys: part })) || {}).values || null; }catch(e){ vals = null; }
      part.forEach((k) => out.push(vals && vals[k] != null ? vals[k] : null));
    }
    return out;
  }
};

// 📚 the day's steps done, as the trainee's card shows them (dayProgress[day].modules)
function stepsLine(d, t){
  if(!d || !Array.isArray(d.modules) || !d.modules.length) return "";
  const dp = ((t || {}).dayProgress || {})[d.day] || ((t || {}).dayProgress || {})[String(d.day)] || {};
  const ms = d.modules.filter((m) => m.kind !== "video" && m.kind !== "videos"), done = ms.filter((m) => dp.modules && dp.modules[m.id]).length;
  return `📚 Steps ${dp.done ? ms.length : done} / ${ms.length}`;
}
// ⚖ the law-firm bookkeeping rubric: what each graded piece shows about a bookkeeper a law firm can trust with its books.
// Every day's Practice Lab has a Whitfield & Osei Law task (client funds, trust and client costs); Day 5 is trust accounting.
const LAW_DIMS = [
  { id: "ta", icon: "⚖️", label: "Trust Accounting & Client Funds" },
  { id: "rc", icon: "🔁", label: "Reconciliation & Accuracy" },
  { id: "tx", icon: "🧾", label: "Recording Transactions in QBO" },
  { id: "cm", icon: "✉️", label: "Reporting & Communication to the Firm" }
];
function dimsFor(day, name){
  const n = Number(day), t = String(name || "");
  if(/written/i.test(t)) return n === 5 ? ["cm", "ta"] : ["cm"];
  if(/knowledge check/i.test(t)) return n === 5 ? ["ta"] : n === 4 ? ["rc"] : ["tx"];
  if(/practice lab/i.test(t)) return n === 5 ? ["ta", "rc"] : n === 4 ? ["rc", "ta"] : ["tx", "ta"];
  return ["tx"];
}
// ⚖ where each day meets a law firm's books (the Batch Sheet shows it under the day)
const LAW_DAY = {
  1: "A law firm's books: operating vs. IOLTA trust accounts, Client Trust Liability, Advanced Client Costs, client confidentiality",
  2: "A law firm's money in: earned fees to operating, retainers and settlements to trust, never auto-add a trust deposit",
  3: "A law firm's bills: client costs advanced and billed back, retainers applied with approval, attorneys and 1099s",
  4: "A law firm's month-end: reconcile operating and trust, client ledgers never below $0, payroll from operating only",
  5: "Law firm trust accounting: client ledgers, earned-fee transfers and the monthly three-way reconciliation"
};
// CSScore's card, in the standard's shape
function compute(rec, extra){
  const id = rec.id, t = asObj((extra || {})["trainee:" + id]) || rec, prog = asObj((extra || {})["progress:" + id]) || {};
  const s = CSScore.compute(t, prog);
  return {
    days: s.days.map((x, i) => ({ n: x.day, score: x.score, result: x.result, remark: x.remark, progress: stepsLine(COURSE().days[i], t),
      pieces: CSScore.rowsOf(COURSE().days[i], t, prog).map((p) => ({ name: p.name, sub: p.sub, score: p.score, why: p.why, great: p.great, wrong: p.wrong, better: p.better, dims: dimsFor(x.day, p.name) })) })),
    overall: s.average, result: s.result
  };
}

window.CSScoreSetup = { compute };
LSHScorecard.setup({
  course: COURSE().title,
  pass: CSScore.PASS,
  days: () => COURSE().days.map((d) => ({ n: d.day, title: d.title, law: LAW_DAY[d.day] || "" })),
  dims: LAW_DIMS,
  focus: { id: "ta", label: "Law-firm readiness", note: "the Trust Accounting & Client Funds average" },
  kicker: "Bookkeeping for Law Firms",
  keys: (id) => ["progress:" + id],
  compute,
  list: (prefix) => SRC.list(prefix),
  getMany: (keys) => SRC.getMany(keys),
  // the signed-in trainee's own records, as this page holds them (their latest work, saved or about to be)
  me: () => { const S = window.state; return S && S.trainee ? { rec: Object.assign({ id: S.traineeId }, S.trainee), extra: { ["trainee:" + S.traineeId]: S.trainee, ["progress:" + S.traineeId]: S.progress || {} } } : null; },
  redraw: () => window.render(),
  // 🎓 the trainer's page as the LSH Academy Batch Sheet; a new tab starts on its first page
  layout: "academy",
  onTab: () => { try{ if(typeof PG !== "undefined") PG.at = 0; }catch(e){} }
});
})();
