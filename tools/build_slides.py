#!/usr/bin/env python3
"""Render a day's lesson deck from slides/dayN.json and fill content/dayN.json's "slides" and "sections" from it.

slides/dayN.json is where each day's slides are written (layouts: slides/README.md). This script:
  1. renders every slide (tools/render_deck.js, 1920x1080) to assets/slides/dayN/K.webp;
  2. writes content/dayN.json "slides" ([{n, title, text, notes}]) and "sections" ([{title, start, end, summary, keyPoints}]),
     the sections being cut at each "section" slide (the slides before the first one are the day's Overview).
Everything else in content/dayN.json (objectives, Practice Lab, Knowledge Check, takeaways ...) is written by hand.

Usage: python3 tools/build_slides.py [N ...] [--no-render]      (default: every day)
"""
import json, pathlib, re, subprocess, sys, tempfile
from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parent.parent
args = [a for a in sys.argv[1:] if not a.startswith("--")]
NO_RENDER = "--no-render" in sys.argv
plain = lambda t: re.sub(r"\*\*(.+?)\*\*|`(.+?)`", lambda m: m.group(1) or m.group(2), str(t or "")).strip()


def slide_text(s):
    """The slide's words, as one line of plain text (search, speaker's notes, the deck's text layer)."""
    L, parts = s["layout"], []
    if s.get("lead"): parts.append(s["lead"])
    if L in ("cover", "section"): parts += [s.get("kicker", ""), s.get("subtitle", "")]
    if L == "agenda": parts.append("; ".join(s["items"]))
    if L == "bullets": parts.append("; ".join(s["bullets"]))
    if L == "two":
        for c in (s["left"], s["right"]): parts.append(f"{c['h']}: " + "; ".join(c["bullets"]))
    if L == "table":
        parts.append(" | ".join(s["head"]))
        parts += [" | ".join(r) for r in s["rows"]]
    if L in ("steps", "form") and s.get("path"): parts.append("Path: " + s["path"])
    if L == "steps": parts += [f"{i}. {x}" for i, x in enumerate(s["steps"], 1)]
    if L == "callout": parts.append(s["text"]); parts += s.get("bullets", [])
    if L == "journal":
        parts.append("Journal entry" + (f" {s['date']}" if s.get("date") else "") + ": " + "; ".join(
            f"{l['account']} {'Dr ' + l['debit'] if l.get('debit') else 'Cr ' + l['credit']}" for l in s["lines"]))
        if s.get("memo"): parts.append("Memo: " + s["memo"])
    if L == "form": parts.append(f"{s['screen']}: " + "; ".join(f"{k}: {v}" for k, v in s["fields"]))
    if L == "terms": parts += [f"{t['term']}: {t['def']}" for t in s["items"]]
    if s.get("note"): parts.append(s["note"])
    return " ".join(plain(p).rstrip(".") + "." for p in parts if plain(p))


def build(n):
    spec = json.loads((ROOT / f"slides/day{n}.json").read_text(encoding="utf-8"))
    slides = spec["slides"]
    out = ROOT / f"assets/slides/day{n}"
    if not NO_RENDER:
        out.mkdir(parents=True, exist_ok=True)
        for old in out.glob("*.webp"): old.unlink()
        with tempfile.TemporaryDirectory() as tmp:
            r = subprocess.run(["node", str(ROOT / "tools/render_deck.js"), str(ROOT / f"slides/day{n}.json"), tmp])
            for k in range(1, len(slides) + 1):
                Image.open(pathlib.Path(tmp) / f"{k}.png").convert("RGB").save(out / f"{k}.webp", "WEBP", quality=88, method=6)
            if r.returncode: sys.exit(f"day {n}: fix the slides that overflow (above), then run this again")
    content_file = ROOT / f"content/day{n}.json"
    d = json.loads(content_file.read_text(encoding="utf-8")) if content_file.exists() else {"day": n}
    d["slides"] = [{"n": k, "title": plain(s["title"]), "text": slide_text(s), **({"notes": s["notes"]} if s.get("notes") else {}),
                    **({"qb": True} if s.get("qb") else {})} for k, s in enumerate(slides, 1)]
    secs = []
    for k, s in enumerate(slides, 1):
        if s["layout"] == "section" or k == 1:
            if secs: secs[-1]["end"] = k - 1
            first = s["layout"] == "section"
            secs.append({"title": plain(s["title"]) if first else "Overview", "start": k, "end": len(slides),
                         "summary": s.get("summary", "") if first else plain(s.get("subtitle", "")),
                         "keyPoints": s.get("keyPoints", []) if first else []})
    secs[-1]["end"] = len(slides)
    d["sections"] = secs
    order = ["day", "title", "subtitle", "objective", "learningOutcomes", "sections", "glossary", "slides", "updates", "practiceLab", "knowledgeCheck", "takeaways"]
    d = {k: d[k] for k in order if k in d} | {k: v for k, v in d.items() if k not in order}
    content_file.parent.mkdir(exist_ok=True)
    content_file.write_text(json.dumps(d, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print(f"day {n}: {len(slides)} slides, {len(secs)} sections{'' if NO_RENDER else ', rendered'}")


days = [int(a) for a in args] or sorted(int(p.stem[3:]) for p in (ROOT / "slides").glob("day*.json"))
for n in days:
    build(n)
