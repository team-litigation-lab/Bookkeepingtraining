#!/usr/bin/env python3
"""Build the course for the LSH platform engine from content/dayN.json.

content/dayN.json is the one place each day is written (slides, sections, objectives, legal updates,
Practice Lab, Knowledge Check). This script writes what the site loads:

  decks/bk-dayN/NN.webp, text.json, notes.json, deck.json   the lesson deck (1280x720, from assets/slides/dayN,
                                                            which already carry the legal-review corrections)
  handouts/bk-dayN.pdf                                      the full deck as a PDF handout
  js/cs-course.js                                           days, objectives, topics and modules (LN_COURSE)
  js/bk-practice.js                                         each day's Practice Lab and Knowledge Check (CS_PRACTICE)

then runs decks/build_decks.py (js/cs-decks.js).

Usage: python3 tools/build_platform.py [--no-images]
"""
import json, pathlib, re, subprocess, sys
from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parent.parent
NO_IMAGES = "--no-images" in sys.argv

COURSE = {
    "title": "Bookkeeping Training",
    "track": "Bookkeeping Track",
    "headline": "Bookkeeping & QuickBooks Professional Training Workshop",
    "role": "Bookkeeping Assistant",
    "strapline": "Five days for bookkeeping assistants: the lesson deck with hands-on QuickBooks Online lessons, a Practice Lab on a live client file, and a Knowledge Check that opens the next day.",
}
# The Day card's short theme and icon, per day (filled from each day's deck).
THEME = {
    1: ("Double-Entry, Chart of Accounts & QBO Set-Up", "📒"),
    2: ("Bank Feeds, Bank Rules, Invoices & Deposits", "🏦"),
    3: ("Bills, Collections & 1099 Contractors", "🧾"),
    4: ("Reconciliations, Payroll, Sales Tax & Close", "⚖️"),
    5: ("Financial Reports, Year-End & IOLTA Trust", "📊"),
}
FIRM = "Brightline Bookkeeping Partners"
ATTY = "Marisol Vance, CPA"


def deck_title(n):
    return f"Bookkeeping & QuickBooks Training · Day {n}"


def load_days():
    days = []
    for f in sorted((ROOT / "content").glob("day*.json"), key=lambda p: int(p.stem[3:])):
        days.append(json.loads(f.read_text(encoding="utf-8")))
    return days


def notes_for(d, s, sec):
    """The presenter's speaker note for a slide: what to say, from the slide's own text."""
    if s.get("notes"):
        return s["notes"].strip()
    text = s["text"].strip()
    if s["n"] == 1:
        return f"Welcome to Day {d['day']} of the Bookkeeping & QuickBooks training: {d['title']}. {d['subtitle']}"
    lead = f"{sec}: " if sec and sec.lower() not in s["title"].lower() else ""
    return f"{lead}{text}"


def write_deck(d):
    n = d["day"]
    deck = f"bk-day{n}"
    out = ROOT / "decks" / deck
    out.mkdir(parents=True, exist_ok=True)
    slides = d["slides"]
    if not NO_IMAGES:
        for old in out.glob("*.webp"):
            old.unlink()
        for s in slides:
            im = Image.open(ROOT / f"assets/slides/day{n}/{s['n']}.webp").convert("RGB").resize((1280, 720), Image.LANCZOS)
            im.save(out / f"{s['n']:02d}.webp", "WEBP", quality=86, method=6)
    sec_of = lambda k: next((x["title"] for x in d["sections"] if x["start"] <= k <= x["end"]), "")
    texts = [f"{s['title']}\n{s['text']}" for s in slides]
    notes = [notes_for(d, s, sec_of(s["n"])) for s in slides]
    spec = {
        "title": deck_title(n),
        "sections": [[x["start"], x["end"], x["title"]] for x in d["sections"]],
        "sources": [{"src": deck, "n": s["n"]} for s in slides],
        "titles": [s["title"] for s in slides],
        "handouts": {deck: f"/handouts/{deck}.pdf"},
        "updates": slide_updates(d),
    }
    for k, u in spec["updates"].items():   # the presenter sees the change in the speaker's notes too
        notes[int(k) - 1] += f" [Updated {REVIEWED}: {u['title']}. {u['text']}]"
    (out / "text.json").write_text(json.dumps(texts, ensure_ascii=False, indent=1), encoding="utf-8")
    (out / "notes.json").write_text(json.dumps(notes, ensure_ascii=False, indent=1), encoding="utf-8")
    (out / "deck.json").write_text(json.dumps(spec, ensure_ascii=False, indent=1), encoding="utf-8")
    if not NO_IMAGES:
        pages = [Image.open(ROOT / f"assets/slides/day{n}/{s['n']}.webp").convert("RGB").resize((1280, 720), Image.LANCZOS) for s in slides]
        (ROOT / "handouts").mkdir(exist_ok=True)
        pages[0].save(ROOT / f"handouts/{deck}.pdf", "PDF", save_all=True, append_images=pages[1:], resolution=96, quality=72)
    return deck


