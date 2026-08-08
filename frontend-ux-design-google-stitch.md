# Google Stitch Prompt: SuperScraper Evidence Console

Design a polished, production SaaS web app called **SuperScraper**.

SuperScraper is an autonomous web extraction and research console. It has three execution modes:

1. **Fetch**: direct URL fetch and extraction for public pages.
2. **Recipe**: recorded Playwright browser workflows that replay deterministic scraping steps.
3. **Research**: Pi-powered autonomous research across multiple sources with citations.

The UI must make it extremely clear whether a result came from cache, direct fetch, Playwright browser rendering, a saved recipe, or Pi reasoning. The product should feel like an evidence console, not a marketing dashboard.

## Visual Direction

Create a dense, professional, work-focused interface for technical operators and research users.

- Use a light neutral background.
- Use compact panels, tables, tabs, and timelines.
- Avoid a landing page or marketing hero.
- Avoid decorative gradients, oversized cards, and playful illustrations.
- Use icons in controls and status chips.
- Use status colors sparingly:
  - green: success / cache hit
  - blue: running / browser activity
  - amber: stale / low confidence
  - red: failed / blocked
  - gray: skipped / cached / unavailable
- Cards should have small radius, around 6-8px.
- The first screen should be the actual app workspace.

## App Shell

Use a fixed left sidebar with compact navigation:

- Run
- Sources
- Recipes
- Watches
- Research
- Evidence
- Failures
- Settings

Top bar:

- workspace name: SuperScraper
- environment chip: Production
- global search
- API usage/cost indicator
- user/account menu

The main content should use full-height panes and resize-friendly layouts.

## Screen 1: Main Run Console

Design the default screen.

Purpose: user enters a URL, domain, or research question and chooses how to run extraction.

Layout:

- Top command row with one large input:
  - placeholder: `Paste URL, domain, or research question`
  - right side: `Run` button
  - small dropdown: `Auto`, `Fetch`, `Browser`, `Recipe`, `Research`
- Below command row: 3-column workspace.

Left column: mode and run controls

- segmented mode picker:
  - Auto
  - Fetch
  - Browser
  - Recipe
  - Research
- execution route preview:
  - example: `Cache -> HTTP -> Extract -> Result`
  - example: `Cache -> Recipe replay -> Table extracted -> Pi skipped`
- cache status block:
  - `Cache: hit`
  - `TTL: 18h remaining`
  - `Pi: skipped`
  - `Cost: $0.00`
- options:
  - include markdown
  - include screenshots
  - force refresh
  - respect robots policy

Middle column: live execution timeline

Show a vertical timeline with steps:

- Cache lookup
- Robots/policy check
- HTTP fetch
- Browser render fallback
- Extract content
- Score confidence
- Store snapshot
- Return result

Each timeline item should have:

- icon
- status dot
- elapsed time
- one-line detail

Show sample active state with `Extract content` currently running.

Right column: result and evidence preview

Use tabs:

- Clean
- Markdown
- JSON
- Screenshots
- Trace
- Raw

Show a clean text preview with title, source URL, confidence score, and metadata chips.

At the top of the result panel, show a prominent execution path:

`Cache stale -> Playwright render -> Extracted text -> Pi skipped`

This execution path is the most important trust signal.

## Screen 2: Recorded Workflow Studio

Design a `/studio` screen for recording browser workflows.

Purpose: user teaches SuperScraper how to navigate a difficult website once, then saves the steps as a reusable scraping recipe.

Use a 3-panel editor.

Top row:

- URL bar
- Start session button
- Replay button
- Save recipe button
- Headless toggle
- Auth recipe toggle

Left panel: live browser viewer

- Show a realistic browser screenshot frame.
- The viewer should have a crosshair cursor and selected element outline.
- Show current URL and page title above the screenshot.
- Include small controls:
  - screenshot
  - DOM outline
  - text preview
  - refresh
- Add a tooltip on a selected element:
  - selector: `#price-table`
  - tag: `table`
  - role: `grid`
  - confidence: `94%`

Middle panel: recorded steps

Show compact step cards:

1. Click `Reports`
   - selector: `#menu-reports`
   - fallbacks: 2
   - status: passed
   - time: 0.4s

2. Fill `Search`
   - value: `{{vendor_name}}`
   - selector: `input[name="search"]`
   - status: passed

