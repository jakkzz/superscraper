# Stitch Iteration 2 Feedback: Run Console

## Verdict

This version is much closer. The top execution path banner, result tabs, evidence metadata, and cache-stale state are the right product direction.

The remaining problem is consistency. The screen still mixes mutually exclusive states: `Pi skipped`, `Pi invoked`, `Browser fallback`, and plain HTTP fetch are all shown at the same time. SuperScraper's UX depends on proving exactly what happened, so these contradictions must be removed.

## Keep

- Left navigation and compact app shell.
- Top URL/question command row.
- Horizontal execution path banner.
- Mode selector.
- Runtime options.
- Vertical execution timeline.
- Result tabs: Clean, Markdown, JSON, Screenshots, Trace, Raw.
- Evidence metadata panel.
- Cache stale state when active fetch is happening.

## Must Fix

### 1. Remove Proxy Language

The timeline still says:

```text
Negotiating TLS 1.3 session via Proxy-US-VA...
```

The metadata says:

```text
Fetch Mode: HTTP/Proxy-Fresh
```

Remove this. It pushes the product back into anti-bot/proxy territory.

Use:

```text
Fetching page with direct HTTP worker...
```

and:

```text
Fetch Mode: HTTP
```

If proxy support ever exists, it should be an internal infrastructure detail or customer-owned egress configuration, not a front-and-center product promise.

### 2. Fix Pi Contradiction

The banner says:

```text
Pi skipped
```

The result body says:

```text
Pi invoked for synthesis... Pi skipped for raw content.
```

The metadata says:

```text
Pi Invocation: Pi invoked for synthesis
```

For this default Run Console URL extraction state, choose:

```text
Pi skipped
```

Only show `Pi invoked for synthesis` in Research mode. Never show both on the same run unless the UI explicitly separates extraction from a later research/report job.

### 3. Fix Browser Fallback Contradiction

The execution path is:

```text
Cache stale -> HTTP fetch -> Extract content -> Store snapshot -> Pi skipped
```

But the evidence badges include:

```text
BROWSER FALLBACK
```

Remove `BROWSER FALLBACK` unless the path actually includes browser rendering.

Use one of:

```text
Cache stale -> HTTP fetch -> Extract content -> Store snapshot -> Pi skipped
```

or:

```text
Cache stale -> HTTP fetch failed/low confidence -> Browser render -> Extract content -> Pi skipped
```

### 4. Move Raw Headers Out Of Clean Tab

The Clean tab still shows a raw headers block. That belongs only in the `Raw` or `Trace` tab.

Clean tab should show:

- page title
- source URL
- extraction confidence
- clean extracted content
- extracted links/list/table preview
- metadata chips

### 5. Align Running vs Completed State

The timeline is still running at `HTTP Fetch`, but the metadata already shows:

- content hash
- snapshot time
- confidence score
- extractor version

Those are post-extraction/post-snapshot fields. Use one of two states:

Running state:

- show pending/skeleton fields for hash, confidence, snapshot time
- result preview says `Awaiting extraction`

Completed state:

- timeline all done
- hash/confidence/snapshot visible
- result content final

### 6. Add Research Mode Back

The mode picker lost `Research`. It should include:

- Auto
- Fetch
- Browser
- Recipe
- Research

### 7. Replace `Extractor-v8.1-LLM`

This label suggests an LLM extractor while the UI says Pi skipped.

Use deterministic labels:

- `readability-v1`
- `trafilatura-v1`
- `recipe-table-v1`

Only use an LLM/Pi label when Pi was actually invoked.

## Better State For This Specific Screen

Use this exact state for the Run Console example:

```text
Execution path:
Cache stale -> HTTP fetch -> Extract content -> Store snapshot -> Pi skipped

Timeline:
Cache lookup: stale
Robots/policy check: allowed
HTTP fetch: running
Extract content: pending
Store snapshot: pending

Badges:
CACHE STALE
HTTP
ROBOTS ALLOWED
PI SKIPPED

Metadata:
Fetch mode: HTTP
Pi invocation: skipped
Browser fallback: not used
Extractor version: pending
Content hash: pending
Snapshot time: pending
Confidence score: pending
```

## Follow-Up Stitch Prompt

Revise the Run Console one more time for state consistency.

Keep the current layout. Make these specific changes:

1. Remove all proxy language, including `Proxy-US-VA` and `HTTP/Proxy-Fresh`.
2. For this example, Pi must be skipped everywhere. Do not show `Pi invoked`.
3. Remove the `Browser fallback` badge unless the execution path includes browser rendering.
4. Move raw headers out of the Clean tab. Show them only in the Raw tab.
5. Since HTTP Fetch is still running, show content hash, snapshot time, extractor version, and confidence as `pending`.
6. Add `Research` back to the mode picker.
7. Replace `Extractor-v8.1-LLM` with `pending` for the running state, or `readability-v1` for a completed deterministic extraction.
8. Show a clean partial result area with a clear label: `Awaiting extraction result`.
9. Keep the design dense, light, neutral, and evidence-first.

Do not make the app look like a proxy/anti-bot control panel. It is an evidence-first extraction console.