# ---------- practice: the Practice Lab and the Knowledge Check, as CS_PRACTICE sims ----------
LETTERS = "ABCDEFGH"


def choice_step(q, options, answer, explanation, who=None, line=None):
    step = {"t": "choice", "q": q, "options": []}
    for i, o in enumerate(options):
        if i == answer:
            step["options"].append({"a": o, "ok": True, "fb": "Right. " + explanation})
        else:
            step["options"].append({"a": o, "fb": "Not quite. " + explanation})
    return step


def multi_step(t):
    """A select-all task, as one choice between sets of the options: the right set and three near misses."""
    opts, right = t["options"], sorted(t["answer"])
    allidx = list(range(len(opts)))
    wrong_out = [i for i in allidx if i not in right]
    cands = []
    for drop in right:                      # the right set missing one
        s = [i for i in right if i != drop]
        if s: cands.append(s)
    for add in wrong_out:                   # the right set plus a wrong one
        cands.append(sorted(right + [add]))
    if wrong_out and len(right) > 1:        # swap one
        cands.append(sorted([i for i in right if i != right[0]] + [wrong_out[0]]))
    if len(allidx) != len(right):
        cands.append(allidx)
    seen, picks = set(), []
    for c in cands:
        k = tuple(c)
        if k != tuple(right) and k not in seen:
            seen.add(k); picks.append(c)
    picks = picks[:3]
    sets = picks + [right]
    # a fixed, varied position for the right set
    pos = (sum(right) + len(opts)) % len(sets)
    sets.remove(right); sets.insert(pos, right)
    label = lambda s: " + ".join(opts[i] for i in s)
    return choice_step(t["prompt"] + " (Choose the option that lists all of them.)", [label(s) for s in sets], pos, t["explanation"])


def task_step(t):
    if t["type"] == "order":
        return {"t": "order", "q": t["prompt"], "items": t["items"]}
    if t["type"] == "multi":
        return multi_step(t)
    return choice_step(t["prompt"], t["options"], t["answer"], t["explanation"])


def exhibit_lines(ex):
    out = []
    for e in ex:
        out.append(f"📎 {e['label']}")
        out += [ln for ln in e["content"].splitlines() if ln.strip()]
    return out


def ws_step(t):
    """A Practice Lab task, as the workstation (js/bk-sim.js) plays it."""
    if t["type"] in ("journal", "feed", "reconcile", "form"):
        st = {k: v for k, v in t.items() if k not in ("type", "prompt", "explanation", "slideRef")}
        st.update({"t": t["type"], "q": t["prompt"], "fb": t["explanation"]})
        return st
    st = task_step(t)
    if t.get("from"): st["from"] = t["from"]
    return st


def practice_for(d):
    n, lab = d["day"], d["practiceLab"]
    cf = lab["caseFile"]
    company = re.sub(r"\s*\(.*?\)", "", cf["client"].split(",")[0]).strip()
    sim = {
        "title": lab["title"],
        "intro": f"{cf['summary']} Your role: {lab['role']}. {ATTY} supervises the file and makes every tax and accounting call.",
        "workstation": True, "client": cf["client"], "company": lab.get("company", company), "matter": cf["matter"],
        "scenarios": [],
    }
    for a in lab["activities"]:
        sim["scenarios"].append({
            "title": a["title"],
            "brief": [a["brief"]],
            "mail": {"from": ATTY, "subject": a["title"], "body": a["brief"]},
            "docs": [{"label": e["label"], "content": e["content"]} for e in a.get("exhibits", [])],
            "steps": [ws_step(t) for t in a["tasks"]],
        })
    check = {
        "title": f"Day {n} Knowledge Check",
        "intro": f"Twenty questions on Day {n}: {d['title']}. Each answer gets feedback before the next question. Pass mark: 80.",
        "scenarios": [{
            "title": f"Day {n} · {d['title']}",
            "brief": [f"Answer each question as you would on a live client file at {FIRM}."],
            "steps": [choice_step(q["q"], q["options"], q["answer"], q["explanation"]) for q in d["knowledgeCheck"]],
        }],
    }
    return {f"bk{n}-sim": sim, f"bk{n}-check": check}


REVIEWED = "December 3, 2026"
KIND = {"Outdated": "Rule updated", "Slide error": "Error corrected", "Clarification": "Context added"}


