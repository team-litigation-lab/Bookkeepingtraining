# Bookkeeping & QuickBooks Training: the authoring brief

A 5-day course for LSH trainees (virtual assistants) who will work as **bookkeeping assistants** for US small businesses,
using **QuickBooks Online (QBO)**. Same engine and format as the other LSH 5-day tracks (see
`/home/user/BusinessLawTraining/content/day1.json` for a finished day: read it for the shape, tone and depth of
`learningOutcomes`, `glossary`, `practiceLab`, `knowledgeCheck` and `takeaways`).

## The fictional firm (every Practice Lab)
- **Brightline Bookkeeping Partners**, Los Angeles, CA. Supervising accountant: **Marisol Vance, CPA (she/her)**.
- The trainee's role: "Bookkeeping assistant (VA) at Brightline Bookkeeping Partners".
- The trainee records, categorizes, reconciles, prepares and flags. **Marisol Vance makes every tax, accounting-policy and
  judgment call**; the trainee never gives tax advice to a client, never signs or files for the client, never moves money
  without written approval, and never changes a closed period without approval.
- All people, businesses, amounts and account numbers are fictional (use 555 phone numbers, example.com emails, last-4 only
  for account numbers). Today is **Thursday, December 3, 2026**; the tax year in play is 2026.

## Practice Lab and Knowledge Check rules (what the engine checks)
- `practiceLab`: `title` "Practice Lab: The <Name> File", `role`, `caseFile` {`client`, `matter`, `summary` (a rich paragraph)},
  and exactly **5** `activities`, each {`id` "d<N>a<k>", `title`, `minutes`: 10, `slideRefs` [slide numbers], `brief`,
  `exhibits` [{`label` "Exhibit k - ...", `content` (multi-line text: ledgers, bank lines, emails, invoices, aging reports)}],
  `tasks`: 3 or 4 each}.
- A task is `{"type":"mc","prompt","options"(4),"answer"(index),"explanation","slideRef"}`, or
  `{"type":"multi","prompt" (ends "Select ALL that apply."),"options"(5-6),"answer"[indexes],"explanation","slideRef"}`, or
  `{"type":"order","prompt","items"(4-6, in the CORRECT order),"explanation","slideRef"}`. Mix all three types in the lab;
  numbers in tasks must be computable from the exhibits and must be right (check your arithmetic twice).
- `knowledgeCheck`: exactly **20** `{"q","options"(4),"answer"(index),"explanation","slideRef"}`. Vary the position of the
  right answer (spread over 0-3, not mostly 1). Plausible wrong options. At least 6 questions are about QuickBooks Online.
- `takeaways`: exactly **2** written-response prompts {`prompt`, `modelAnswer`, `rubric` (4 items), `slideRef`} tied to the lab file.
- `slideRef` is the 1-based number of the slide in your `slides/dayN.json` that teaches the point. Every one must exist.
- `glossary`: 15 to 20 {`term`, `definition`}. `learningOutcomes`: 6 to 8, each starting with a verb. `updates`: `[]`.
- `objective`: one paragraph. `subtitle`: one sentence listing the day's topics. `title`: the day's title.

## Accuracy notes (as of December 2026; teach these, do not contradict them)
- **QBO navigation** changes often. Teach the stable entry points and say "menu names can vary by version; the search bar
  finds any screen": `+ New` (create any transaction: invoice, receive payment, bill, pay bills, expense, check, deposit,
  journal entry, transfer, credit memo, vendor credit, sales receipt), `⚙ Settings` (gear) → Account and settings /
  Chart of accounts / Products and services / Recurring transactions / Audit log / Reconcile / Custom form styles,
  left navigation: Transactions → Bank transactions (bank feed: For review / Categorized / Excluded) → Rules; Transactions →
  Receipts; Sales / Get paid & pay → Invoices, Customers; Expenses → Vendors, Bills; Reports; Taxes → Sales tax;
  Payroll → Employees, Contractors. "Undeposited Funds" is now called **Payments to deposit** in QBO.
  Close the books: ⚙ → Account and settings → Advanced → Accounting → Close the books (closing date + password).
