# Writing the lesson decks

Each day's deck is written as data in `slides/dayN.json` and drawn in the LSH Elite design by `tools/render_deck.js`
(navy and orange, the gold rule, big and bold type, the LSH logo on every slide). After an edit:

    python3 tools/build_slides.py N        # renders assets/slides/dayN/*.webp and fills content/dayN.json "slides" and "sections"
    python3 scripts/build_course.py        # validates every day
    python3 tools/build_platform.py        # writes the decks, handouts, js/cs-course.js, js/bk-practice.js, js/cs-decks.js

`render_deck.js` reports any slide whose content runs past the frame: shorten it or split it in two.

## The file

```json
{ "day": 1, "slides": [ { "layout": "cover", "title": "...", "subtitle": "..." }, ... ] }
```

Every slide has `layout` and `title`, and may have `notes` (the presenter's speaker notes: 1 to 3 sentences of what to say)
and `qb: true` (a QuickBooks Online lesson: the slide carries the green **QuickBooks Lesson** badge). Inside any text,
`**bold**` and `` `code` `` work, and ` → ` draws an orange arrow (use it in click paths).

| layout | fields | limits that fit one slide |
|---|---|---|
| `cover` | `title`, `subtitle` | title ≤ 60 characters |
| `section` | `kicker` ("Section 2"), `title`, `subtitle`, and `summary` + `keyPoints` (not drawn: they feed the day's outline) | title ≤ 50 |
| `agenda` | `items` | ≤ 10 items, ≤ 38 characters each |
| `bullets` | `lead` (optional), `bullets`, `note` (optional) | ≤ 6 bullets, ≤ 600 characters in all |
| `two` | `lead`, `left` {`h`, `bullets`}, `right` {`h`, `bullets`}, `note` | ≤ 5 bullets a side, ≤ 60 characters each |
| `table` | `lead`, `head`, `rows`, `note` | ≤ 4 columns, ≤ 6 rows, short cells |
| `steps` | `path` (the click path), `steps`, `note` | ≤ 6 steps, ≤ 90 characters each |
| `callout` | `tone` (`rule`, `tip` or `warn`), `text`, `bullets` (optional) | text ≤ 200 characters |
| `journal` | `date`, `lines` [{`account`, `debit`} or {`account`, `credit`}], `memo`, `note` | ≤ 6 lines; amounts as "$1,250.00"; debits must equal credits |
| `form` | `path`, `screen` (the window's title), `fields` [[label, value], ...], `note` | ≤ 8 fields, values ≤ 32 characters |
| `terms` | `items` [{`term`, `def`}] | ≤ 5 terms, definitions ≤ 90 characters |

Section slides cut the day into the sections the Topics outline shows. The slides before the first section slide are the
day's Overview (the cover, the objective, the agenda).
