# LSH Bookkeeping Track

Bookkeeping & QuickBooks Training (5 days) runs on the standard LSH course engine, in the same format as the Business Law, Real Estate Law, Family Law, CM and EA / PA courses:
- the Elite dashboard design (`css/cs-elite.css`, `css/lsh-eapa.css`);
- big and bold type (`css/bk-bold.css`), on the dashboard, Objectives, Practice Lab, Knowledge Check and Scorecard, and on every slide;
- the standard EA / PA Scorecard (`js/lsh-scorecard.js`) and Admin shell;
- standard routing: trainees sign in once on the LSH Training Portal (program `BOOKKEEPING`) and open the course from there.

Inside the course, a trainee goes from the Day cards to the day's **Before you start** objectives page, then through the day's steps one at a time. Each slide of the deck is a step, followed by the Practice Lab, the Knowledge Check and the Handouts. Day 1 opens with 🧰 Know Your Tools. The course also has Presenter view with speaker's notes, the 🏅 Scorecard and the Admin batch scorecard.

| Day | Title | Practice Lab |
|---|---|---|
| 1 | Bookkeeping Foundations & Setting Up QuickBooks Online | The Calloway File |
| 2 | Daily Transactions, Bank Feeds & Sales in QuickBooks Online | The Nakamura File |
| 3 | Accounts Payable, Accounts Receivable & 1099 Contractors | The Delacroix File |
| 4 | Reconciliations, Payroll, Sales Tax & Month-End Close | The Brennan File |
| 5 | Financial Reports, Year-End & Law Firm Trust Accounting | The Whitfield File |

- **QuickBooks lessons:** every day has at least 10 QuickBooks Online lesson slides, marked with the green **QuickBooks Lesson** badge. They use click paths and practice-view mock screens.
- **Practice Lab:** each day has 5 activities on one client file at the fictional Brightline Bookkeeping Partners in Los Angeles, supervised by Marisol Vance, CPA. Each activity takes about 10 minutes and mixes single-choice, select-all and ordering tasks. The lab is scored out of 100.
- **Knowledge Check:** each day has 20 questions, with feedback on every answer, scored out of 100. The pass mark is 80 on every graded piece.
- **Accuracy (December 2026):** the course teaches the following figures:
  - the $2,000 1099-NEC threshold for 2026 payments (One Big Beautiful Bill Act);
  - the 1099-K threshold of $20,000 and 200 transactions;
  - the 2026 Social Security wage base of $184,500;
  - California CDTFA, EDD, Rule 1.15 and CTAPP for law-firm trust accounting.

  Re-check tax figures and QuickBooks menu names before each new cohort.

