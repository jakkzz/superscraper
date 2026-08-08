# Stitch Iteration 3 Feedback: Run Console

## Verdict

This is now close enough visually. The app shell, execution banner, timeline, mode controls, and evidence panel are the right direction.

Do one final narrow cleanup pass for state consistency, then stop iterating on Run Console and generate the Recorded Workflow Studio screen.

## Fixed

- Removed proxy wording from the timeline.
- Removed the browser fallback badge.
- Main Pi badge and metadata now say `Pi skipped`.
- Cache stale state matches active fetch.
- The layout is dense, neutral, and evidence-first.

## Still Wrong

### 1. Research Mode Is Still Missing

The mode picker shows:

- Auto
- Fetch
- Browser
- Recipe

It must show:

- Auto
- Fetch
- Browser
- Recipe
- Research

Research is one of the three core product lanes, so it cannot disappear from the main console.

### 2. Raw Headers Are Still In The Clean Tab

The Clean tab still contains:

```text
Raw Headers Stream
HTTP/2 200 OK
server: cloudflare
```

Move this entirely to the `Raw` tab. The Clean tab should only show clean extracted content or a pending state.

### 3. Running And Completed State Are Mixed

The timeline says HTTP fetch is still running. But the right metadata already shows:

- content hash
- snapshot time
- confidence score
- extractor version
- extracted HN item list

These are completed extraction fields. Choose one state.

Recommended for this screen: keep it as a running state:

```text
Content Hash: pending
Snapshot Time: pending
Confidence Score: pending
Ext. Version: pending
Clean tab: Awaiting extraction result
```

### 4. Extractor Label Still Implies LLM

Current:

```text
Extractor-v8.1-LLM
```

This conflicts with `Pi skipped`.

Use:

```text
pending
```

for running state, or:

```text
readability-v1
```

for completed deterministic extraction.

### 5. The Clean Tab Should Not Pretend It Has A Final Summary

Current:

```text
Hacker News Extraction Summary (Pending Stream Completion...)
```

For a running HTTP fetch, use:

```text
Awaiting extraction result
The HTTP worker is fetching the page. Clean text, links, and metadata will appear after extraction completes.
```

If Stitch wants to show a completed state, then update the timeline to complete all steps.

## Final Stitch Prompt For Run Console

Make one final consistency pass on this Run Console.

Keep the current layout and visual style. Only make these changes:

1. Add `Research` back to the mode picker below `Recipe`.
2. Remove the Raw Headers Stream from the Clean tab. It should only appear in the Raw tab.
3. Because HTTP Fetch is still running, set these metadata fields to `pending`: content hash, snapshot time, confidence score, extractor version.
4. Replace `Extractor-v8.1-LLM` with `pending`.
5. Replace the Clean tab content with a pending state:
   - title: `Awaiting extraction result`
   - body: `The HTTP worker is fetching the page. Clean text, links, and metadata will appear after extraction completes.`
6. Keep `Pi skipped` everywhere.
7. Keep `Fetch Mode: HTTP`.
8. Keep the execution path: `Cache stale -> HTTP fetch -> Extract content -> Store snapshot -> Pi skipped`.

After this pass, generate the next screen: `Recorded Workflow Studio`.

## Next Stitch Prompt: Recorded Workflow Studio

Create the SuperScraper `Recorded Workflow Studio` screen.

It should use the same app shell and visual system as the Run Console.

Purpose: a user teaches SuperScraper how to navigate a difficult website once, saves the steps as a scraping recipe, then replays it headless without Pi.

Layout:

- Top row: URL bar, Start Session, Replay, Save Recipe, Headless toggle, Auth Recipe toggle.
- Three main panels:
  - left: live browser screenshot viewer
  - middle: recorded steps
  - right: extracted data
- Bottom drawer: replay log and per-step screenshots.

Left browser panel:

- browser screenshot frame
- click crosshair
- selected element outline
- tooltip showing selector, tag, role, confidence
- current URL/title line
- controls: screenshot, DOM outline, text preview, refresh

Middle steps panel:

- compact step cards:
  - Click `Reports`
  - Fill `Search` with `{{vendor_name}}`
  - Extract table `prices`
- each step card shows selector, fallback count, status, duration, screenshot thumbnail
- controls: add step, duplicate, disable, delete, repair selector
- show `Pi skipped` by default
- show `Ask Pi to repair` only as an explicit button on failed selector state

Right data panel:

- tabs: Variables, Tables, Links, JSON
- variable table with `vendor_name = ACME`
- table preview with columns `sku`, `name`, `price`, `currency`
- JSON output preview
- confidence warnings

The Studio should make the headless browser visible inside the web app, like a live operational workbench.
