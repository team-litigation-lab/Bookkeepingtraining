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
- **LSH Nexus design layer** (`css/lsh-nexus.css`, loaded last): navy / slate surfaces, the gold gradient, Plus Jakarta Sans for the UI, Merriweather for the hero, Knowledge Check and batch titles, the standard radii and status pills. It is visual only; removing it changes no route, key or handler.
- **Lesson content font:** League Spartan, the standard for lesson content: every slide, and the lesson stage, its objectives and written work.
- **Lesson decks:** wide 2:1 slides (2160×1080 source, 1600×800 on the site), a large LSH logo, and QuickBooks practice-view screens with numbered click markers on the QuickBooks lesson slides. On a slide step the stage is the EA / PA deck card: a slim row with the section, a progress pill and the slide counter, and the LSH instructor at the bottom right.
- **Practice Lab page** (🧪 in the top bar): the five labs off the deck, each opened at the workstation (`js/bk-sim.js`, `css/bk-sim.css`).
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
`.github/workflows/checks.yml` runs the site check, the SSO rules, a Worker dry-run build and the browser smoke, fit and contrast tests. To run them locally:

    MASTER_ADMIN_PASSWORD=ci-admin PORTAL_SSO_SECRET=ci-portal node .github/scripts/server.mjs 8787 &
    node .github/scripts/smoke.cjs http://localhost:8787/
