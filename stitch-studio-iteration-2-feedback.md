# Stitch Studio Iteration 2 Feedback

## Verdict

This is a strong improvement. The Studio now reads much more like a scraping recipe workbench:

- product-level toolbar exists
- browser view is dominant
- recipe steps have enough space
- extracted data is visible by default
- the data table preview is a good direction

This can become the accepted Studio direction after one more cleanup pass.

## Keep

- Three-column workbench: browser, steps, data.
- Top recipe toolbar.
- Data panel as the default right-side view.
- Table preview for `stories`.
- Selected element highlight inside the browser.
- Recording status and recipe run state chips.
- Compact neutral visual style.

## Must Fix

### 1. Add Explicit `Pi skipped` In The Toolbar

The toolbar shows:

- Recording
- Replay Ready
- Last run passed

It still does not show the key product trust signal:

```text
Pi skipped
```

Add it near the state chips.

### 2. Make The URL Editable

The toolbar shows `news.ycombinator.com` as a link-like label, but Studio needs an editable product-level URL input.

Use:

```text
Recipe name: HN Top News
URL: https://news.ycombinator.com
```

This is separate from the browser chrome URL display.

### 3. Rename Remaining Test/Debug Labels

Still present:

- `Workflow Recipe`
- `Live Debug`

Replace with:

- `Recipe Steps`
- `Replay Log`

This keeps the product language aligned with scraping recipes.

### 4. Remove Decorative Browser Mask

The CSS still defines and uses `browser-mask`.

Remove it. The browser viewport should feel like an actual screenshot/workbench, not a decorative mock surface.

### 5. Add Browser View Mode Controls

The browser frame has refresh/more, but the product-specific view controls are still missing.

Add compact controls above or inside the browser panel:

- Screenshot
- DOM outline
- Text preview
- Refresh

This is important because users need to switch between visual and structured inspection.

### 6. Step Cards Need Operational Metadata

Current step cards look better, but they still lack the information users need during replay.

Each card should show:

- selector
- fallback count
- status
- duration
- extracted value if relevant
- small screenshot thumbnail

Example:

```text
3 Map Attributes
.titleline >> a
fallbacks: 2   status: live   0.1s
value: "Scaling Playwright Workflows..."
```

### 7. Replay Log Should Be A Bottom Drawer

The current log remains inside the right column as `Live Debug`.

The better shape is a bottom drawer spanning the workbench:

```text
Replay Log + Step Screenshots
```

Rows:

```text
1 Navigate        passed   0.8s   screenshot
2 Await Elements  passed   0.2s   screenshot
3 Map Attributes  live     0.1s   value: Scaling Playwright...
4 Pagination      pending
```

If screen space is tight, the drawer can be collapsed, but it should not be just a small terminal widget.

### 8. Add Failure Repair Variant

Studio needs a visible selector failure state:

```text
selector_not_found
[Try fallback] [Repair in browser] [Ask Pi to repair]
```

This is where Pi belongs in Studio: explicit repair only, not hidden normal execution.

## Final Studio Stitch Prompt

Make one final cleanup pass on the Recorded Workflow Studio.

Keep the current three-column workbench and visual style. Make only these changes:

1. Add a `Pi skipped` status chip in the top toolbar next to `Recording`, `Replay Ready`, and `Last run passed`.
2. Replace the toolbar URL label with an editable URL input: `https://news.ycombinator.com`.
3. Rename `Workflow Recipe` to `Recipe Steps`.
4. Rename `Live Debug` to `Replay Log`.
5. Remove the decorative `browser-mask` texture from the browser viewport.
6. Add browser view controls: `Screenshot`, `DOM outline`, `Text preview`, `Refresh`.
7. Add operational metadata to each step card: fallback count, status, duration, extracted value if relevant, and screenshot thumbnail.
8. Move the replay log into a bottom drawer spanning the main workbench, with step screenshots and per-step status rows.
9. Add one visible failed-selector example state with actions: `Try fallback`, `Repair in browser`, `Ask Pi to repair`.
10. Keep normal recording/replay deterministic with `Pi skipped`; only show `Ask Pi to repair` on failure.

After this pass, the Studio screen can be accepted.