3. Extract table `prices`
   - selector: `#price-table`
   - rows: 42
   - columns: sku, name, price
   - status: passed

Include buttons:

- add step
- disable step
- duplicate
- delete
- repair selector

Right panel: extracted data

Use tabs:

- Variables
- Tables
- Links
- JSON

Show:

- variable `vendor_name = ACME`
- table preview with columns `sku`, `name`, `price`, `currency`
- JSON preview for extracted output
- confidence warning area

Bottom drawer: replay log

Show per-step screenshots as thumbnails and a streaming log.

Important visual distinction:

Recipe mode must show `Pi skipped` unless the user explicitly clicks `Ask Pi to repair`.

## Screen 3: Recipes Library

Design a page listing saved scraping recipes.

Use a table, not big marketing cards.

Columns:

- name
- domain
- mode
- last run
- last success
- success rate
- selector health
- output schema
- auth required
- actions

Include filters:

- domain
- auth required
- failing
- stale
- recently used

Detail side panel for a selected recipe:

- recipe summary
- step list
- output schema
- latest run
- failure history
- run now button
- edit in studio button

## Screen 4: Research Workspace

Design a research page with a source board and cited answer.

Top:

- question input
- depth selector: quick, standard, deep
- max sources input
- required citations toggle
- Research button

Main layout: 2 columns.

Left: source board

Group source cards by:

- Primary sources
- News
- Docs
- Weak or blocked

Each source card:

- title
- domain
- date
- source type
- extraction confidence
- cache status
- cited / not cited
- failure class if failed

Right: answer panel

Show:

- cited answer
- confidence score
- conflicts
- missing evidence
- source list
- button to open evidence drawer

Execution path at top:

`Search -> 12 sources fetched -> 8 extracted -> Pi synthesized answer`

## Screen 5: Watches

Design a changedetection-style monitoring page.

Use a dense table:

- URL/name
- last checked
- last changed
- mode
- cache TTL
- status
- confidence
- notify rule

Clicking a watch opens a detail view:

- snapshot timeline
- text diff
- semantic diff
- screenshot diff
- extraction output diff
- failure history
- rerun button

The detail page should clearly show whether the page changed and whether Pi was invoked.

## Screen 6: Sources Health

Design an operational source memory page.

Use a domain health table:

- domain
- robots policy
- safe request rate
- last success
- last failure
- preferred fetch mode
- browser fallback rate
- circuit breaker state
- stored snapshots

Include status chips for:

- healthy
- rate limited
- auth required
- blocked
- low confidence

This page helps answer: why did this site stop working?

## Screen 7: Failure Inbox

Design a repair-focused inbox.

Group failures by class:

- rate limited
- forbidden
- auth required
- selector failed
- extraction low confidence
- render crashed
- robots disallowed
- paywall/subscription

Each failure row should show:

- source/recipe
- failure class
- first seen
- last seen
- retry count
- suggested next action

Suggested action buttons:

- retry later
- create recipe
- repair recipe
- add credentials
- mark unavailable
- exclude domain

## Evidence Drawer Component

Create a reusable right-side evidence drawer.

It should show:

- source URL
- final URL
- fetch mode
- cache status
- content hash
- snapshot timestamp
- extraction version
- screenshot
- raw HTML artifact
- markdown artifact
- trace/HAR artifact
- Pi run ID only if Pi was invoked

Tabs:

- Clean
- Markdown
- JSON
- Screenshots
- Trace
- Raw

## Components To Use

Use these recurring components:

- segmented controls
- status chips
- timeline
- dense data tables
- tabbed panels
- side drawers
- compact step cards
- screenshot viewer
- JSON preview
- table preview
- source cards
- failure rows
- confidence meter
- execution path banner

## Mobile Behavior

On tablet/mobile:

- sidebar collapses to top nav or icon rail
- Run console becomes stacked:
  - command input
  - mode controls
  - timeline
  - result preview
- Studio becomes tabbed:
  - Browser
  - Steps
  - Data
- Evidence drawer becomes full-screen modal

## Critical UX Requirement

On every result, show one of these execution path banners:

`Cache hit -> returned stored extraction`

`Cache stale -> recipe replay -> table extracted -> Pi skipped`

`Search -> 12 sources fetched -> 8 extracted -> Pi synthesized answer`

The user should never wonder whether Pi was used or whether the result came from deterministic cached evidence.
