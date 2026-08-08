# Pi-Mono, Playwright, And Browser Use Research Decision

## Decision

Use `badlogic/pi-mono` / `earendil-works/pi` `packages/coding-agent` as the core agent brain, but expose only product-specific tools to it. Use Playwright as the deterministic browser/rendering substrate. Add a recorded-workflow scraper lane inspired by `jakkzz/test-cases-automation` so users can teach SuperScraper how to operate difficult sites once, then replay those steps without invoking Pi.

Treat Browser Use as an optional specialist adapter for high-variance interactive tasks, not the core crawler.

In short:

- Core brain: pi coding-agent SDK
- Crawl/fetch engine: custom service code
- Browser renderer: Playwright
- Human-taught scraping recipes: recorded Playwright workflows
- Clean extraction: trafilatura/readability-style pipeline
- Search discovery: licensed search API, sitemap, RSS, customer seeds
- Optional interactive browser agent: Browser Use, behind a feature flag and tight domain/tool limits

## Why Pi-Mono Fits The Brain Layer

Pi's coding-agent package is an embeddable TypeScript agent runtime with:

- SDK session creation and event streaming
- custom system prompts
- custom tool registration
- extension hooks
- persistent or in-memory session management
- JSON-RPC mode for process integration

That makes it a good orchestration brain for research plans, source triage, follow-up decisions, citation checking, and report writing.

But pi should not be the crawler itself. The crawler must be deterministic, rate-limited, observable, and policy-aware. Pi should choose between tools such as:

- `search_web`
- `map_site`
- `fetch_url`
- `render_url`
- `extract_content`
- `score_source`
- `follow_links`
- `write_cited_report`

The agent brain should see evidence and tool results. It should not get general unrestricted filesystem/shell/browser authority in production.

## Why Playwright Should Be The Browser Layer

Playwright is the right default browser primitive because it is:

- lower-level and deterministic
- actively maintained
- supports Chromium, Firefox, and WebKit
- usable from Python, TypeScript, Java, and C#
- capable of browser contexts, screenshots, network capture, and traces
- easier to wrap in queues, timeouts, pools, and observability

For SuperScraper, Playwright should be a fallback renderer:

1. Try HTTP fetch first.
2. Extract with metadata/readability/trafilatura.
3. If quality is low, render with Playwright.
4. Capture DOM snapshot, text, screenshot, network summary, and classified failure.
5. Feed extracted evidence back to pi.

Do not run every page through Playwright. Browser rendering is expensive and will destroy unit economics at scale.

## Where Browser Use Helps

Browser Use is useful when the task is closer to "operate a website like a person" than "extract a page":

- multi-step form workflows
- sites where a user owns an authenticated session
- ad hoc exploratory browsing
- tasks needing LLM-guided interaction with dynamic UI
- one-off human-assistant automations

Browser Use has nice agent features:

- agent task API
- custom tools
- structured output
- step/action history
- screenshots
- allowed/prohibited domains
- browser settings and profiles

However, it should not be the main production crawler:

- It is agentic and less deterministic than a direct fetch/render pipeline.
- It adds LLM cost and latency to things that should be simple code paths.
- Its lower-level Actor docs say the API is CDP-based and only Playwright-like, not Playwright.
- Its own production messaging pushes managed cloud for scaling, stealth, proxy rotation, and CAPTCHA handling, which is not the product stance SuperScraper should build around.

Use Browser Use as an optional `interactive_browser_task` tool with strict limits:

- allowlisted domains
- max steps
- max duration
- no CAPTCHA solving path
- no payment/checkout path
- no credential handling unless explicitly customer-owned
- full action trace saved

## Proposed Architecture

```mermaid
flowchart LR
  Client["Client API"]
  API["SuperScraper API"]
  Pi["Pi Research Brain"]
  Recorder["Workflow Recorder"]
  Recipes["Recorded Recipes"]
  RecipeRunner["Recipe Runner"]
  Queue["Job Queue"]
  Search["Search / Sitemap / RSS"]
  Fetch["HTTP Fetcher"]
  Render["Playwright Renderer"]
  Extract["Extractor"]
  BrowserUse["Browser Use Adapter"]
  Store["Evidence Store"]
  Report["Cited Report"]

  Client --> API
  API --> Pi
  API --> Recorder
  Recorder --> Recipes
  Pi --> Search
  Pi --> Queue
  Queue --> RecipeRunner
  Recipes --> RecipeRunner
  RecipeRunner --> Render
  RecipeRunner --> Extract
  Queue --> Fetch
  Fetch --> Extract
  Extract --> Store
  Queue --> Render
  Render --> Extract
  Pi -. optional .-> BrowserUse
  BrowserUse --> Store
  Store --> Pi
  Pi --> Report
```

