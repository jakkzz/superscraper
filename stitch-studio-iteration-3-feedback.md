# Stitch Studio Iteration 3 Feedback

## Verdict

This Studio screen is acceptable as the main direction.

It now has the right product shape:

- visible browser workbench
- editable recipe URL
- recipe-level toolbar
- `Pi skipped` trust chip
- recipe steps with operational metadata
- extracted data visible by default
- browser view controls
- replay log renamed away from test/debug language

## Accept

Use this as the reference for the `Recorded Workflow Studio` screen.

The core layout is:

```text
Top toolbar:
Recipe name / URL / Replay / Start Session / Save Recipe / Headless / Auth / Pi skipped

Main:
Browser Workbench | Recipe Steps | Extracted Data
```

## Remaining Minor Fixes

These do not block acceptance, but should be fixed before implementation:

1. Remove the unused `.browser-mask` CSS rule.
2. If space allows, move `Replay Log` into a bottom drawer spanning the workbench. If not, the current right-column log is acceptable for MVP.
3. Add one failed-selector example state somewhere in the recipe steps:

```text
selector_not_found
Try fallback
Repair in browser
Ask Pi to repair
```

4. Add fallback count to the active `Map Attributes` card, not only the completed `Await Elements` card.
5. Add screenshot thumbnails consistently for all step cards, even if placeholder thumbnails.

## Implementation Guidance

When converting this to React, keep the structure as separate components:

- `AppShell`
- `StudioToolbar`
- `BrowserWorkbench`
- `BrowserViewControls`
- `RecipeStepList`
- `RecipeStepCard`
- `ExtractedDataPanel`
- `ReplayLog`
- `StatusChip`

Do not implement the Studio as one giant page component. The UI will need live session state, selector state, extracted values, replay events, screenshots, and repair state.
