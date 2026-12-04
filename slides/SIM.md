# The Practice Lab workstation: writing hands-on tasks

Each Practice Lab activity plays at the trainee's **Brightline workstation** (`js/bk-sim.js`). On the left is the
**Client File**: Marisol's email with the activity's `brief` and every exhibit as a document tab. On the right is the app the
task happens in:
- `mc` and `multi` tasks are a **chat**: the sender (`from`, default "Marisol Vance, CPA") posts the `prompt`; the trainee
  picks a reply; the sender answers with the `explanation`.
- `order` tasks are a **Tasks** checklist the trainee puts in order.
- The four hands-on types below open in **QuickBooks Online · practice view** and are graded field by field.

Every activity has **at least one** hands-on task (`python3 scripts/build_course.py` checks it, with the arithmetic).
Put it where the work happens in the activity's story (usually after the first decision). Every number must come from the
activity's exhibits or the prompt, so the trainee can work it out. Optional on any task: `"from": "Renee Calloway (client)"`
for a client's message in the chat.

## `journal`: make a journal entry (+ New → Journal entry)
```json
{"type": "journal", "prompt": "Record Renee's van as an opening balance ...", "date": "12/01/2026",
 "accounts": ["Vehicles", "Van Loan Payable", "Opening Balance Equity", "Checking (4417)", "Owner's Draw", "Owner's Investment", "Vehicle Expense"],
 "lines": [{"account": "Vehicles", "debit": 34000}, {"account": "Van Loan Payable", "credit": 11600}, {"account": "Opening Balance Equity", "credit": 22400}],
 "memo": "Opening balance: 2024 Ford Transit and its loan", "explanation": "...", "slideRef": 35}
```
`accounts` is the trainee's dropdown: the right accounts plus at least 3 plausible wrong ones. Amounts are numbers. Debits
must equal credits. Graded per line: the right account, on the right side, with the right amount.

## `feed`: review the bank feed (Transactions → Bank transactions → For review)
```json
{"type": "feed", "prompt": "Review these five lines from Sunrise's checking feed.", "bank": "Checking ...4417",
 "categories": ["Supplies", "Utilities", "Merchant Fees", "Sales", "Owner's Draw", "Rent"],
 "transferTo": ["Visa ...2290", "Savings ...8801"],
 "matches": ["Payment · Invoice 1041 · Mariposa Events · $600.00"],
 "rows": [{"date": "11/18/2026", "desc": "FOOTHILL GAS CO AUTOPAY", "amount": -212.40, "action": "Add", "category": "Utilities", "why": "A new utility bill with no record in QuickBooks yet."},
          {"date": "11/20/2026", "desc": "MOBILE DEP 1041", "amount": 600.00, "action": "Match", "category": "Payment · Invoice 1041 · Mariposa Events · $600.00", "why": "..."},
          {"date": "11/22/2026", "desc": "VISA PAYMENT THANK YOU", "amount": -1500.00, "action": "Transfer", "category": "Visa ...2290", "why": "..."},
          {"date": "11/23/2026", "desc": "FOOTHILL GAS CO AUTOPAY", "amount": -212.40, "action": "Exclude", "why": "A duplicate of the 11/18 line imported twice."}],
 "explanation": "...", "slideRef": 12}
```
4 to 6 rows. `amount` is negative for money out. `action` is Add (with a `category` from `categories`), Match (with
`category` from `matches`), Transfer (with `category` from `transferTo`) or Exclude. Each row has a short `why`, shown after
grading. Graded per row: the action, and the category, transfer account or match.

## `reconcile`: reconcile an account (⚙ Settings → Reconcile)
```json
{"type": "reconcile", "prompt": "Reconcile checking to the November statement.", "account": "Checking ...4417",
 "statementEnding": "11/30/2026", "beginning": 38210.15, "ending": 42816.40,
 "items": [{"date": "11/03/2026", "ref": "Dep", "payee": "Card deposit", "amount": 5120.30, "cleared": true},
           {"date": "11/28/2026", "ref": "1187", "payee": "Glendale Signs", "amount": -640.00, "cleared": false}],
 "explanation": "...", "slideRef": 9}
```
5 to 10 items. `amount` is positive for deposits and negative for payments. `cleared` is whether the item is on the
statement (an exhibit must show the statement). beginning + the cleared items must equal ending exactly. Leave at least
one item outstanding. The trainee ticks items while the Difference counts down to $0.00. Graded per item.

## `form`: fill in a QuickBooks screen (+ New → Bill / Invoice / Receive payment / Expense / Check ...)
```json
{"type": "form", "prompt": "Enter Verdant Nursery's bill.", "screen": "Bill", "path": "+ New → Bill",
 "fields": [{"label": "Vendor", "kind": "select", "options": ["Verdant Nursery", "Pacific Stone Supply", "Harbor Irrigation"], "answer": "Verdant Nursery"},
            {"label": "Terms", "kind": "select", "options": ["Due on receipt", "Net 15", "Net 30", "2/10 net 30"], "answer": "2/10 net 30"},
            {"label": "Bill date", "kind": "date", "answer": "11/27/2026"},
            {"label": "Bill no.", "kind": "text", "answer": "VN-3390"},
            {"label": "Category", "kind": "select", "options": ["Cost of Goods Sold: Plants", "Supplies", "Repairs"], "answer": "Cost of Goods Sold: Plants"},
            {"label": "Amount", "kind": "money", "answer": 6380.00}],
 "explanation": "...", "slideRef": 9}
```
4 to 8 fields. `kind`: `select` (the answer is one of `options`; give 3 to 5 options), `text` (short and exact: a number
or a reference, compared ignoring case and spaces), `money` (a number, to the cent) or `date` (MM/DD/YYYY). Graded per field.
