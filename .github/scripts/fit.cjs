// Every step fits on one screen and fills it, as in the CM course (the stage takes the window's width and height): at 1366×768, 1920×1080 and 1280×720, each day's Objectives page
// ends with its Start bar inside the window, and every step of the day (the Training Agenda, each module, Day complete)
// ends with its Previous / Next bar inside the window. The deck and video frames are stubbed.
// Usage: node .github/scripts/fit.cjs http://localhost:8787/   (server.mjs with PORTAL_SSO_SECRET=ci-portal)
const { chromium } = require('playwright');
const crypto = require('node:crypto');

const BASE = process.argv[2] || 'http://localhost:8787/';
const b64u = (b) => Buffer.from(b).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const ticket = (t) => { const p = b64u(JSON.stringify(t)); return `${p}.${b64u(crypto.createHmac('sha256', 'portal-sso:ci-portal').update(p).digest())}`; };
const bottom = (p, sel) => p.evaluate((s) => document.querySelector(s).getBoundingClientRect().bottom, sel);

(async () => {
  const browser = await chromium.launch();
  const fail = [];
  for (const vp of [{ width: 1366, height: 768 }, { width: 1920, height: 1080 }, { width: 1280, height: 720 }]) {
    const p = await browser.newPage({ viewport: vp });
    await p.route(/canva\.com|drive\.google\.com|fonts\.(googleapis|gstatic)\.com/, (r) => r.fulfill({ status: 200, contentType: 'text/html', body: 'stub' }));
    await p.goto(BASE + '?ticket=' + encodeURIComponent(ticket({ first: 'Fit', last: 'Check' + vp.width + 'x' + Date.now().toString(36), b: 'B100926', exp: Date.now() + 300000 })));
    await p.waitForSelector('.day-card');
    for (const n of await p.$$eval('.day-card', (els) => els.map((e) => e.id.replace('day-', '')))) {
      await p.click(`#day-${n} .module-start-btn`);
      await p.waitForSelector('.obj-list');
      if ((await bottom(p, '.stage-bar')) > vp.height) fail.push(`${vp.width}×${vp.height} Day ${n} Objectives: the Start bar is below the window`);
      await p.click('.stage-bar .btn-primary');
      await p.waitForSelector('.stage');
      const total = Number((await p.textContent('.step-count')).match(/of (\d+)/)[1]);
      for (let i = 1; i <= total; i++) {
        if ((await bottom(p, '.player-bar')) > vp.height) fail.push(`${vp.width}×${vp.height} Day ${n} step ${i}: the Previous / Next bar is below the window`);
        const fillW = await p.evaluate(() => document.querySelector('.stage').getBoundingClientRect().width / window.innerWidth);
        const gap = vp.height - (await bottom(p, '.player-bar'));
        if (fillW < 0.7) fail.push(`${vp.width}×${vp.height} Day ${n} step ${i}: the stage is only ${Math.round(fillW * 100)}% of the window's width`);
        if (gap > 70) fail.push(`${vp.width}×${vp.height} Day ${n} step ${i}: ${Math.round(gap)}px left empty under the player (it should fill the window)`);
        // one screen, no scrolling: nothing on the step scrolls (the page, the stage or anything in it)
        const sc = await p.evaluate(() => { const out = []; if (document.documentElement.scrollHeight > innerHeight + 1) out.push('the page');
          document.querySelectorAll('.stage *').forEach((e) => { const o = getComputedStyle(e).overflowY; if ((o === 'auto' || o === 'scroll') && e.tagName !== 'TEXTAREA' && e.scrollHeight > e.clientHeight + 2) out.push(e.className || e.tagName); }); return out; });
        if (sc.length) fail.push(`${vp.width}×${vp.height} Day ${n} step ${i}: it scrolls (${sc.join(', ')})`);
        if (i < total) await p.click('.next-btn');
      }
      await p.click('.nav button:has-text("Dashboard")');
      await p.waitForSelector('.day-card');
    }
    // 🧪 the Practice Lab page and each lab at the workstation: one screen, nothing cut off or scrolling
    const clipped = () => p.evaluate(() => { const out = []; if (document.documentElement.scrollHeight > innerHeight + 1) out.push('the page scrolls');
      document.querySelectorAll('.ws .fit, .ws-hello, .lab-card .module-body').forEach((e) => { const o = getComputedStyle(e).overflowY;
        // the QuickBooks page scrolls inside its app window (QBO-style) instead of shrinking past 13px: never cut off, never tiny
        if (e.dataset.min) { if (o !== 'auto' && o !== 'scroll' && e.scrollHeight > e.clientHeight + 2) out.push(e.className + ' is cut off'); if (parseFloat(getComputedStyle(e).fontSize) < Number(e.dataset.min)) out.push(e.className + ' shrank below ' + e.dataset.min + 'px'); return; }
        if (e.scrollHeight > e.clientHeight + 2) out.push((e.className || e.tagName) + ' is cut off'); }); return out; });
    await p.click('.nav button:has-text("Practice Lab")');
    await p.waitForSelector('.lab-card');
    for (const c of await clipped()) fail.push(`${vp.width}×${vp.height} Practice Lab page: ${c}`);
    await p.evaluate(() => { state.isAdmin = true; });   // a trainer opens every lab (the scores aren't saved)
    for (const n of await p.$$eval('.lab-card', (els) => els.map((e) => e.id.replace('lab-', '')))) {
      await p.evaluate((n) => goto('lab', Number(n)), n);
      await p.waitForSelector('.ws');
      const id = await p.evaluate(() => document.querySelector('.px-box').id.slice(3));
      await p.evaluate((id) => BKSim.reset(id), id);
      for (let k = 0; k < 60; k++) {
        const w = await p.evaluate((id) => BKSim.where(id), id);
        if (!w.step) break;
        for (const c of await clipped()) fail.push(`${vp.width}×${vp.height} Day ${n} lab task ${k + 1} (${w.step.t}): ${c}`);
        await p.evaluate((id) => { const b = document.querySelector('.ws-body .px-opt'); if (b) b.click(); }, id);
        const w2 = await p.evaluate((id) => BKSim.where(id), id);
        if (!w2.answered) await p.evaluate(({ id, st }) => { // answer it, to see the graded screen
          if (st.t === 'order') st.items.forEach((_, i) => BKSim.pick(id, i));
          else if (st.t === 'journal') { st.lines.forEach((l, i) => { document.getElementById(`qb-${id}-a${i}`).value = l.account; document.getElementById(`qb-${id}-${l.debit != null ? 'd' : 'c'}${i}`).value = l.debit != null ? l.debit : l.credit; }); BKSim.saveJournal(id); }
          else if (st.t === 'feed') { st.rows.forEach((r, i) => { document.getElementById(`qb-${id}-x${i}`).value = r.action; BKSim.feedAct(id, i); }); st.rows.forEach((r, i) => { const y = document.getElementById(`qb-${id}-y${i}`); if (y) y.value = r.category; }); BKSim.saveFeed(id); }
          else if (st.t === 'reconcile') { st.items.forEach((it, i) => { document.getElementById(`qb-${id}-k${i}`).checked = !!it.cleared; }); BKSim.saveRec(id); }
          else if (st.t === 'form') { st.fields.forEach((f, i) => { document.getElementById(`qb-${id}-f${i}`).value = f.kind === 'money' ? f.answer.toFixed(2) : f.answer; }); BKSim.saveForm(id); }
        }, { id, st: w.step });
        for (const c of await clipped()) fail.push(`${vp.width}×${vp.height} Day ${n} lab task ${k + 1} (${w.step.t}, graded): ${c}`);
        await p.evaluate((id) => BKSim.next(id), id);
      }
    }
    await p.close();
  }
  await browser.close();
  if (fail.length) { console.error(fail.join('\n')); process.exit(1); }
  console.log('OK: every step, the Practice Lab page and every lab task fit on one screen, with nothing scrolling.');
})().catch((e) => { console.error(e); process.exit(1); });
