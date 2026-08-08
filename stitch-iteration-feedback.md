# Stitch Iteration Feedback: Run Console

## Verdict

This is a strong first layout direction: compact sidebar, command row, mode selector, timeline, and operational density are all appropriate for SuperScraper.

But the current output drifts into an anti-bot/proxy operations feel. SuperScraper should feel like an evidence and extraction console, not a fingerprint/proxy/reputation console.

## Keep

- Fixed left navigation.
- Compact app shell.
- Top command input with run button.
- Mode selector with Auto / Fetch / Browser / Recipe / Research.
- Live execution timeline.
- Cache status block.
- Dense, work-focused visual language.
- Material icon usage.

## Fix

### 1. Replace Anti-Bot Metadata

Remove or rename:

- `Target IP`
- `Geo-Loc`
- `User Agent`
- `Domain Reputation`
- `Low risk of anti-bot throttling`
- `Raw Headers Stream` as the main right-column feature

Replace with evidence-first metadata:

- source URL
- final URL
- fetch mode
- cache status
- robots policy
- content hash
- snapshot timestamp
- extraction confidence
- extractor version
- Pi invoked / Pi skipped

### 2. Resolve Cache Contradiction

The UI says `Cache: HIT` but the timeline is actively doing `HTTP Fetch`.

Use one of these states:

```text
Cache hit -> returned stored extraction -> Pi skipped
```

or:

```text
Cache stale -> HTTP fetch -> Extract content -> Store snapshot -> Pi skipped
```

Do not show a fresh cache hit and active fetch at the same time unless the user selected `Force refresh`.

### 3. Make Result Preview The Right Panel

The right column should not primarily show headers/reputation. It should show:

- execution path banner
- result tabs: Clean / Markdown / JSON / Screenshots / Trace / Raw
- extracted text preview
- metadata chips
- evidence drawer button

Headers belong under the `Raw` or `Trace` tab.

### 4. Add Recipe And Pi Visibility

Every result must say one of:

- `Pi skipped`
- `Pi invoked for synthesis`
- `Pi invoked for recipe repair`

Add visible badges:

- `Cache hit`
- `Recipe replay`
- `Browser fallback`
- `Pi skipped`

### 5. Improve Logical Path

The current 3-box logical path is too compressed. Use a horizontal execution path banner:

```text
Cache stale -> HTTP fetch -> Extract content -> Store snapshot -> Pi skipped
```

Then keep the detailed vertical timeline in the middle.

### 6. Replace PII Warning

`PII filtering skipped (Disabled)` is alarming and unrelated to this run.

Replace with something extraction-specific:

- `Robots policy: allowed`
- `Snapshot stored`
- `No Pi cost`
- `Extractor: readability-v1`

### 7. Add Result Confidence

Add a compact confidence meter:

- `Extraction confidence: 91%`
- Reasons:
  - title found
  - canonical URL found
  - text density high
  - boilerplate low

### 8. Add Failure Preview State

Create a visible failed-state variant in the same design system:

```text
selector_not_found
Try fallback
Open in Studio
Ask Pi to repair
```

This matters because failure repair is core to the product.

## Follow-Up Stitch Prompt

Revise the SuperScraper Run Console design.

Keep the compact left sidebar, top command row, mode selector, cache panel, and live timeline. Make these changes:

1. Replace the right column with a result/evidence panel.
2. Add an execution path banner at the top of the result panel.
3. Use this banner text: `Cache stale -> HTTP fetch -> Extract content -> Store snapshot -> Pi skipped`.
4. Add tabs: `Clean`, `Markdown`, `JSON`, `Screenshots`, `Trace`, `Raw`.
5. Show a Clean tab preview with:
   - title: `Hacker News`
   - source URL: `https://news.ycombinator.com`
   - extraction confidence: `91%`
   - chips: `HTTP`, `robots allowed`, `snapshot stored`, `Pi skipped`
   - short extracted text/list preview
6. Move raw headers into the `Raw` tab preview, not the main visible panel.
7. Remove `Target IP`, `Geo-Loc`, `Domain Reputation`, and `anti-bot throttling` language.
8. Replace `Cache HIT` plus active fetch contradiction with `Cache STALE` if the timeline is actively fetching.
9. Add a small evidence metadata section:
   - final URL
   - content hash
   - fetched at
   - extractor version
   - artifact IDs
10. Keep the design dense, light, neutral, professional, and table/panel-driven.

Do not create a marketing page. The first screen must remain the working Run Console.