def slide_updates(d):
    """Each revised slide's legal update, shown on the slide itself in the deck (Updated badge)."""
    out = {}
    for u in d.get("updates", []):
        for n in u["slides"]:
            out.setdefault(str(n), {"kind": KIND.get(u["kind"], u["kind"]), "title": u["title"], "text": u["text"], "reviewed": REVIEWED,
                                    "sources": [{"t": x["label"], "u": x["url"]} for x in u.get("sources", []) if str(x.get("url", "")).startswith("https://")]})
    return out


def updates_guide(d):
    secs = [{"h": "Reviewed against current law",
             "p": "These slides were checked against the law as of December 2026 and corrected in the original deck design (only the wording changed). The deck you study already shows the corrected slides. Re-check the sources before each new cohort."}]
    kind = {"Outdated": "Rule updated", "Slide error": "Error corrected", "Clarification": "Context added"}
    for u in d.get("updates", []):
        sl = ", ".join(str(x) for x in u["slides"])
        g = {"h": f"{kind.get(u['kind'], u['kind'])} · {u['title']}", "p": f"Slide{'s' if len(u['slides']) > 1 else ''} {sl}. {u['text']}"}
        links = [{"t": x["label"], "u": x["url"]} for x in u.get("sources", []) if str(x.get("url", "")).startswith("https://")]
        if links: g["links"] = links
        secs.append(g)
    return secs


def objective(o):
    """ "You will be able to explain X." -> "Explain X" (the page already says "you'll be able to")."""
    o = re.sub(r"^(you will be able to|be able to)\s+", "", o.strip(), flags=re.I).rstrip(".")
    return o[:1].upper() + o[1:]


# 🧰 Know Your Tools: the dashboard bar (as in CM) opens this module, the first step of Day 1.
TOOLS = [
    {"icon": "📗", "name": "QuickBooks Online (the client's company file)",
     "what": "The accounting system of record: the chart of accounts, customers and vendors, the bank feeds, invoices, bills, payroll, sales tax and reports.",
     "how": "Every day. Sign in only with your own invited user and MFA; never share a login. Each Practice Lab hands you a client's QuickBooks company.",
     "link": "https://quickbooks.intuit.com/learn-support/"},
    {"icon": "🗂", "name": "The Client File (Brightline's shared drive)",
     "what": "The engagement letter, the source documents (bank and card statements, receipts, bills, W-9s, payroll reports), the month-end checklist and the notes for the CPA.",
     "how": "Every day. Attach the source document to every transaction and save the monthly close package here."},
    {"icon": "🏦", "name": "Bank and credit card statements",
     "what": "The monthly statements the books are reconciled to: the ending balance, cleared checks, deposits, fees and interest.",
     "how": "Days 2 and 4. Reconcile every bank, card and loan account to its statement each month."},
    {"icon": "🧾", "name": "IRS forms and instructions (W-9, 1099-NEC, W-4, 941, 940)",
     "what": "The current forms and instructions for contractors and payroll: who gets a 1099, the thresholds and the deadlines.",
     "how": "Days 3 and 4. Check the current year's instructions before 1099 and payroll season; the CPA makes the tax calls.",
     "link": "https://www.irs.gov/forms-instructions"},
    {"icon": "🏛", "name": "California CDTFA: sales and use tax rates",
     "what": "The official lookup for the sales tax rate at an address, and the sales and use tax filing rules.",
     "how": "Day 4. Look up the rate for the delivery address; never guess a city's rate.",
     "link": "https://www.cdtfa.ca.gov/taxes-and-fees/sales-use-tax-rates.htm"},
    {"icon": "👥", "name": "California EDD: payroll taxes",
     "what": "Employer payroll tax registration, the DE 9 and DE 9C quarterly returns, and new-hire reporting.",
     "how": "Day 4. Know the deadlines; the payroll provider or the CPA files.",
     "link": "https://edd.ca.gov/en/payroll_taxes/"},
    {"icon": "⚖", "name": "The State Bar of California: client trust accounting",
     "what": "Rule 1.15, the Client Trust Account Protection Program (CTAPP) and the trust accounting handbook for law firms.",
     "how": "Day 5. The rules for IOLTA accounts, client ledgers and the monthly three-way reconciliation.",
     "link": "https://www.calbar.ca.gov/Attorneys/Conduct-Discipline/Client-Trust-Accounting-IOLTA"},
]