## Concrete Tool Contract For Pi

Pi should receive a constrained tool registry:

```ts
type ResearchTools = {
  search_web(query, options): SearchResult[];
  map_site(rootUrl, options): UrlCandidate[];
  fetch_url(url, options): FetchArtifact;
  render_url(url, options): RenderArtifact;
  extract_content(artifactId, options): ExtractionResult;
  score_sources(results, rubric): ScoredSource[];
  write_cited_report(question, evidenceIds): ResearchReport;
};
```

Production pi session settings should:

- disable general write/edit/bash tools by default
- use custom system prompts focused on evidence, citation discipline, and policy limits
- preserve session history for auditability
- stream events into job logs
- store every tool input/output as evidence

## Decision Matrix

| Layer | Pi Coding Agent | Playwright | Browser Use |
| --- | --- | --- | --- |
| Research planning | Strong | No | Medium |
| Deterministic page rendering | No | Strong | Medium |
| Bulk crawling | No | Medium as fallback | Weak |
| Multi-step website operation | Medium with tools | Medium manual code | Strong |
| Production observability | Buildable via SDK/events | Strong traces/HAR/screenshots | Medium history/screenshot logs |
| Cost control | Good if tool-first | Good if fallback-only | Risky if every page uses LLM steps |
| Compliance controls | Good with custom tools | Good with scheduler wrapper | Good only if tightly configured |
| Recommended role | Brain | Browser engine | Optional specialist |

## MVP Recommendation

Build this order:

1. Pi SDK service with custom tools only.
2. HTTP fetcher and extraction pipeline.
3. Playwright renderer fallback.
4. Recorded workflow scraper lane.
5. Search/site-map/RSS discovery.
6. Cited research agent loop.
7. Browser Use adapter only after the deterministic path works.

## Non-Negotiables

- No promise to scrape every website.
- No CAPTCHA bypass as a product feature.
- No stealth/proxy rotation as the core architecture.
- No direct Google SERP scraping as the discovery layer.
- Every claim in a research report must point to stored evidence.
- Every failed source must have a machine-readable reason.

## Additional Bot-Resilience Capabilities

These additions improve coverage and reliability without turning the product into an anti-bot bypass system.

### 1. Source Acquisition Ladder

Before touching browser rendering, try the cheapest and most legitimate source path:

1. Customer-provided API credentials or official API.
2. Public feed: RSS, Atom, JSON feed.
3. Sitemap and sitemap index.
4. Static HTTP page fetch.
5. Search API result plus extraction.
6. Playwright render fallback.
7. Browser Use interactive adapter only for explicitly allowed workflows.

Each result should record which acquisition path succeeded. This creates explainability and lets the scheduler prefer high-trust paths later.

### 2. Per-Origin Crawl Governor

Add an origin profile for every domain:

- allowed/disallowed robots state
- crawl delay and observed safe request rate
- error rate by status code
- last successful fetch mode
- rendering required or not
- content volatility score
- average response size and latency
- circuit breaker state

The scheduler should use this profile to decide concurrency, retry timing, cache TTL, and whether to skip browser rendering.

### 3. Failure Taxonomy

Do not store failures as generic errors. Classify them:

- `robots_disallowed`
- `dns_failed`
- `tls_failed`
- `timeout`
- `http_401_auth_required`
- `http_403_forbidden`
- `http_404_not_found`
- `http_410_gone`
- `http_429_rate_limited`
- `http_5xx_origin_error`
- `captcha_or_challenge`
- `paywall_or_subscription`
- `empty_or_boilerplate`
- `render_crashed`
- `unsupported_content_type`
- `policy_denied`

This prevents the agent from retrying impossible cases and gives customers useful diagnostics.

### 4. Extraction Confidence Scoring

Every extraction should produce a confidence score based on:

- title found
- canonical URL found
- main text length
- text-to-boilerplate ratio
- paragraph density
- duplicate-line ratio
- publish date confidence
- author/source confidence
- language detection confidence
- structured metadata agreement
- screenshot/DOM mismatch signal

