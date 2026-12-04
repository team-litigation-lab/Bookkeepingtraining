"""Merge content/dayN.json into data/course.js (window.COURSE) and validate it."""
import json, pathlib, sys
root = pathlib.Path(__file__).resolve().parent.parent

# ---------- the Practice Lab's hands-on QuickBooks tasks (the workstation: js/bk-sim.js) ----------
cents = lambda x: round(float(x) * 100)
def _journal(q):
    e = []
    ls = q.get("lines", [])
    if len(ls) < 2: e.append("a journal task needs 2 or more lines")
    if any((("debit" in l) == ("credit" in l)) for l in ls): e.append("each journal line has a debit or a credit, not both")
    if any(l["account"] not in q.get("accounts", []) for l in ls): e.append("every journal line's account must be in accounts")
    if len(q.get("accounts", [])) < len(ls) + 3: e.append("accounts needs at least 3 more choices than the entry uses")
    if sum(cents(l.get("debit", 0)) for l in ls) != sum(cents(l.get("credit", 0)) for l in ls): e.append("the journal entry doesn't balance")
    return e
def _feed(q):
    e = []
    rows = q.get("rows", [])
    if not 4 <= len(rows) <= 6: e.append("a bank feed task has 4 to 6 rows")
    for r in rows:
        if r.get("action") not in ("Add", "Match", "Transfer", "Exclude"): e.append(f"row '{r.get('desc')}' action must be Add, Match, Transfer or Exclude")
        elif r["action"] == "Add" and r.get("category") not in q.get("categories", []): e.append(f"row '{r.get('desc')}': its category must be in categories")
        elif r["action"] == "Transfer" and r.get("category") not in q.get("transferTo", []): e.append(f"row '{r.get('desc')}': its transfer account must be in transferTo")
        elif r["action"] == "Match" and r.get("category") not in q.get("matches", []): e.append(f"row '{r.get('desc')}': its match must be in matches")
        if not r.get("why"): e.append(f"row '{r.get('desc')}' needs a why")
    return e
def _reconcile(q):
    e = []
    items = q.get("items", [])
    if not 5 <= len(items) <= 10: e.append("a reconciliation has 5 to 10 items")
    if cents(q["beginning"]) + sum(cents(i["amount"]) for i in items if i["cleared"]) != cents(q["ending"]): e.append("beginning + cleared items doesn't equal the statement's ending balance")
    if all(i["cleared"] for i in items): e.append("leave at least one item uncleared (outstanding)")
    return e
def _form(q):
    e = []
    fs = q.get("fields", [])
    if not 4 <= len(fs) <= 8: e.append("a form task has 4 to 8 fields")
    for f in fs:
        if f.get("kind") not in ("select", "text", "money", "date"): e.append(f"field '{f.get('label')}' kind must be select, text, money or date")
        if f.get("kind") == "select" and f.get("answer") not in f.get("options", []): e.append(f"field '{f.get('label')}': answer must be one of its options")
        if f.get("kind") == "date" and not __import__("re").fullmatch(r"\d\d/\d\d/\d{4}", str(f.get("answer"))): e.append(f"field '{f.get('label')}': a date answer is MM/DD/YYYY")
        if f.get("kind") == "money": float(f["answer"])
    return e
HANDS_ON = {"journal": _journal, "feed": _feed, "reconcile": _reconcile, "form": _form}

days, errors = [], []
for f in sorted((root / "content").glob("day*.json"), key=lambda p: int(p.stem[3:])):
    d = json.loads(f.read_text(encoding="utf-8"))
    n = d["day"]
    count = len(list((root / f"assets/slides/day{n}").glob("*.webp")))
    if len(d["slides"]) != count:
        errors.append(f"day{n}: {len(d['slides'])} slide entries vs {count} images")
    lab, kc, tk = d.get("practiceLab"), d.get("knowledgeCheck", []), d.get("takeaways", [])
    if len(kc) != 20: errors.append(f"day{n}: knowledgeCheck has {len(kc)} questions, expected 20")
    if len(tk) != 2: errors.append(f"day{n}: takeaways has {len(tk)} prompts, expected 2")
    # ✍ the autograder: every written response has 3 to 6 key-concept groups (one per rubric point), each a hint
    # phrase followed by the words that count; the model answer must cover every group (score 100), an empty one none.
    for i, t in enumerate(tk, 1):
        keys = t.get("keys") or []
        if not 3 <= len(keys) <= 6 or any(not isinstance(g, list) or len(g) < 2 or not all(isinstance(w, str) and w.strip() for w in g) for g in keys):
            errors.append(f"day{n} takeaway {i}: keys needs 3 to 6 groups, each a hint and at least one word")
            continue
        low = " " + t.get("modelAnswer", "").lower() + " "
        miss = [g[0] for g in keys if not any(w.lower() in low for w in g)]
        if miss: errors.append(f"day{n} takeaway {i}: the model answer misses key concept(s): {'; '.join(miss)}")
    if not lab or len(lab.get("activities", [])) != 5: errors.append(f"day{n}: practiceLab needs 5 activities")
    for a in (lab or {}).get("activities", []):
        if not any(t.get("type") in HANDS_ON for t in a["tasks"]): errors.append(f"day{n}: activity {a['id']} needs a hands-on QuickBooks task (journal, feed, reconcile or form)")
    items = kc + [t for a in (lab or {}).get("activities", []) for t in a["tasks"]]
    for q in items:
        refs = [q.get("slideRef")] if q.get("slideRef") else []
        if any(not 1 <= r <= len(d["slides"]) for r in refs): errors.append(f"day{n}: slideRef out of range in {q.get('q') or q.get('prompt')}")
        t = q.get("type")
        name = q.get("q") or q.get("prompt")
        if t in HANDS_ON:
            errors += [f"day{n}: {e} in '{name[:60]}'" for e in HANDS_ON[t](q)]
            continue
        if q.get("type") == "order":
            if len(q["items"]) < 3: errors.append(f"day{n}: order task too short: {q['prompt']}")
            continue
        ans = q["answer"] if isinstance(q["answer"], list) else [q["answer"]]
        if any(a >= len(q["options"]) for a in ans):
            errors.append(f"day{n}: answer out of range in {q.get('q') or q.get('prompt')}")
    d.pop("quiz", None); d.pop("lab", None)
    for u in d.get("updates", []):
        if any(not 1 <= s <= len(d["slides"]) for s in u["slides"]):
            errors.append(f"day{n}: update '{u['title']}' points at a missing slide")
        for s in u["slides"]:
            if not (root / f"assets/slides/original/day{n}/{s}.webp").exists():
                errors.append(f"day{n}: update '{u['title']}' slide {s} has no archived original (add a patch in content/slide_revisions/day{n}.json and run tools/revise_slides.py)")
    days.append(d)
if errors:
    sys.exit("\n".join(errors))
out = "window.COURSE = " + json.dumps({"reviewedOn": "December 3, 2026", "days": days}, ensure_ascii=False, separators=(",", ":")) + ";\n"
(root / "data").mkdir(exist_ok=True)
(root / "data/course.js").write_text(out, encoding="utf-8")
print(f"wrote data/course.js: {len(days)} days, {sum(len(d['slides']) for d in days)} slides")