def course_day(d, deck):
    n = d["day"]
    theme, icon = THEME.get(n, (d["title"], "📘"))
    mods = [{"id": "d1-tools", "kind": "tools", "title": "Know Your Tools", "label": "Know Your Tools",
             "note": "Every tool the bookkeeping assistant uses. Open each one now, and keep them to hand every day.",
             "items": TOOLS}] if n == 1 else []
    mods += [
        {"id": f"d{n}-deck", "kind": "slides", "deck": deck, "title": deck_title(n), "slides": len(d["slides"])},
    ]
    mods += [
        {"id": f"d{n}-sim", "kind": "practice", "sim": f"bk{n}-sim", "title": d["practiceLab"]["title"], "label": "Practice Lab", "offDeck": True,
         "note": f"Five assignments on one client file at {FIRM}, worked at your Brightline workstation in QuickBooks Online, about 10 minutes each, scored out of 100."},
        {"id": f"d{n}-check", "kind": "practice", "sim": f"bk{n}-check", "title": "Knowledge Check", "label": "Knowledge Check",
         "note": "Twenty questions on today's lesson, scored out of 100, with feedback on every answer."},
        # ✍ the day's two written responses, on the client file, graded automatically by the answer grader (index.html
        # gradeAnswer): one key-concept group per rubric point (content/dayN.json takeaways[].keys; scripts/build_course.py
        # checks that the model answer scores 100). The trainer sees the model answer and the rubric.
        {"id": f"d{n}-written", "kind": "questions", "title": "Written Responses", "label": "Written Responses",
         "naming": f"Day {n} - Written Responses - Last name, First name", "autoGrade": True,
         "note": "Two written responses on today's client file. Write them as you would on the job; they're graded automatically as you write, out of 100.",
         "questions": [{"q": t["prompt"], "core": True, "keys": t["keys"], "model": t["modelAnswer"], "rubric": t["rubric"]} for t in d["takeaways"]]},
        {"id": f"d{n}-handouts", "kind": "files", "title": "Handouts", "label": "Handouts",
         "note": "The full deck, to keep and read after the session.",
         "items": [{"title": deck_title(n), "link": f"/handouts/{deck}.pdf"}]},
    ]
    return {
        "day": n, "title": d["title"], "theme": theme, "icon": icon,
        "objectives": [objective(o) for o in d["learningOutcomes"]],
        "topics": [{"h": x["title"]} for x in d["sections"] if x["title"].strip().lower() not in ("overview", "wrap-up", "wrap up")],
        "modules": mods,
    }


HEAD = """/* ============================================================
   \U0001f4da The Bookkeeping course, in the CM course's format:
   the dashboard's Day cards → a day's Objectives page (what the trainee
   will be able to do, and the day's outline) → the day's steps, one at a
   time: the Training Agenda, then each module, then Day complete.

   GENERATED by tools/build_platform.py from content/dayN.json. Edit the
   content there and rebuild; don't edit this file by hand.

   day        — the day's number. Progress is saved against it (the trainee
                record's dayProgress[<day>], which the Portal reads), so never
                renumber a day.
   modules    — kind "slides" (the lesson deck, js/cs-decks.js), "guide"
                (the day's Legal Updates), "practice" (the Practice Lab and the
                Knowledge Check, js/bk-practice.js) and "files" (handouts).
   ============================================================ */
"""


def main():
    days = load_days()
    if not days:
        sys.exit("no content/day*.json")
    course = dict(COURSE, days=[])
    practice = {}
    for d in days:
        deck = write_deck(d)
        course["days"].append(course_day(d, deck))
        practice.update(practice_for(d))
        print(f"day {d['day']}: {len(d['slides'])} slides, {len(d['practiceLab']['activities'])} activities, {len(d['knowledgeCheck'])} questions, {len(d.get('updates', []))} updates")
    tail = (ROOT / "tools/cs-course-tail.js").read_text(encoding="utf-8")
    (ROOT / "js/cs-course.js").write_text(HEAD + "window.LN_COURSE = " + json.dumps(course, ensure_ascii=False, indent=1) + ";\n\n" + tail, encoding="utf-8")
    (ROOT / "js/bk-practice.js").write_text(
        "/* GENERATED by tools/build_platform.py from content/dayN.json (practiceLab, knowledgeCheck). Do not edit by hand.\n"
        "   bk<N>-sim: Day N Practice Lab (five activities on one client file); bk<N>-check: Day N Knowledge Check (20 questions).\n"
        "   All clients, firms and cases are fictional. */\n"
        "Object.assign(window.CS_PRACTICE, " + json.dumps(practice, ensure_ascii=False, indent=1) + ");\n", encoding="utf-8")
    subprocess.run([sys.executable, str(ROOT / "decks/build_decks.py")], check=True)


if __name__ == "__main__":
    main()