Low confidence should trigger the next acquisition step. Very low confidence should return a classified failure instead of hallucinated content.

### 5. Evidence Replay

Store enough evidence to reproduce a result:

- normalized URL
- final URL
- request headers used
- response headers
- status code
- content hash
- raw HTML/object artifact ID
- extracted text/markdown artifact ID
- extraction algorithm version
- fetch/render timestamp
- browser trace/HAR/screenshot when rendered

This makes customer disputes, citation checks, and regression testing possible.

### 6. Adaptive Rendering Budget

Browser rendering should have budgets:

- per-customer browser minutes
- per-domain browser minutes
- max pages rendered per job
- max memory per browser worker
- max tabs per worker
- max total render time per URL

Rendering is useful but expensive. The system should spend it only when extraction quality justifies it.

### 7. Link Frontier Ranking

For crawling, rank candidate links before fetching:

- same-domain priority
- sitemap priority
- URL path similarity to target topic
- anchor text relevance
- freshness hints
- canonical/document pages over tag/search/calendar pages
- avoid traps: infinite calendars, faceted search, sort parameters, session IDs

This improves coverage while reducing useless crawl volume.

### 8. Trap And Loop Detection

Detect and suppress:

- calendar loops
- faceted ecommerce URL explosions
- repeated query-parameter permutations
- duplicate canonical pages
- near-duplicate content hashes
- infinite scroll pages without new semantic content
- login/logout/cart/account URLs
- generated search result pages

Without this, autonomous crawling spends most of its budget on junk.

### 9. Content-Type Specialization

Handle common content types with dedicated extractors:

- HTML article/docs pages
- PDF
- DOCX
- CSV/TSV
- JSON/JSON-LD
- XML feeds
- GitHub/Markdown pages
- ecommerce product pages
- tables and specification pages

Do not force everything through one text extractor.

### 10. Domain Recipes

Allow safe, transparent, versioned recipes for domains or platform families:

- docs sites: Docusaurus, MkDocs, ReadMe, GitBook
- ecommerce: Shopify, WooCommerce
- news/blogs: WordPress, Ghost, Medium-like pages
- forums: Discourse, phpBB
- repos: GitHub/GitLab

Recipes should define URL discovery, extraction hints, deny patterns, and expected metadata. They should not include stealth or bypass behavior.

### 11. Research Claim Verifier

After pi writes a report, run a second pass:

- split report into factual claims
- map every claim to one or more evidence spans
- reject claims with no support
- flag weak, stale, or conflicting evidence
- require citation granularity at paragraph or sentence level

This is how the product beats shallow search APIs: not by fetching more pages, but by proving the answer.

### 12. Crawl Evaluation Harness

Maintain a benchmark suite:

- 100 static pages
- 100 JavaScript-heavy pages
- 50 docs sites
- 50 ecommerce/product pages
- 50 PDFs
- 50 blocked/auth/paywall/CAPTCHA examples
- 50 pathological crawl traps

Track:

- extraction success rate
- extraction confidence calibration
- median latency
- browser fallback rate
- cost per successful page
- failure-classification accuracy
- citation support accuracy

Resilience should be measured continuously, not guessed.

## Cache-First Watch Model Inspired By changedetection.io

Yes: SuperScraper should borrow the best part of `changedetection.io`: treat every successfully fetched/extracted URL as a durable watched resource with snapshots, diffs, schedules, and processor-specific configuration. The difference is that SuperScraper should cache not only page text, but also extraction artifacts, source scores, evidence spans, and research answers.

### Why This Matters

Pi should be the expensive reasoning layer, not the first thing invoked. The default request path should be:

1. Normalize the URL or research query.
2. Look for a fresh cache hit.
3. If fresh, return cached extracted content/evidence without Pi.
4. If stale, re-fetch/re-render using the previous successful mode.
5. Diff against the last canonical snapshot.
6. If unchanged, update freshness metadata and return cached extraction/report.
7. If changed, re-run only the minimum necessary processors.
8. Invoke Pi only when source selection, interpretation, conflict resolution, or report synthesis is actually needed.

This gives the product the same operational advantage as a monitor: once a source works, it becomes cheaper and more reliable every time after that.

### Core Database Tables

Suggested first schema:

