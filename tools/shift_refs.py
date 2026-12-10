#!/usr/bin/env python3
"""Shift a day's slide references after slides are inserted into slides/dayN.json.

Usage: python3 tools/shift_refs.py N AT COUNT
Every slideRef / slideRefs / updates[].slides in content/dayN.json that points at slide AT or later moves up by COUNT
(slides were inserted so the old slide AT is now slide AT + COUNT). Run it once per insertion, before tools/build_slides.py N.
"""
import json, pathlib, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
n, at, count = (int(x) for x in sys.argv[1:4])
f = ROOT / f"content/day{n}.json"
d = json.loads(f.read_text(encoding="utf-8"))
moved = 0
def mv(v):
    global moved
    if isinstance(v, int) and v >= at: moved += 1; return v + count
    return v
def walk(o):
    if isinstance(o, dict):
        for k, v in o.items():
            if k == "slideRef": o[k] = mv(v)
            elif k == "slideRefs" and isinstance(v, list): o[k] = [mv(x) for x in v]
            else: walk(v)
    elif isinstance(o, list):
        for x in o: walk(x)
for key in ("practiceLab", "knowledgeCheck", "takeaways"): walk(d.get(key))
for u in d.get("updates", []): u["slides"] = [mv(x) for x in u["slides"]]
f.write_text(json.dumps(d, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
print(f"day {n}: {moved} slide reference(s) at or after {at} moved by {count}")