- **1099-NEC / 1099-MISC**: under the One Big Beautiful Bill Act (July 2025), the reporting threshold is **$2,000** for
  payments made after December 31, 2025 (so for 2026 payments, filed in January 2027), indexed for inflation after 2026.
  1099-NEC is due to the contractor and the IRS by **January 31**. Collect a **Form W-9** before the first payment. Payments
  by credit card or PayPal-type processors are reported by the processor on 1099-K, not by the payer on 1099-NEC.
  Corporations generally do not get a 1099-NEC (exception: attorneys' fees, which are reported regardless of entity type).
  Backup withholding is 24% when a payee will not give a TIN.
- **1099-K**: threshold restored to over **$20,000 and over 200 transactions** (OBBBA).
- **Payroll**: Social Security 6.2% each for employee and employer up to the 2026 wage base of **$184,500**; Medicare 1.45%
  each with no cap, plus 0.9% Additional Medicare Tax withheld from the employee on wages over $200,000. FUTA 6.0% on the
  first $7,000 per employee, usually 0.6% after the state credit. Form 941 quarterly (due the last day of the month after the
  quarter: Apr 30, Jul 31, Oct 31, Jan 31); Form 940 annually by Jan 31; W-2s to employees and the SSA by Jan 31. New hires
  fill Form W-4 and Form I-9. In California the employer also reports to the EDD (DE 9 / DE 9C quarterly). Gross pay minus
  withholdings = net pay; employer taxes are an extra expense. Payroll and tax law change: the CPA confirms.
- **Sales tax**: rates depend on the delivery address; QBO's automated sales tax calculates from the customer's address.
  California's statewide base rate is 7.25% and local district taxes add to it; use "check the current rate in the CDTFA
  lookup" rather than asserting a city's rate, and label any example rate as an example. Sales tax collected is a
  **liability**, not income. Services are generally not taxable in California; tangible goods are.
- **Records**: keep records supporting a return generally 3 years from filing (longer in some cases: 6 years for a
  substantial understatement, 7 years for bad-debt deductions); employment tax records at least 4 years.
- **Double-entry**: Assets = Liabilities + Equity. Debits increase assets, expenses and draws; credits increase liabilities,
  equity and income. Cash vs. accrual. The accounting cycle. Owner's draw (sole prop / LLC) vs. distribution vs. payroll.
- **Law-firm trust accounting (Day 5)**: client money held in an **IOLTA** / client trust account is not the firm's money;
  never commingle; never pay one client's costs from another client's funds; no client ledger may go negative; move earned
  fees to operating only once earned and billed under the fee agreement (and with the attorney's approval); keep a ledger
  per client; reconcile monthly with a **three-way reconciliation** (bank statement = trust account journal = sum of client
  ledgers). In California: Rule of Professional Conduct 1.15, and the State Bar's Client Trust Account Protection Program
  (CTAPP: annual registration and self-assessment by licensees who handle client funds). In QBO, trust money is tracked
  with a separate bank account, a "Client Trust Liability" (other current liability) account and client sub-ledgers.
- Never name or imitate a real company's branding. QuickBooks is named only as the software being taught.

## Slides
Write `slides/dayN.json` to the spec in `slides/README.md` (layouts and limits). **34 to 40 slides.** Structure:
1 cover → objective slide (bullets) → agenda → then 6 to 8 sections, each opened by a `section` slide (with `kicker`
"Section k", `summary` and 3-4 `keyPoints`) followed by 3 to 6 teaching slides → a "Wrap-Up" section (recap bullets,
key terms, what's next). **At least 10 slides per day are QuickBooks Online lessons** (`qb: true`, usually `steps` with a
`path`, or `form` mock screens with realistic sample values), and the day's concepts are shown with worked examples
(`journal`, `table`). Use a variety of layouts; never more than 2 `bullets` slides in a row. Give every slide `notes`.
Big and bold means short lines: slides are read from across a room.

Check your work: `python3 tools/build_slides.py N` must render with no overflow messages; then look at a few of the
rendered images (`assets/slides/dayN/K.webp`, e.g. convert a contact sheet with Pillow) and fix anything cramped.
Then `python3 scripts/build_course.py` must print no error for your day.