```text
sources
  id
  normalized_url
  canonical_url
  origin
  source_type
  robots_policy
  preferred_fetch_mode
  last_success_at
  last_failure_at
  failure_class
  volatility_score
  default_ttl_seconds

source_snapshots
  id
  source_id
  fetched_at
  fetch_mode
  http_status
  content_hash
  simhash
  raw_artifact_id
  text_artifact_id
  markdown_artifact_id
  screenshot_artifact_id
  har_artifact_id
  extractor_version
  extraction_confidence

source_diffs
  id
  source_id
  from_snapshot_id
  to_snapshot_id
  diff_type
  added_text
  removed_text
  changed_score
  semantic_changed_score

research_cache
  id
  query_fingerprint
  normalized_question
  answer_artifact_id
  evidence_snapshot_ids
  source_set_hash
  model_id
  prompt_version
  created_at
  expires_at

pi_runs
  id
  reason
  query_fingerprint
  input_snapshot_ids
  output_artifact_id
  cost
  duration_ms
```

### Cache Keys

Use multiple cache keys, not one:

- `url_cache_key`: normalized URL plus content-affecting request options.
- `content_hash`: exact body hash after canonical cleanup.
- `semantic_hash`: near-duplicate hash for pages with timestamps/noise.
- `extractor_key`: extractor version plus extraction options.
- `query_fingerprint`: normalized research question plus required filters.
- `source_set_hash`: sorted evidence snapshot IDs used in a report.

This lets the system answer: "Have I seen this URL?", "Has the content changed?", "Would extraction output change?", and "Can this exact research answer be reused?"

### Freshness Policy

Every source needs a TTL policy:

- highly volatile pages: minutes to hours
- news: hours
- docs: daily or weekly
- static PDFs: long TTL, revalidate with ETag/Last-Modified
- customer-pinned evidence: immutable snapshot unless manually refreshed

Use conditional requests when possible:

- `ETag`
- `Last-Modified`
- `If-None-Match`
- `If-Modified-Since`

A `304 Not Modified` should refresh the cache metadata without re-running extraction or Pi.

### Pi Invocation Rules

Invoke Pi only when:

- no cached answer exists
- cached answer is expired
- relevant source snapshots changed semantically
- the user asks for synthesis across multiple sources
- sources conflict and need reasoning
- citation support needs validation
- a new research plan is required

Do not invoke Pi for:

- exact URL cache hits
- unchanged pages
- simple extraction requests
- repeated report requests with the same source set and unexpired TTL
- refresh jobs where hashes did not change

### Changedetection-Style Watches For SuperScraper

Expose a watch API:

```http
POST /watches
{
  "url": "https://example.com/pricing",
  "schedule": "hourly",
  "extractor": "auto",
  "semantic_diff": true,
  "notify_on": ["meaningful_change", "failure_recovered"]
}
```

Watch output should include:

- latest snapshot
- previous snapshot
- text diff
- semantic diff summary
- extraction confidence trend
- failure history
- last successful fetch mode
- whether Pi was invoked and why

### Processor Plugin Pattern

Borrow changedetection.io's processor idea, but make processors first-class typed modules:

- `article_text`
- `json_api`
- `json_ld`
- `product_price`
- `restock`
- `docs_page`
- `pdf_text`
- `table_extract`
- `job_posting`
- `research_source_score`

Each processor should declare:

- accepted content types
- input artifact requirements
- output schema
- cache key fields
- invalidation rules
- confidence scoring logic

### Result

With this model, Pi becomes a cache miss and changed-content interpreter. The crawler becomes a durable knowledge acquisition system:

- fetch once
- extract once
- snapshot forever
- diff cheaply
- reason only when needed

## Recorded Workflow Scraper Mode

`jakkzz/test-cases-automation` has the exact interaction pattern SuperScraper should reuse: the backend owns a Playwright browser session, the frontend shows the current headless/headed browser state as a live screenshot, the user clicks the screenshot, the backend maps screen coordinates to a DOM element and selector, and saved steps can be replayed later with screenshots and extracted variables.

For SuperScraper, this becomes the second scraping mode:

1. `autonomous_research`: Pi plans, searches, fetches, renders, and synthesizes through constrained tools.
2. `recorded_workflow`: a human records a deterministic browser recipe once, then SuperScraper replays it cheaply and repeatedly without Pi.

### What To Borrow

