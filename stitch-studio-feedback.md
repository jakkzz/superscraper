# Stitch Feedback: Recorded Workflow Studio

## Verdict

The Run Console can be treated as the accepted running-state direction.

The Studio screen has the right core visual idea: a live browser surface inside the web app, selected element highlighting, workflow steps, and selector configuration. This matches the previous `test-cases-automation` strength.

However, the current Studio still feels like a test-recorder/debugger. SuperScraper Studio should feel like a scraping recipe workbench: record steps, extract structured data, replay headless, and prove whether Pi was skipped or explicitly used for repair.

## Keep

- Same app shell and design language as Run Console.
- Large visible browser view in the center.
- Browser chrome frame with URL bar.
- Selected element highlight and selector badge.
- Recording timer and floating controls.
- Workflow step cards.
- Selector test/config area.
- Live debug logs.

## Must Fix

### 1. Add Missing Top Action Row

The Studio prompt asked for a top row with:

- URL bar
- Start Session
- Replay
- Save Recipe
- Headless toggle
- Auth Recipe toggle

The current screen has a browser URL bar inside the browser mock, but it lacks the product-level command row. Add a top Studio toolbar above the three panels.

Recommended toolbar:

```text
Recipe name: HN Top News       URL: https://news.ycombinator.com
[Start Session] [Replay] [Save Recipe]   Headless: on   Auth recipe: off   Pi: skipped
```

### 2. Make Extracted Data A First-Class Panel

The right panel is currently only `Step Details` and selector configuration.

That is useful, but the user also needs to see what the recipe outputs.

Change the right side to a tabbed panel:

- `Data`
- `Step`
- `Selectors`
- `JSON`

Default to `Data`, not selector config.

Data tab should show:

- variables
- extracted table preview
- links
- output schema
- confidence warnings

Example:

```text
Variables
title = "Scaling Playwright Workflows for Enterprise Data"
source_url = "https://news.ycombinator.com/item?id=..."

Table: stories
rank | title | points | author | comments
```

### 3. Put Steps In The Middle Or Give Them More Room

The current left column is only 300px wide, so recorded steps are cramped.

For Studio, steps are not secondary navigation. They are the recipe itself.

Either:

- make the layout `Browser | Steps | Data`, with steps in a 360-420px middle/right panel, or
- keep browser center but split the right panel into `Steps` above and `Data` below.

Avoid hiding the recipe flow in a narrow side rail.

### 4. Show Recipe Execution State, Not Only Recording State

The screen says `Recording`, but Studio also needs replay state.

Add state chips:

- `Recording`
- `Replay ready`
- `Headless replay`
- `Last run passed`
- `Pi skipped`

Each step card should show:

- action
- selector
- fallback count
- status
- duration
- extracted value if relevant
- screenshot thumbnail

### 5. Add Explicit Pi Boundary

Studio's value is deterministic replay without Pi.

Show:

```text
Pi skipped
```

near the run controls and recipe status.

Only show `Ask Pi to repair` on selector failure, not during normal recording.

Failed selector example:

```text
selector_not_found
[Try fallback] [Repair in browser] [Ask Pi to repair]
```

### 6. Rename Test-Like Language To Scraping Language

Replace:

- `Workflow Steps` with `Recipe Steps`
- `Run Full Sequence` with `Replay Recipe`
- `Step Details` with `Extraction Step`
- `Data Mapping` with `Output Mapping`
- `Debug Logs` with `Replay Log` or `Browser Log`

This matters because the product is not a test suite.

### 7. Add Bottom Replay Log With Screenshots

The current debug console is useful but too hidden in the right panel.

Add a bottom drawer across the full workspace:

- per-step screenshot thumbnails
- step status stream
- extracted values
- errors
- duration

Example:

```text
1 Navigate       passed    0.8s   screenshot
2 Wait selector  passed    0.2s   screenshot
3 Extract title  passed    0.1s   value: Scaling Playwright...
4 Click next     pending
```

### 8. Show Browser View Modes

Add compact controls above the browser:

- Screenshot
- DOM outline
- Text preview
- Refresh

The current browser frame has refresh/more, but the product-specific view modes are missing.

### 9. Avoid Decorative Browser Mask

The dotted `browser-mask` pattern adds noise. The browser viewport should look like actual page content or an actual screenshot.

Use simple page content, selector outlines, and screenshot frame. Avoid decorative texture overlays.

## Accepted Studio Direction

The strongest version should be:

```text
Top toolbar:
Recipe name / URL / Start / Replay / Save / Headless / Auth / Pi skipped

Main:
Live Browser Viewer | Recipe Steps | Extracted Data

Bottom:
Replay Log + Step Screenshots
```

## Follow-Up Stitch Prompt

Revise the `Recorded Workflow Studio` screen.

Keep the app shell, live browser view, selector highlight, and dense neutral visual style. Make these changes:

1. Add a product-level top toolbar above the panels:
   - recipe name
   - URL input
   - Start Session
   - Replay
   - Save Recipe
   - Headless toggle
   - Auth Recipe toggle
   - `Pi skipped` status chip
2. Rename test-like labels:
   - `Workflow Steps` -> `Recipe Steps`
   - `Run Full Sequence` -> `Replay Recipe`
   - `Step Details` -> `Extraction Step`
   - `Data Mapping` -> `Output Mapping`
   - `Live Debug Logs` -> `Replay Log`
3. Rework the main layout to show:
   - left: live browser screenshot viewer
   - middle: recipe step cards
   - right: extracted data panel
4. The extracted data panel should have tabs:
   - Variables
   - Tables
   - Links
   - JSON
5. Show a table preview for `stories` with columns:
   - rank
   - title
   - points
   - author
   - comments
6. Keep selector configuration, but place it in a `Step` or `Selectors` tab, not as the default right panel.
7. Add a bottom replay log drawer with step screenshots and per-step status.
8. Each step card should show selector, fallback count, status, duration, extracted value if relevant, and a screenshot thumbnail.
9. Add browser view controls:
   - Screenshot
   - DOM outline
   - Text preview
   - Refresh
10. Remove decorative browser texture. The browser viewport should look like an actual screenshot/workbench.
11. Show `Pi skipped` during normal recording/replay. Show `Ask Pi to repair` only on a failed selector state.

The Studio should feel like a deterministic scraping recipe workbench, not a test recorder or proxy/debug console.
