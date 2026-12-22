/* ============================================================
   🖥 The Brightline workstation: the Practice Lab played as the job.
   Each lab activity opens at the bookkeeping assistant's desk:
     left   the Client File: Marisol's email with the assignment, and every exhibit as a document tab;
     right  the app the work happens in:
            💬 Chat      a decision: Marisol (or the client) asks, the trainee replies, the sender answers;
            ✅ Tasks     an order task: put the steps in order;
            📗 QuickBooks Online · practice view: a journal entry, the bank feed, a reconciliation or a form,
                         graded field by field.
   One screen, no scrolling: the workstation fills the stage, and each pane's type steps down until it fits (fitWs).
   Sims with workstation: true (js/bk-practice.js, written by tools/build_platform.py) play here; every other sim (the
   Knowledge Check) stays on js/cs-practice.js. Progress is saved as cs-practice saves it (state.progress.practice[id]),
   so the Scorecard, the day's completion and Admin read it unchanged.
   ============================================================ */
(function(){
  if(!window.CSPractice) return;
  const base = { html: CSPractice.html };
  const E = (t) => window.esc(t);
  const sims = () => window.CS_PRACTICE || {};
  const isWs = (m) => !!(sims()[m.sim] || {}).workstation;
  const runs = {};
  const money = (n) => (n < 0 ? "−$" : "$") + Math.abs(Number(n)).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const cents = (x) => Math.round(Number(String(x == null ? "" : x).replace(/[$,\s]/g, "")) * 100);
  const blank = (x) => String(x == null ? "" : x).replace(/[$,\s]/g, "") === "";
  const norm = (t) => String(t == null ? "" : t).toLowerCase().replace(/[‐-―−]/g, "-").replace(/\s+/g, "");
  const normDate = (t) => { const m = /^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{2,4})$/.exec(String(t || "").trim()); if(!m) return ""; const y = m[3].length === 2 ? "20" + m[3] : m[3]; return `${m[1].padStart(2, "0")}/${m[2].padStart(2, "0")}/${y}`; };
  const initials = (n) => String(n).replace(/\(.*?\)/g, "").split(/[\s,]+/).filter((w) => /^[A-Z]/.test(w)).slice(0, 2).map((w) => w[0]).join("");

  function steps(sim){ return sim.scenarios.flatMap((s, si) => s.steps.map((st, k) => ({ si, k, st }))); }
  function worth(st){ return { order: (st.items || []).length, journal: (st.lines || []).length, feed: (st.rows || []).length, reconcile: (st.items || []).length, form: (st.fields || []).length }[st.t] || 1; }
  function run(id){ return runs[id] || (runs[id] = fresh()); }
  function fresh(started){ return { at: 0, got: [], answered: false, input: null, tab: 0, started: !!started }; }
  function saved(id){ return (((window.state || {}).progress || {}).practice || {})[id] || null; }
  function scoreOf(r){ const e = r.got.reduce((a, g) => a + (g ? g[0] : 0), 0), w = r.got.reduce((a, g) => a + (g ? g[1] : 0), 0); return w ? Math.round(100 * e / w) : 0; }
  function shuffled(r, n){ if(!r.perm || r.perm.length !== n){ const p = [...Array(n).keys()]; for(let i = n - 1; i > 0; i--){ const j = Math.floor(Math.random() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; } if(p.every((x, i) => x === i) && n > 1) [p[0], p[1]] = [p[1], p[0]]; r.perm = p; } return r.perm; }
  const cur = (id) => { const m = window.moduleById(id), sim = sims()[m.sim], all = steps(sim), r = run(id); return { m, sim, all, r, c: all[r.at] }; };

  /* ---------- the screens ---------- */
  /* 🏛 View 4 (the LSH Academy Practice Lab): DAY N'S ACTIVITIES on the left (25%); on the right (75%) the activity:
     a navy header (title, SKILL ACTIVITY, Your Task, 💡 Tips), the Your Case banner, WHAT TO DO, the work (the app and
     the open document side by side) and the case files as navy buttons along the bottom. */
  function side(sim, at, done){
    return `<aside class="ac-acts" aria-label="Activities"><h3 class="ac-eyebrow">Day ${E(String(sim.day || ""))}'s Activities</h3><ol>${sim.scenarios.map((s, i) => {
      const st = done || i < at ? "done" : i === at ? "on" : "";
      return `<li class="${st}"><span class="ac-ck">${st === "done" ? "✓" : i + 1}</span><span class="ac-at">${E(s.title)}</span></li>`; }).join("")}</ol></aside>`;
  }
  const WHAT = {
    choice: ["Read the case file and the message", "Pick the reply that does the job right", "Read the answer, then Next →"],
    order: ["Read the case file", "Tap the steps in the order you'd do them", "Check the order, then Next →"],
    journal: ["Read the email and the exhibits", "Post the entry: account, Dr or Cr, amount", "Save: debits must equal credits"],
    feed: ["Read the email and the bank lines", "Choose Add, Match, Transfer or Exclude", "Pick the category or match, then Save"],
    reconcile: ["Open the bank statement exhibit", "Tick what cleared the bank", "Difference $0.00, then Finish now"],
    form: ["Read the email and the exhibits", "Fill in every field from the file", "Save, check the feedback, then Next →"]
  };
  const TIPS = {
    choice: "Think like the job: what would Marisol sign off on? Stay in your lane (record, categorize, reconcile) and route tax or judgment calls to the CPA in writing.",
    order: "Picture doing it in QuickBooks: you set things up before you record, and you review before you close. ↩ Undo takes back your last pick.",
    journal: "Every entry balances: total debits = total credits. Assets and expenses rise with a debit; liabilities, equity and income rise with a credit. Use the exact account names from the chart.",
    feed: "Match when the transaction is already in QuickBooks (an invoice payment, a deposit), so you never count it twice. Transfer moves money between your own accounts. Exclude only duplicates and personal items.",
    reconcile: "Tick only what's on the bank statement. Beginning balance + cleared items = the statement's ending balance, so the Difference reaches $0.00.",
    form: "Copy the details from the client file exactly: names, dates (MM/DD/YYYY), amounts and terms. The feedback shows each field you missed."
  };
  function html(m){
    const sim = sims()[m.sim], r = run(m.id), all = steps(sim), prev = saved(m.id);
    sim.day = sim.day || (window.moduleById(m.id) || {}).day;
    const trail = (t) => setTimeout(() => { const el = document.getElementById("ac-trail-act"); if(el) el.textContent = t; }, 0);
    if(r.at >= all.length){ trail(`${sim.scenarios.length} activities · done`); return `<div class="ws ac-ws">${side(sim, 0, true)}<section class="ac-stage">${doneHtml(m, sim, r)}</section></div>`; }
    if(!r.started){ trail(`${sim.scenarios.length} activities · ${sim.title}`); return `<div class="ws ac-ws ws-intro">${side(sim, -1)}<section class="ac-stage"><div class="ws-hello ws-hello2" data-min="16">
      <div class="ws-hello-h"><div class="ws-badge">🖥 Brightline Bookkeeping Partners · Your workstation</div>
      <h3>${E(sim.title)}</h3></div>
      <div class="ws-story"><span class="ws-story-k">📁 The client file</span><p>${E(sim.intro)}</p></div>
      <div class="ws-go"><ol class="ws-plan">${sim.scenarios.map((s, i) => `<li><b>${i + 1}</b><span>${E(s.title)}</span><small>${s.steps.length} task${s.steps.length === 1 ? "" : "s"}</small></li>`).join("")}</ol>
      <p class="ws-meta">Work each assignment the way you would on the job: read Marisol's email and the client file, do the work in QuickBooks, and answer the messages. Scored out of 100${prev ? ` · your best so far: <b>${prev.best}</b>` : ""}.</p>
      <button class="btn btn-primary" type="button" onclick="BKSim.start('${m.id}')">Sign in to the workstation →</button></div></div></section></div>`; }
    const c = all[r.at], sc = sim.scenarios[c.si], st = c.st;
    trail(`Activity ${c.si + 1} of ${sim.scenarios.length} · ${sc.title}`);
    const docs = [{ icon: "✉", label: "Email · " + (sc.mail ? sc.mail.from : "Marisol Vance, CPA"), mail: true }].concat((sc.docs || []).map((d) => ({ icon: "📎", label: d.label, content: d.content })));
    const tab = Math.min(r.tab || 0, docs.length - 1), d = docs[tab];
    const doc = d.mail ? `<div class="ws-mail"><div class="ws-mh"><b>From:</b> ${E(sc.mail.from)}<br><b>To:</b> You (bookkeeping assistant)<br><b>Subject:</b> ${E(sc.mail.subject)}</div><p>${E(sc.mail.body)}</p></div>`
      : `<pre class="ws-pre">${E(String(d.content || "").replace(/^Exhibit \d+\s*-\s*/i, ""))}</pre>`;
    const docName = (x) => x.mail ? "Marisol's email" : x.label.replace(/^Exhibit (\d+)\s*-\s*/i, "Ex. $1 · ");
    return `<div class="ws ac-ws">${side(sim, c.si)}
      <section class="ac-stage">
        <header class="ac-sh"><div class="ac-sh-t"><h2>${E(sc.title)}</h2><span class="ac-skill">Skill Activity</span></div>
          <p class="ws-top"><b>Your Task</b> · <span class="mono">Activity ${c.si + 1} of ${sim.scenarios.length} · Task ${c.k + 1} of ${sc.steps.length}</span> · <span class="mono">Score so far: ${scoreOf(r)}</span></p>
          <button class="ac-tips" type="button" onclick="BKSim.tips('${m.id}')">💡 Tips</button></header>
        <div class="ac-case"><span class="ac-case-ic" aria-hidden="true">📁</span><div><b>Your Case · ${E(sim.client || sim.company || "")}</b><p>${E(sc.mail ? sc.mail.subject : sc.title)}</p></div></div>
        <div class="ac-what"><span class="ac-eyebrow">What to do</span>${(WHAT[st.t] || WHAT.form).map((x, i) => `<span class="ac-wstep"><i>${i + 1}</i><span class="mono">${E(x)}</span></span>`).join("")}</div>
        <div class="ac-work ws-grid">
          <section class="ws-app ws-app-${appOf(st)}" aria-label="${E(appName(st, sim))}"><div class="ws-bar"><i></i><i></i><i></i><b>${E(appName(st, sim))}</b>${appOf(st) === "qbo" ? `<span class="qbo-rep">LSH training replica</span>` : ""}</div>
            ${appOf(st) === "qbo" ? qboShell(st, sim, stepHtml(m, r, st)) : `<div class="ws-body fit" data-min="14">${stepHtml(m, r, st)}</div>`}</section>
          <aside class="ac-doc" aria-label="Case file"><div class="ws-ttl">${d.icon} ${E(docName(d))}</div><div class="ws-doc fit" data-min="13">${doc}</div></aside>
        </div>
        <div class="ws-file ac-res" role="tablist" aria-label="Case files">${docs.map((x, i) => `<button type="button" role="tab" aria-selected="${i === tab}" class="ws-tab${i === tab ? " on" : ""}" onclick="BKSim.tab('${m.id}', ${i})">${x.icon} ${E(docName(x))}</button>`).join("")}</div>
      </section></div>`;
  }
  const appOf = (st) => ({ choice: "chat", order: "tasks" }[st.t] || "qbo");
  function appName(st, sim){
    if(st.t === "choice") return "💬 Brightline Chat · " + (st.from || "Marisol Vance, CPA");
    if(st.t === "order") return "✅ Tasks · Brightline";
    const what = { journal: "Journal entry", feed: "Bank transactions · For review", reconcile: "Reconcile", form: st.screen || "Form" }[st.t];
    return `📗 QuickBooks Online · practice view · ${sim.company || sim.client || ""} · ${what}`;
  }

  /* 📗 The QuickBooks Online practice view, laid out like the real app so a VA practises where things are: the left
     navigation (the area the task lives in is lit), the top bar (company, search, + New, ⚙ settings, help), the area's
     tabs and the page title. The page scrolls inside the app window at a readable size, as QuickBooks does; Save stays
     pinned at the bottom. A training replica: no Intuit marks, and nothing here talks to QuickBooks. */
  const QBO_NAV = [["dash", "▦", "Dashboard"], ["tx", "⇄", "Transactions"], ["sales", "$", "Sales"], ["exp", "🧾", "Expenses"], ["pay", "👥", "Payroll"], ["rep", "📊", "Reports"], ["tax", "🏛", "Taxes"], ["acct", "📒", "Accounting"]];
  const QBO_SUB = {
    tx: ["Bank transactions", "App transactions", "Receipts", "Reconcile", "Rules", "Chart of accounts"],
    sales: ["Overview", "All sales", "Invoices", "Customers", "Products & services"],
    exp: ["Expenses", "Bills", "Vendors", "Contractors"],
    pay: ["Overview", "Employees", "Contractors", "1099 filings"],
    rep: ["Standard", "Custom reports", "Management reports"],
    acct: ["Chart of accounts", "Reconcile", "Journal entries"],
    gear: ["Account and settings", "Chart of accounts", "Products and services", "Recurring transactions"]
  };
  function qboLoc(st){
    const path = String(st.path || ""), scr = String(st.screen || "");
    if(st.t === "feed") return { nav: "tx", sub: "Bank transactions", title: "Bank transactions" };
    if(st.t === "reconcile") return { nav: "tx", sub: "Reconcile", title: "Reconcile · " + (st.account || "") };
    if(st.t === "journal") return { nav: "acct", sub: "Journal entries", title: "Journal Entry", newOn: true };
    const title = scr.replace(/ · .*$/, "") || "Form";
    if(/^⚙/.test(path)) return { nav: "", gear: true, sub: /Chart of accounts/.test(path) ? "Chart of accounts" : /Products and services/.test(path) ? "Products and services" : "Account and settings", title: scr || title };
    if(/^Reports/.test(path)) return { nav: "rep", sub: "Standard", title: scr || title };
    if(/^Payroll/.test(path)) return { nav: "pay", sub: /Contractors/.test(path) ? "Contractors" : "Overview", title: scr || title };
    if(/Rules/.test(path)) return { nav: "tx", sub: "Rules", title: scr || title };
    if(/^Reconcile/.test(path)) return { nav: "tx", sub: "Reconcile", title, newOn: false };
    const newOn = /^\+ New/.test(path);
    if(/Bill|Expense|Check|Vendor/.test(title)) return { nav: "exp", sub: /Bill/.test(title) ? "Bills" : "Expenses", title, newOn };
    if(/Invoice|payment|Credit memo|Sales receipt|Estimate|Customer/i.test(title)) return { nav: "sales", sub: /Invoice/.test(title) ? "Invoices" : "All sales", title, newOn };
    if(/deposit|Transfer/i.test(title)) return { nav: "tx", sub: "Bank transactions", title, newOn };
    return { nav: "acct", sub: "", title, newOn };
  }
  function qboShell(st, sim, inner){
    const L = qboLoc(st), subs = QBO_SUB[L.gear ? "gear" : L.nav] || [];
    return `<div class="qbo">
      <nav class="qbo-nav" aria-label="QuickBooks navigation (practice view)">${QBO_NAV.map(([k, ic, t]) => `<span class="qbo-ni${k === L.nav ? " on" : ""}"${k === L.nav ? ' aria-current="page"' : ""}><i aria-hidden="true">${ic}</i><span>${t}</span></span>`).join("")}</nav>
      <div class="qbo-main">
        <div class="qbo-top"><b class="qbo-co">${E(sim.company || sim.client || "")}</b><span class="qbo-search" aria-hidden="true">🔍 Search</span>
          <span class="qbo-new${L.newOn ? " on" : ""}">＋ New</span><span class="qbo-ic${L.gear ? " on" : ""}" title="Settings">⚙</span><span class="qbo-ic" title="Help">?</span><span class="qbo-av" aria-hidden="true">VA</span></div>
        ${subs.length ? `<div class="qbo-sub">${subs.map((t) => `<span class="${t === L.sub ? "on" : ""}">${E(t)}</span>`).join("")}</div>` : ""}
        <div class="qbo-h"><h3>${E(L.title)}</h3>${st.path ? `<span class="qbo-crumb">🖱 ${E(st.path)}</span>` : ""}</div>
        <div class="ws-body fit qbo-page" data-min="13">${inner}</div>
      </div></div>`;
  }

  function fbHtml(ok, part, text){ return `<div class="px-fb ${ok ? "ok" : part ? "part" : "bad"}">${ok ? "✅ " : part ? "◐ " : "✗ "}${E(text)}</div>`; }
  function nextBtn(id, r){ const g = r.got[r.at]; return `<div class="ws-next">${g ? `<span class="mono">${g[0]} of ${g[1]} right</span>` : ""}<button class="btn btn-primary" type="button" onclick="BKSim.next('${id}')">Next →</button></div>`; }
  const sel = (id, opts, val, dis, ph) => `<select id="${id}" ${dis ? "disabled" : ""}><option value="">${E(ph || "Choose…")}</option>${opts.map((o) => `<option${o === val ? " selected" : ""}>${E(o)}</option>`).join("")}</select>`;

  function stepHtml(m, r, st){
    const id = m.id, done = r.answered;
    if(st.t === "choice"){
      const who = st.from || "Marisol Vance, CPA", me = done ? st.options[r.input] : null;
      return `<div class="ws-chat"><div class="ws-msg them"><span class="ws-av">${E(initials(who))}</span><div><small>${E(who)}</small><p>${E(st.q)}</p></div></div>
        ${done ? `<div class="ws-msg me"><div><small>You</small><p>${E(me.a)}</p></div><span class="ws-av">You</span></div>
          <div class="ws-msg them"><span class="ws-av">${E(initials(who.includes("client") ? "Marisol Vance" : who))}</span><div><small>${E(who.includes("(") && !/marisol/i.test(who) ? "Marisol Vance, CPA" : who)}</small>${fbHtml(me.ok, false, me.fb)}</div></div>${nextBtn(id, r)}`
        : `<div class="ws-replies" role="group" aria-label="Your reply"><small>Reply with…</small>${st.options.map((o, i) => `<button class="px-opt" type="button" onclick="BKSim.choose('${id}', ${i})">${E(o.a)}</button>`).join("")}</div>`}</div>`;
    }
    if(st.t === "order"){
      const perm = shuffled(r, st.items.length), picked = r.pick || [];
      if(done) return `<p class="ws-q">${E(st.q)}</p><ol class="px-order">${st.items.map((t, i) => { const ok = r.input[i] === i; return `<li class="${ok ? "ok" : "bad"}">${ok ? "✅" : "✗"} ${E(st.items[r.input[i]])}${ok ? "" : ` <span class="px-should">(should be: ${E(t)})</span>`}</li>`; }).join("")}</ol>${(() => { const bad = st.items.filter((_, i) => r.input[i] !== i).length; return fbHtml(!bad, false, bad ? `${bad} of ${st.items.length} steps are out of place. Each ✗ shows the step that belongs there: set things up before you record, and review before you close.` : "Right order: set up, record, then review and close."); })()}${nextBtn(id, r)}`;
      return `<p class="ws-q">${E(st.q)}</p><p class="ws-meta">Click the tasks in the order you'd do them.${picked.length ? ` <button class="btn btn-sm btn-ghost" type="button" onclick="BKSim.unpick('${id}')">↶ Undo</button>` : ""}</p>
        <ol class="px-order">${picked.map((i) => `<li>${E(st.items[i])}</li>`).join("")}</ol>
        <div class="ws-picks">${perm.filter((i) => !picked.includes(i)).map((i) => `<button class="px-opt" type="button" onclick="BKSim.pick('${id}', ${i})">${E(st.items[i])}</button>`).join("")}</div>`;
    }
    if(st.t === "journal"){
      const n = st.lines.length + 1, v = r.input || { rows: Array.from({ length: n }, () => ({})) };
      const tot = (k) => v.rows.reduce((a, x) => a + (cents(x[k]) || 0), 0);
      return `<p class="ws-q">${E(st.q)}</p>
        <div class="qb-row"><label>Journal date<input value="${E(st.date || "")}" disabled></label>${st.memo ? `<label class="wide">Memo<input value="${E(st.memo)}" disabled></label>` : ""}</div>
        <table class="qb-t"><thead><tr><th>#</th><th>Account</th><th class="num">Debits</th><th class="num">Credits</th>${done ? "<th></th>" : ""}</tr></thead><tbody>
        ${v.rows.map((x, i) => `<tr class="${done ? (x.ok ? "ok" : x.account || x.debit || x.credit ? "bad" : "") : ""}"><td>${i + 1}</td><td>${sel(`qb-${id}-a${i}`, st.accounts, x.account, done)}</td>
          <td class="num"><input id="qb-${id}-d${i}" inputmode="decimal" value="${E(x.debit || "")}" ${done ? "disabled" : `oninput="BKSim.jtot('${id}')"`}></td>
          <td class="num"><input id="qb-${id}-c${i}" inputmode="decimal" value="${E(x.credit || "")}" ${done ? "disabled" : `oninput="BKSim.jtot('${id}')"`}></td>${done ? `<td>${x.ok ? "✅" : x.account || x.debit || x.credit ? "✗" : ""}</td>` : ""}</tr>`).join("")}
        <tr class="qb-tot"><td></td><td>Total</td><td class="num" id="qb-${id}-td">${money(tot("debit") / 100)}</td><td class="num" id="qb-${id}-tc">${money(tot("credit") / 100)}</td>${done ? "<td></td>" : ""}</tr></tbody></table>
        ${done ? `${fbHtml(r.got[r.at][0] === r.got[r.at][1], r.got[r.at][0] > 0, (r.got[r.at][0] === r.got[r.at][1] ? "Saved. " : "The entry should be: " + st.lines.map((l) => `${l.account} ${l.debit != null ? "Dr " + money(l.debit) : "Cr " + money(l.credit)}`).join("; ") + ". ") + st.fb)}${nextBtn(id, r)}`
          : `<div class="ws-act"><span class="ws-meta">Debits must equal credits.</span><button class="btn btn-primary" type="button" onclick="BKSim.saveJournal('${id}')">Save and close</button></div>`}`;
    }
    if(st.t === "feed"){
      const v = r.input || st.rows.map(() => ({}));
      const opts = (a) => a === "Add" ? st.categories : a === "Transfer" ? (st.transferTo || []) : a === "Match" ? (st.matches || []) : [];
      return `<p class="ws-q">${E(st.q)}</p><div class="qb-feedh"><div class="qb-acct"><small>Bank account</small><b>🏦 ${E(st.bank || "Bank account")}</b></div><div class="qb-ftabs" aria-hidden="true"><span class="on">For review (${st.rows.length})</span><span>Categorized</span><span>Excluded</span></div></div>
        <table class="qb-t qb-feed"><thead><tr><th>Date</th><th>Description</th><th class="num">Spent</th><th class="num">Received</th><th>Action</th><th>Category or match</th></tr></thead><tbody>
        ${st.rows.map((row, i) => { const x = v[i] || {}, ok = done && x.ok; return `<tr class="${done ? (ok ? "ok" : "bad") : ""}"><td>${E(row.date)}</td><td><b>${E(row.desc)}</b>${done ? `<small class="qb-why">${ok ? "✅" : "✗ " + E(row.action + (row.category ? ": " + row.category : "")) + "."} ${E(row.why)}</small>` : ""}</td>
          <td class="num">${row.amount < 0 ? money(-row.amount) : ""}</td><td class="num">${row.amount > 0 ? money(row.amount) : ""}</td>
          <td>${sel(`qb-${id}-x${i}`, ["Add", "Match", "Transfer", "Exclude"], x.action, done, "Action…").replace("<select", `<select onchange="BKSim.feedAct('${id}', ${i})"`)}</td>
          <td>${x.action === "Exclude" ? `<span class="ws-meta">Excluded</span>` : x.action ? sel(`qb-${id}-y${i}`, opts(x.action), x.category, done) : `<span class="ws-meta">Choose an action</span>`}</td></tr>`; }).join("")}</tbody></table>
        ${done ? `${fbHtml(r.got[r.at][0] === r.got[r.at][1], r.got[r.at][0] > 0, st.fb)}${nextBtn(id, r)}` : `<div class="ws-act"><span class="ws-meta">Add, Match, Transfer or Exclude each line.</span><button class="btn btn-primary" type="button" onclick="BKSim.saveFeed('${id}')">Confirm</button></div>`}`;
    }
    if(st.t === "reconcile"){
      const v = r.input || st.items.map(() => false);
      const cl = cents(st.beginning) + st.items.reduce((a, it, i) => a + (v[i] ? cents(it.amount) : 0), 0), diff = cents(st.ending) - cl;
      return `<p class="ws-q">${E(st.q)}</p>
        <div class="qb-rech"><div><small>Account</small><b>${E(st.account)}</b></div><div><small>Statement ending date</small><b>${E(st.statementEnding)}</b></div><div><small>Beginning balance</small><b>${money(st.beginning)}</b></div><div><small>Ending balance</small><b>${money(st.ending)}</b></div>
          <div><small>Cleared balance</small><b id="qb-${id}-cl">${money(cl / 100)}</b></div><div class="qb-diff ${diff === 0 ? "zero" : ""}" id="qb-${id}-dfw"><small>Difference</small><b id="qb-${id}-df">${money(diff / 100)}</b></div></div>
        <table class="qb-t"><thead><tr><th>✓</th><th>Date</th><th>Ref no.</th><th>Payee</th><th class="num">Payment</th><th class="num">Deposit</th>${done ? "<th></th>" : ""}</tr></thead><tbody>
        ${st.items.map((it, i) => { const ok = done && !!v[i] === !!it.cleared; return `<tr class="${done ? (ok ? "ok" : "bad") : ""}"><td><input type="checkbox" id="qb-${id}-k${i}" ${v[i] ? "checked" : ""} ${done ? "disabled" : `onchange="BKSim.tick('${id}')"`} aria-label="Cleared: ${E(it.payee)}"></td>
          <td>${E(it.date)}</td><td>${E(it.ref || "")}</td><td>${E(it.payee)}</td><td class="num">${it.amount < 0 ? money(-it.amount) : ""}</td><td class="num">${it.amount > 0 ? money(it.amount) : ""}</td>${done ? `<td>${ok ? "✅" : it.cleared ? "✗ on the statement" : "✗ outstanding"}</td>` : ""}</tr>`; }).join("")}</tbody></table>
        ${done ? `${fbHtml(r.got[r.at][0] === r.got[r.at][1], r.got[r.at][0] > 0, st.fb)}${nextBtn(id, r)}` : `<div class="ws-act"><span class="ws-meta">Tick what's on the statement. Never force a difference.</span><button class="btn btn-primary" type="button" onclick="BKSim.saveRec('${id}')">Finish now</button></div>`}`;
    }
    if(st.t === "form"){
      const v = r.input || st.fields.map(() => "");
      return `<p class="ws-q">${E(st.q)}</p>
        <div class="qb-form"><div class="qb-fh">${E(st.screen || "Form")}</div><div class="qb-fg">${st.fields.map((f, i) => { const ok = done && okField(f, v[i]);
          const ctl = f.kind === "select" ? sel(`qb-${id}-f${i}`, f.options, v[i], done) : `<input id="qb-${id}-f${i}" ${f.kind === "money" ? 'inputmode="decimal" placeholder="0.00"' : f.kind === "date" ? 'placeholder="MM/DD/YYYY"' : ""} value="${E(v[i])}" ${done ? "disabled" : ""} autocomplete="off" spellcheck="false">`;
          return `<label class="${done ? (ok ? "ok" : "bad") : ""}"><span>${E(f.label)}${done ? (ok ? " ✅" : ` ✗ <em>${E(f.kind === "money" ? money(f.answer) : f.answer)}</em>`) : ""}</span>${ctl}</label>`; }).join("")}</div></div>
        ${done ? `${fbHtml(r.got[r.at][0] === r.got[r.at][1], r.got[r.at][0] > 0, st.fb)}${nextBtn(id, r)}` : `<div class="ws-act"><span class="ws-meta">Fill in every field.</span><button class="btn btn-primary" type="button" onclick="BKSim.saveForm('${id}')">Save and close</button></div>`}`;
    }
    return "";
  }
  function okField(f, v){
    if(f.kind === "money") return !blank(v) && cents(v) === cents(f.answer);
    if(f.kind === "date") return normDate(v) === f.answer;
    return norm(v) === norm(f.answer);
  }

  function doneHtml(m, sim, r){
    const s = scoreOf(r), prev = saved(m.id), all = steps(sim);
    const per = sim.scenarios.map((sc, si) => { let e = 0, w = 0; all.forEach((x, i) => { if(x.si === si && r.got[i]){ e += r.got[i][0]; w += r.got[i][1]; } }); return `<li><span>${E(sc.title)}</span><b>${w ? Math.round(100 * e / w) : 0}</b></li>`; }).join("");
    return `<div class="ws ws-intro"><div class="ws-hello"><div class="ws-badge">🖥 Signed out of the workstation</div><h3>${E(sim.title)}: ${s}/100</h3>
      <p>${s >= 80 ? "Marisol signs off on your work: you're ready for the live file." : "Marisol sends it back for another pass. Go over the feedback, then practice again: aim for 80 or more."}${prev ? ` Your best: <b>${prev.best}</b> (${prev.runs} run${prev.runs === 1 ? "" : "s"}).` : ""}</p>
      <ol class="ws-plan ws-res">${per}</ol>
      <button class="btn btn-ghost" type="button" onclick="BKSim.reset('${m.id}')">↻ Practice again</button></div></div>`;
  }

  /* ---------- one screen: each pane's type steps down until it fits (never a scrollbar) ---------- */
  function fitWs(root){
    (root || document).querySelectorAll(".ws .fit, .ws-hello, .labs-grid .lab-card .module-body").forEach((el) => {
      const min = Number(el.dataset.min) || 0, ov = getComputedStyle(el).overflowY;
      if(min ? ov === "visible" : ov !== "hidden") { el.style.fontSize = ""; return; }   // a phone: the page flows
      [...el.children].forEach((c) => { c.style.zoom = ""; });
      let s = el.classList.contains("ws-hello") ? 26 : 17; el.style.fontSize = s + "px";   // 🔠 the lab's intro starts big and bold
      const parts = [el, ...el.querySelectorAll(":scope > .ws-story, :scope > .ws-go")], over = () => parts.some((x) => x.scrollHeight > x.clientHeight + 1);
      while(over() && s > (min || 11)){ s -= 0.5; el.style.fontSize = s + "px"; }
      if(min) return;   // 📗 the QuickBooks page never shrinks past readable: it scrolls inside the app window instead
      // still too tall at 11px (a wide table, a long chat): the pane's content is zoomed down as a whole, to 55% at the least
      for(let z = 1; el.scrollHeight > el.clientHeight + 1 && z > 0.56; ){ z -= 0.03; [...el.children].forEach((c) => { c.style.zoom = z.toFixed(2); }); }
    });
  }
  let fitT = 0;
  window.addEventListener("resize", () => { clearTimeout(fitT); fitT = setTimeout(() => fitWs(), 80); });
  new MutationObserver(() => { const els = document.querySelectorAll(".ws:not([data-fit]), .labs-grid:not([data-fit])"); if(els.length){ els.forEach((w) => w.setAttribute("data-fit", "1")); fitWs(); } })
    .observe(document.documentElement, { childList: true, subtree: true });

  function redraw(id){
    const el = document.getElementById("px-" + id), m = window.moduleById(id); if(!el || !m) return;
    el.innerHTML = html(m); fitWs(el);
    const f = el.querySelector(".ws-body select:not([disabled]), .ws-body input:not([disabled])"); if(f && !run(id).answered) f.focus({ preventScroll: true });
    // after a check, the pane that scrolls (the QuickBooks page, a chat or task list) shows the feedback
    const fb = run(id).answered && el.querySelector(".ws-body .px-fb"), pg = fb && fb.closest(".ws-body");
    if(pg && pg.scrollHeight > pg.clientHeight + 1) pg.scrollTop = Math.max(0, fb.offsetTop - pg.offsetTop - 8);
  }
  function record(id, earned, w){ const r = run(id); r.got[r.at] = [earned, w]; r.answered = true; }
  function finish(id){
    const m = window.moduleById(id), r = run(id), s = scoreOf(r), st = window.state;
    if(!st || st.isAdmin || !st.progress) return;
    st.progress.practice = st.progress.practice || {};
    const p = st.progress.practice[id] || { best: 0, runs: 0 };
    st.progress.practice[id] = { best: Math.max(p.best || 0, s), last: s, runs: (p.runs || 0) + 1, at: new Date().toISOString(), sim: m.sim };
    window.saveProgress();
  }
  const val = (sid) => (document.getElementById(sid) || {}).value || "";

  window.BKSim = {
    fit: fitWs,
    start(id){ run(id).started = true; redraw(id); },
    tab(id, i){ run(id).tab = i; redraw(id); },
    choose(id, i){ const { c, r } = cur(id); if(r.answered) return; r.input = i; record(id, c.st.options[i].ok ? 1 : 0, 1); redraw(id); },
    pick(id, i){ const { c, r } = cur(id); r.pick = (r.pick || []).concat(i); if(r.pick.length === c.st.items.length){ r.input = r.pick; record(id, r.pick.filter((x, j) => x === j).length, c.st.items.length); } redraw(id); },
    unpick(id){ const r = run(id); r.pick = (r.pick || []).slice(0, -1); redraw(id); },
    jtot(id){ const { c } = cur(id); let d = 0, k = 0; for(let i = 0; i <= c.st.lines.length; i++){ d += cents(val(`qb-${id}-d${i}`)) || 0; k += cents(val(`qb-${id}-c${i}`)) || 0; }
      document.getElementById(`qb-${id}-td`).textContent = money(d / 100); document.getElementById(`qb-${id}-tc`).textContent = money(k / 100); },
    saveJournal(id){
      const { c, r } = cur(id), st = c.st;
      const rows = Array.from({ length: st.lines.length + 1 }, (_, i) => ({ account: val(`qb-${id}-a${i}`), debit: val(`qb-${id}-d${i}`).trim(), credit: val(`qb-${id}-c${i}`).trim() }));
      const used = rows.filter((x) => x.account || !blank(x.debit) || !blank(x.credit));
      if(used.length < 2){ window.toast("A journal entry needs at least two lines."); return; }
      if(used.some((x) => !x.account || blank(x.debit) === blank(x.credit) || isNaN(cents(x.debit || x.credit)))){ window.toast("Give each line an account and either a debit or a credit."); return; }
      const d = used.reduce((a, x) => a + (cents(x.debit) || 0), 0), k = used.reduce((a, x) => a + (cents(x.credit) || 0), 0);
      if(d !== k){ window.toast(`Debits (${money(d / 100)}) and credits (${money(k / 100)}) aren't equal yet. QuickBooks won't save it.`); return; }
      const left = st.lines.map((l) => ({ a: l.account, side: l.debit != null ? "debit" : "credit", amt: cents(l.debit != null ? l.debit : l.credit) }));
      let hit = 0;
      rows.forEach((x) => { const side = blank(x.debit) ? "credit" : "debit"; const j = left.findIndex((l) => l && l.a === x.account && l.side === side && l.amt === cents(x[side])); if(x.account && j >= 0){ left[j] = null; x.ok = true; hit++; } });
      r.input = { rows }; record(id, Math.max(0, hit - Math.max(0, used.length - st.lines.length)), st.lines.length); redraw(id);
    },
    feedAct(id, i){ const { c, r } = cur(id); r.input = r.input || c.st.rows.map(() => ({})); c.st.rows.forEach((_, k) => { r.input[k] = { action: val(`qb-${id}-x${k}`), category: val(`qb-${id}-y${k}`) }; }); r.input[i].category = ""; redraw(id); },
    saveFeed(id){
      const { c, r } = cur(id), st = c.st;
      const v = st.rows.map((_, k) => ({ action: val(`qb-${id}-x${k}`), category: val(`qb-${id}-y${k}`) }));
      if(v.some((x) => !x.action || (x.action !== "Exclude" && !x.category))){ window.toast("Choose an action, and its category or match, for every line."); return; }
      let hit = 0; v.forEach((x, k) => { const row = st.rows[k]; x.ok = x.action === row.action && (row.action === "Exclude" || x.category === row.category); if(x.ok) hit++; });
      r.input = v; record(id, hit, st.rows.length); redraw(id);
    },
    tick(id){ const { c, r } = cur(id), st = c.st; r.input = st.items.map((_, i) => !!(document.getElementById(`qb-${id}-k${i}`) || {}).checked);
      const cl = cents(st.beginning) + st.items.reduce((a, it, i) => a + (r.input[i] ? cents(it.amount) : 0), 0), diff = cents(st.ending) - cl;
      document.getElementById(`qb-${id}-cl`).textContent = money(cl / 100); document.getElementById(`qb-${id}-df`).textContent = money(diff / 100);
      document.getElementById(`qb-${id}-dfw`).classList.toggle("zero", diff === 0); },
    saveRec(id){ const { c, r } = cur(id), st = c.st; const v = st.items.map((_, i) => !!(document.getElementById(`qb-${id}-k${i}`) || {}).checked);
      r.input = v; record(id, st.items.filter((it, i) => !!it.cleared === v[i]).length, st.items.length); redraw(id); },
    saveForm(id){ const { c, r } = cur(id), st = c.st; const v = st.fields.map((_, i) => val(`qb-${id}-f${i}`));
      if(v.some((x) => !String(x).trim())){ window.toast("Fill in every field first."); return; }
      r.input = v; record(id, st.fields.filter((f, i) => okField(f, v[i])).length, st.fields.length); redraw(id); },
    next(id){ const { all, r } = cur(id); const si = all[r.at].si; r.at++; r.answered = false; r.input = null; r.pick = null; r.perm = null;
      if(r.at < all.length && all[r.at].si !== si) r.tab = 0;
      if(r.at >= all.length) finish(id); redraw(id); },
    reset(id){ runs[id] = fresh(true); redraw(id); },
    tips(id){ const { c } = cur(id); if(c && window.overlay) window.overlay(`<div class="mh-day">Practice Lab · Tips</div><div class="mh-title">💡 ${E(c.st.t === "choice" ? "Answering the message" : c.st.t === "order" ? "Putting the steps in order" : appName(c.st, sims()[window.moduleById(id).sim]).replace(/^.*· /, ""))}</div>`, `<p class="ac-tip">${E(TIPS[c.st.t] || TIPS.form)}</p>`); },
    score: (id) => scoreOf(run(id)),
    // Where a run is (the checks play every lab with it): the step index, how many steps, and the step itself.
    where(id){ const m = window.moduleById(id), all = steps(sims()[m.sim]), r = run(id); return { at: r.at, n: all.length, started: !!r.started, answered: r.answered, step: all[r.at] ? all[r.at].st : null }; }
  };
  CSPractice.html = (m) => isWs(m) ? `<div class="px-box" id="px-${m.id}">${html(m)}</div>` : base.html(m);
})();