From the previous project:

- persistent Playwright browser sessions with configurable `headless`
- frontend live viewer fed by base64 screenshots
- click coordinates stored as viewport percentages
- backend element picking via `document.elementFromPoint`
- selector fallback lists for each recorded action
- macro steps with actions such as `click`, `fill`, `hover`, `extract_value`, and `assert_text`
- SSE replay stream that emits per-step status, screenshot, current URL, elements, and extracted values
- global variables passed between steps
- per-step screenshots and video artifacts for debugging
- cumulative element cache after page changes
- URL-scoped login macros for customer-owned authenticated workflows

### How To Adapt It For Scraping

Rename the testing concepts into scraper concepts:

| Test automation concept | SuperScraper concept |
| --- | --- |
| Macro | Scraping recipe |
| Test step | Browser action step |
| Scenario | Extraction workflow |
| Global variable | Extracted field / workflow variable |
| Assertion | Guard condition |
| Execution report | Extraction run report |
| Login macro | Auth recipe |
| Element cache | Site interaction map |

Recorded recipe shape:

```json
{
  "id": "recipe_vendor_prices",
  "name": "Vendor Price Table",
  "target_url_pattern": "https://portal.example.com/vendors/*",
  "requires_auth_recipe": true,
  "steps": [
    {
      "action": "click",
      "selectors": ["#menu-reports", "get_by_text:Reports"],
      "label": "Reports"
    },
    {
      "action": "fill",
      "selectors": ["input[name='search']"],
      "value": "{{vendor_name}}",
      "label": "Search"
    },
    {
      "action": "extract_table",
      "selectors": ["#price-table"],
      "value": "prices",
      "schema": {
        "columns": ["sku", "name", "price", "currency"]
      }
    }
  ]
}
```

### New Scraping Actions

Keep the previous actions, but add extraction-native actions:

- `extract_text`
- `extract_value`
- `extract_table`
- `extract_list`
- `extract_links`
- `extract_attribute`
- `download_file`
- `wait_for_url`
- `wait_for_selector`
- `assert_text`
- `assert_count`
- `snapshot_page`

These actions should produce typed artifacts, not only test pass/fail output.

### Runtime Flow

```mermaid
flowchart LR
  User["User"]
  Studio["Recording Studio"]
  Session["Playwright Session"]
  Picker["Element Picker"]
  Recipe["Scraping Recipe"]
  Runner["Recipe Runner"]
  Cache["Snapshot Cache"]
  Output["Structured Extraction"]

  User --> Studio
  Studio --> Session
  Session --> Picker
  Picker --> Recipe
  Recipe --> Runner
  Runner --> Session
  Runner --> Cache
  Runner --> Output
```

### Cache Rules

Recorded recipes should integrate with the cache-first model:

- If a recipe succeeded before and the source snapshot is fresh, return cached output.
- If a recipe succeeded before but is stale, replay the recipe with the last successful selectors.
- If the content hash is unchanged after replay, reuse previous typed extraction output.
- If selectors fail, try selector fallbacks and element-cache healing before invoking Pi.
- Invoke Pi only if the user asks to generate or repair a recipe, or to synthesize across recipe outputs.

### When To Use Each Mode

Use autonomous Pi mode for:

- broad research questions
- unknown websites
- source discovery
- multi-source synthesis
- conflict resolution
- cited report generation

Use recorded workflow mode for:

- customer portals
- authenticated workflows
- repetitive extraction from the same app
- pages that require UI steps before data appears
- sites where the user knows the path better than the agent
- high-value workflows that must be deterministic and auditable

Use simple fetch/extract mode for:

- public static pages
- docs
- news articles
- PDFs
- feeds
- pages where browser automation is unnecessary

### Product UI

Add `/record` or `/studio` as a first-class SuperScraper surface:

- left: live browser screenshot
- top: URL bar, headless/headed toggle, auth recipe toggle
- right: recorded steps, extracted variables, element cache, generated code
- bottom: run log with per-step screenshots and typed output preview

The previous project polls screenshots. For MVP that is acceptable. Later, switch to WebSocket or MJPEG-style streaming if polling becomes expensive.

### Important Boundary

Recorded workflow mode is not anti-bot bypass. It is a user-taught deterministic recipe for sites the user is allowed to access. It should still honor domain policy, customer authorization, rate limits, and audit logs.
