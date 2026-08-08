# SuperScraper Frontend UX Design

## Product Shape

The frontend should feel like an evidence console, not a marketing dashboard. The user needs to see:

- what source is being accessed
- which mode is being used
- whether the result came from cache, direct fetch, Playwright, a recorded recipe, or Pi
- what evidence supports the output
- where failures happened
- how to repair or teach the system

The best layout is a console-first workspace with dedicated surfaces for extraction, research, and recording.

## Primary Navigation

Use a compact left sidebar:

- `Run`
- `Sources`
- `Recipes`
- `Watches`
- `Research`
- `Evidence`
- `Failures`
- `Settings`

The default first screen should be `Run`, not a landing page.

## Main Run Console

This is the main interface.

Layout:

```text
┌────────────────────────────────────────────────────────────────────┐
│ URL / question / domain input                         Run button   │
├───────────────┬───────────────────────────────┬────────────────────┤
│ Mode picker   │ Live execution timeline        │ Result / evidence  │
│               │                               │                    │
│ Auto          │ 1. Cache lookup                │ Clean text          │
│ Fetch         │ 2. HTTP fetch                  │ Markdown            │
│ Browser       │ 3. Extract                     │ Tables              │
│ Recipe        │ 4. Score confidence            │ Citations           │
│ Research      │ 5. Done                        │ Artifacts           │
│               │                               │                    │
│ Cache status  │ Per-step logs + screenshots    │ JSON preview        │
│ Cost estimate │                               │                    │
└───────────────┴───────────────────────────────┴────────────────────┘
```

The user should always know:

- mode selected
- cache hit or miss
- Pi invoked or skipped
- current step
- confidence score
- cost/time estimate
- failure class if any

## Mode Picker

Use a segmented control with clear operational labels:

- `Auto`
- `Fetch`
- `Browser`
- `Recipe`
- `Research`

Below it, show a small execution route preview:

```text
Auto
Cache -> HTTP -> Extract -> Browser fallback if needed -> Result

Recipe
Cache -> Replay saved steps -> Extract fields -> Result

Research
Cache -> Search -> Fetch sources -> Pi synthesis -> Cited report
```

This prevents users from thinking everything goes through Pi.

## Recorded Workflow Studio

This is the most important UX differentiator.

Use a 3-panel editor:

```text
┌────────────────────────────────────────────────────────────────────┐
│ URL bar                         Headless toggle   Start / Replay   │
├──────────────────────────────┬──────────────────────┬──────────────┤
│ Live browser view             │ Steps                │ Data output   │
│                               │                      │              │
│ Screenshot stream             │ 1 Click Reports      │ variables     │
│ click-to-select elements      │ 2 Fill Search        │ tables        │
│ visual selector overlay       │ 3 Extract Table      │ links         │
│                               │                      │ JSON          │
│                               │ Add step / repair    │              │
└──────────────────────────────┴──────────────────────┴──────────────┘
```

Left panel: live browser

- screenshot stream from Playwright
- click target crosshair
- selected element outline
- tooltip with selector, label, tag, role
- toggle screenshot / DOM outline / text-only preview
- small current URL/title line

Middle panel: steps

- step cards with icon, action, label, selector quality, status
- drag reorder
- duplicate/delete/disable step
- fallback selectors collapsed by default
- per-step timeout
- global wait toggle
- repair action when a selector fails

Right panel: extracted data

- variables table
- extracted tables
- links/files
- JSON output preview
- confidence and validation warnings

## Step Card Design

Each recorded step card should be compact:

```text
[click icon] Click "Reports"              passed
#menu-reports
fallbacks: 2     screenshot     0.8s
```

For extraction steps:

```text
[table icon] Extract table "prices"       passed
#price-table
rows: 42   columns: sku, name, price
```

Failure state:

```text
[alert icon] Click "Reports"              failed
selector_not_found
Try fallback   Repair in browser   Ask Pi to suggest fix
```

Pi repair should be explicit and visible. The default should be deterministic replay, not hidden reasoning.

## Evidence Viewer

Every result should have an evidence drawer:

- source URL
- final URL
- fetch mode
- cache status
- content hash
- snapshot timestamp
- extraction version
- screenshots
- raw HTML artifact
- markdown artifact
- trace/HAR if browser-rendered
- Pi run ID only if Pi was invoked

Use tabs:

- `Clean`
- `Markdown`
- `JSON`
- `Screenshots`
- `Trace`
- `Raw`

## Research Workspace

Research should look like a source board plus cited answer:

```text
┌────────────────────────────────────────────────────────────────────┐
│ Question input                                      Research        │
├──────────────────────────┬─────────────────────────────────────────┤
│ Source board              │ Answer                                  │
│                           │                                         │
│ Primary sources           │ Paragraph with citations                │
│ News                      │ Conflict notes                          │
│ Docs                      │ Confidence                              │
│ Weak/blocked              │ Missing evidence                         │
└──────────────────────────┴─────────────────────────────────────────┘
```

Each source card should show:

- title
- domain
- date
- source type
- extraction confidence
- cache status
- cited/not cited
- failure class if failed

## Watches Page

This should borrow from changedetection.io but be more evidence-oriented.

Table columns:

- URL/name
- last checked
- last changed
- mode
- cache TTL
- status
- confidence
- notify rule

Detail page:

- timeline of snapshots
- text diff
- semantic diff
- screenshot diff
- extraction output diff
- failure history
- rerun button

## Sources Page

This is the operational memory of the crawler.

Show origin-level health:

- domain
- robots policy
- safe request rate
- last success
- last failure
- preferred fetch mode
- browser fallback rate
- circuit breaker state
- stored snapshots

This is important because users will ask, "Why did this site stop working?"

## Failure Inbox

Do not bury failures in logs. Give them their own page.

Group by failure class:

- rate limited
- forbidden
- auth required
- selector failed
- extraction low confidence
- render crashed
- robots disallowed
- paywall/subscription

Each failure should offer the next best action:

- retry later
- create recipe
- repair recipe
- add credentials
- mark as unavailable
- exclude domain

## Visual Language

Keep the UI work-focused:

- dense but readable
- neutral background
- status colors only for state
- no oversized hero sections
- no decorative cards
- icons for actions
- compact cards only for repeated items
- fixed-height panels for run logs and screenshot viewers
- tables for inventories

Use color meaning:

- green: cache hit / success
- blue: running / browser
- amber: stale / low confidence
- red: failed / blocked
- gray: skipped / cached / unavailable

## Most Important UX Rule

The user should never wonder:

> Did Pi do this, or did the system use cached deterministic evidence?

Show the execution path on every result:

```text
Cache hit -> returned stored extraction
```

or:

```text
Cache stale -> recipe replay -> table extracted -> Pi skipped
```

or:

```text
Search -> 12 sources fetched -> 8 extracted -> Pi synthesized answer
```

That single line will make the product feel trustworthy.