### Design and layout
- **LSH Academy UI architecture** (`css/lsh-academy.css`, loaded last; the view markup in `index.html` and `js/bk-sim.js`): the locked layout every view follows, one laptop screen with no scrolling (1366×768, 1440×900, 1280×720):
  - **Top bar:** the LSH emblem and the gold track title; pill navigation (Dashboard · Knowledge Check · Open Lessons · Practice Lab · Scorecard / Batch Sheet · Admin · LSH Academy Index), the active pill in gold.
  - **Dashboard (4 tiers):** the hero; *Know Your Tools* (Start →; Setting of Training Expectations lives in the Foundational course only) beside five KPI tiles (Program complete, Lessons finished, Ranking, Batch Sheet, Tests); a 4 × 2 grid: the five Day cards, the Practice Lab, the Knowledge Checks (D1–D5) and the **LSH Atlas** (every slide by topic, searchable, a click to the slide).
  - **Module Overview / Classroom Activity:** the navy module banner (Day · title, the Step or Slide badge, a gold progress bar, the sub-banner) over a 35 / 65 split: the Activity & Task Sequence and Today's Focus (objective, key takeaways and the day's flow).
  - **Lesson deck:** the same banner (Slide X of Y) over the wide slide. Every slide is centered, big and bold, with a visual: icon cards and flow chevrons, comparison diagrams, timelines, and a gold Key Takeaway callout.
  - **Footer bar** on every step: ← Previous · Map · progress dots (and Objectives, Full screen, Presenter view) | Next up · Next →.
  - **Practice Lab:** the breadcrumb (← Back to Day N · Practice Lab · Day N · Activity X of Y), the day's activities (25%) and the activity (75%): navy header with Skill Activity and 💡 Tips, the Your Case banner, What to do, the work beside the open document, and the case files as navy buttons.
  - The Ranking tile shows the trainee's own standing (Gold / Silver / Bronze from their average): trainees can't read each other's records, so a batch rank shows only on the trainer's Batch Sheet.
  - **Batch Sheet (the trainer's 🏅 Scorecards, View 5):** `js/lsh-scorecard.js` with `layout: "academy"` (set in `js/cs-scorecard-setup.js`; every other course keeps the standard page). A navy header with ⬇ Download (the CSV), ↻ Refresh (reads again in the background) and the gold ★ Update all scores (reads every trainee's records again and recomputes every score); the Batch and Trainee pickers; summary pills (Overall, Assessment = the average of the graded Knowledge Checks, Daily compliance = the graded pieces done, Days passed, Result); tabs: *Daily Outputs & Day Scores* (a collapsible row per day, a red callout for each missed piece or score under the pass mark, then the why-this-score table and the trainer's feedback box), *Task Tracker Evaluation*, *Knowledge Checks*, *Rubric Profile* and *Weekly Progress & Ranking* (the colour-coded cohort matrix, a narrative block per trainee and the Excel-style Weekly Ranking). Same records, keys and handlers as before; long tabs page like every long view.
  - **Law-firm bookkeeping on the Batch Sheet:** the rubric is the law-firm one (`js/cs-scorecard-setup.js`: ⚖️ Trust Accounting & Client Funds, 🔁 Reconciliation & Accuracy, 🧾 Recording Transactions in QBO, ✉️ Reporting & Communication to the Firm); a **Law-firm readiness** pill and ranking column (the Trust Accounting & Client Funds average); a "⚖ In a law firm" line under each day; the trainee's own Scorecard shows the same rubric.
- **LSH Nexus design layer** (`css/lsh-nexus.css`, loaded last): navy / slate surfaces, the gold gradient, Plus Jakarta Sans for the UI, Merriweather for the hero, Knowledge Check and batch titles, the standard radii and status pills. It is visual only; removing it changes no route, key or handler.
- **Lesson content font:** League Spartan, the standard for lesson content: every slide, and the lesson stage, its objectives and written work.
- **Lesson decks:** wide 2:1 slides (2160×1080 source, 1600×800 on the site), a large LSH logo, and QuickBooks practice-view screens with numbered click markers on the QuickBooks lesson slides. On a slide step the stage is the EA / PA deck card: a slim row with the section, a progress pill and the slide counter, and the LSH instructor at the bottom right.
- **Practice Lab page** (🧪 in the top bar): the five labs off the deck, each opened at the workstation (`js/bk-sim.js`, `css/bk-sim.css`).
- **QuickBooks Online practice view (VA practice):** every hands-on task (journal entry, bank feed, reconcile, forms) opens in a QBO-style training replica (`qboShell` in `js/bk-sim.js`, styles at the end of `css/lsh-academy.css`). It has:
  - the left navigation (Dashboard, Transactions, Sales, Expenses, Payroll, Reports, Taxes, Accounting), with the task's area lit;
  - the top bar (company, Search, ＋ New, ⚙, help), with ＋ New or ⚙ lit when that is how you reach the screen;
  - the area's tabs (for example Bank transactions · Reconcile · Rules), the page title and the click path;
  - for the bank feed, the account card and For review / Categorized / Excluded.

  The page scrolls inside the app window at 13px or larger instead of shrinking, and Save / Next stays pinned in a dark footer bar. It is labelled **LSH training replica**: there are no Intuit marks and nothing connects to QuickBooks. Scoring, field ids and handlers are unchanged.
- **Written Responses:** graded automatically as the trainee writes (key-concept matching), counted on the Scorecard.
- **One screen, no scrolling:** long pages (Scorecard, Admin) are shown a page at a time with a page bar; lesson steps shrink to fit.
- **Day Complete** appears only when every module of the day is finished.

## Edit content
- **Slides:** `slides/dayN.json` (layouts in `slides/README.md`), drawn in the Elite design by `tools/render_deck.js`.
- **Everything else:** objectives, glossary, Practice Lab, Knowledge Check and takeaways are in `content/dayN.json`.

After any edit, rebuild:

    python3 tools/build_slides.py [N]      # renders assets/slides/dayN and fills content/dayN.json slides + sections (Node with Playwright, Pillow)
    python3 scripts/build_course.py        # validates every day (counts, answer indexes, slide references)
    python3 tools/build_platform.py        # writes decks/bk-dayN, handouts, js/cs-course.js, js/bk-practice.js, js/cs-decks.js

## Hosting
- **Worker:** the Cloudflare Worker is `bookkeepingtraining` (`wrangler.json`), at https://bookkeepingtraining.legalsupporthelp.workers.dev/. Workers Builds deploys every push to `main`.
- **Storage:** the shared `LSH_KV` namespace, under the `bk:` prefix.
- **Portal tickets:** only tickets for the Portal topic `BOOKKEEPING` are accepted.
- **Secrets on the Worker:** `MASTER_ADMIN_PASSWORD`, and `PORTAL_SSO_SECRET` (the same value the Training Portal signs its tickets with).
- **The Portal side:** the Training Portal lists `BOOKKEEPING` in the following files and in the Program Access names:
  - `functions/api/launch.js`
  - `functions/_programs.js`
  - `functions/api/program-progress.js`
  - `functions/_attendance.js`
  - `portal-nav.js`

## Checks
`.github/workflows/checks.yml` runs the site check, the SSO rules, a Worker dry-run build and the browser smoke, fit, load-fail (a failed read never saves over a trainee's record) and contrast tests. To run them locally:

    MASTER_ADMIN_PASSWORD=ci-admin PORTAL_SSO_SECRET=ci-portal node .github/scripts/server.mjs 8787 &
    node .github/scripts/smoke.cjs http://localhost:8787/

## Law-firm bookkeeping in every day

Every day connects to bookkeeping in a law firm through one client, **Whitfield & Osei Law, P.C.** (the Day 5 Practice Lab
firm), with the same accounts throughout: `Operating Checking ...2281`, `IOLTA Client Trust ...4417`, `Client Trust Liability`
(a sub-account per client), `Advanced Client Costs` and `Legal Fee Income`.

| Day | Law-firm section (4 slides before Wrap-Up) | Practice Lab task | Knowledge Check |
|---|---|---|---|
| 1 | Bookkeeping in a Law Firm: law firms as clients, the chart of accounts, advancing a filing fee | Journal: trust balances at take-over (never Opening Balance Equity) | 2 law-firm questions |
| 2 | Bookkeeping in a Law Firm: where the money lands, the trust bank feed, synced practice-software invoices | Bank feed: the IOLTA feed (settlement, retainer, match, duplicate) | 2 law-firm questions |
| 3 | AP & AR in a Law Firm: firm expense or client cost, a client cost entry, retainers and attorney 1099s | Bill form: an expert's invoice to Advanced Client Costs, billable to the client | 2 law-firm questions |
| 4 | The Law Firm Month-End: reconcile both accounts, when trust is off, the month-end checklist | Reconcile: the IOLTA account for November | 2 law-firm questions |
| 5 | Law Firm Trust Accounting and Trust Accounting in QBO (the full three-way reconciliation) | The Whitfield File | (law-firm throughout) |

`tools/shift_refs.py N AT COUNT` moves a day's slide references after slides are inserted (run it before `tools/build_slides.py N`).
The LSH Atlas has a **Law Firm** category.

## 🧑‍💼 Staff edition (self-paced)

LSH staff take this same course from its Staff card on the LSH Training Portal: same site, nothing a trainer runs. The Portal's ticket names the topic `STAFF BOOKKEEPING`; `worker.js` (`editionEnv`) then keeps their records under `bkstaff:`, apart from the trainees', and `js/lsh-staff.js` opens every video, hides rankings, Batch Sheet, Presenter view and trainer feedback, and says staff / admin instead of trainee / trainer. Nothing changes for trainees and trainers. Checked by `.github/scripts/staff-records.mjs` and `staff-walk.cjs`.
