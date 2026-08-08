# SuperScraper Implementation Plan

## Product Goal

Build an autonomous web research and extraction service that combines:

- Tavily-style search and retrieval API
- Trafilatura-style clean article/content extraction
- Deep Research-style multi-step browsing, source comparison, and cited synthesis

The service should be reliable against messy websites, dynamic rendering, redirects, partial failures, and rate limits. It should not rely on bypassing access controls, CAPTCHAs, paywalls, login walls, or explicit anti-bot protections.

## Core Principle: Bot-Respectful, Not Bot-Evasive

"Bot-proof" should mean production-grade and hard to break, not stealthy abuse. The durable strategy is:

- Respect `robots.txt`, terms, authentication boundaries, and site rate limits.
- Prefer official APIs, feeds, sitemaps, and structured metadata before browser scraping.
- Identify the crawler with a clear user agent and contact page.
- Cache aggressively so the same customer query does not hammer the same origin.
- Use per-origin politeness budgets, retries, circuit breakers, and crawl queues.
- Escalate blocked sources as "unavailable / permission required" instead of trying to defeat protections.

This makes the service sellable to serious users. Anti-bot evasion creates reliability, legal, and account-risk debt.

## MVP Scope

### 1. URL Fetch And Extraction API

Endpoint shape:

```http
POST /extract
{
  "url": "https://example.com/article",
  "mode": "auto|html|browser",
  "include_markdown": true,
  "include_screenshot": false
}
```

Response shape:

```json
{
  "url": "https://example.com/article",
  "final_url": "https://example.com/article",
  "status": "ok",
  "title": "Page title",
  "byline": "Author",
  "published_at": "2026-05-20T00:00:00Z",
  "text": "Clean extracted text...",
  "markdown": "# Clean extracted markdown...",
  "links": [],
  "metadata": {},
  "evidence": {
    "fetch_mode": "html",
    "http_status": 200,
    "content_hash": "sha256:...",
    "fetched_at": "2026-05-20T14:30:00Z"
  }
}
```

Extraction ladder:

1. Direct HTTP fetch.
2. Structured metadata extraction: JSON-LD, OpenGraph, meta tags, canonical URL.
3. Readability/trafilatura-like extraction.
4. Browser render fallback for JavaScript-heavy pages.
5. Screenshot or DOM snapshot only when text extraction is weak.

### 2. Search And Crawl API

Endpoint shape:

```http
POST /search
{
  "query": "market size of robotic lawn mowers Thailand",
  "max_results": 10,
  "freshness": "day|week|month|year|any",
  "domains": ["example.com"],
  "exclude_domains": []
}
```

Search sources:

- Search API provider for web discovery where licensed.
- Sitemaps and RSS feeds for domain-scoped discovery.
- Customer-provided seed URLs.
- Existing crawl cache.

Avoid building the first MVP around scraping Google search result pages directly. Use a legitimate search API or a licensed index; otherwise the product becomes fragile before the crawler even starts.

### 3. Autonomous Research Agent

Endpoint shape:

```http
POST /research
{
  "question": "Who are the top suppliers for X in Thailand?",
  "depth": "quick|standard|deep",
  "max_sources": 20,
  "required_citations": true
}
```

Research loop:

1. Plan query variants.
2. Search for candidate sources.
3. Fetch and extract pages.
4. Score source quality, freshness, authority, and duplication.
5. Follow relevant links within crawl budget.
6. Produce cited notes and final synthesis.
7. Return both answer and evidence bundle.

The research agent should never hide uncertainty. It should label conflicts, stale sources, inaccessible pages, and weak evidence.

### 4. Recorded Workflow Scraper API

This is the human-taught alternative to autonomous Pi research. A user opens a live browser studio, records the steps needed to expose data, marks extraction fields, then saves the result as a reusable scraping recipe.

Endpoint shape:

```http
POST /recipes
{
  "name": "Vendor price table",
  "target_url_pattern": "https://portal.example.com/vendors/*",
  "requires_auth_recipe": true,
  "steps": [
    {"action": "click", "selectors": ["#menu-reports"], "label": "Reports"},
    {"action": "fill", "selectors": ["input[name='search']"], "value": "{{vendor_name}}"},
    {"action": "extract_table", "selectors": ["#price-table"], "value": "prices"}
  ]
}
```

Run shape:

```http
POST /recipes/{recipe_id}/runs
{
  "url": "https://portal.example.com/vendors/acme",
  "variables": {
    "vendor_name": "ACME"
  },
  "headless": true
}
```

Recorded workflow mode should return structured extraction output, screenshots, per-step status, and cache metadata. It should not invoke Pi unless recipe generation, repair, or cross-source synthesis is requested.

## System Architecture

```mermaid
flowchart LR
  API["Public API"]
  Queue["Crawl Queue"]
  Scheduler["Per-Origin Scheduler"]
  Fetcher["HTTP Fetch Workers"]
  Browser["Browser Render Workers"]
  Studio["Recording Studio"]
  Recipes["Recorded Recipes"]
  Runner["Recipe Runner"]
  Extractor["Extraction Pipeline"]
  Store["Content Store"]
  Index["Search / Vector Index"]
  Agent["Research Agent"]
  Policy["Robots + Policy Engine"]

  API --> Agent
  API --> Queue
  API --> Studio
  Studio --> Recipes
  Recipes --> Runner
  Runner --> Browser
  Runner --> Extractor
  Agent --> Queue
  Queue --> Scheduler
  Scheduler --> Policy
  Policy --> Fetcher
  Policy --> Browser
  Fetcher --> Extractor
  Browser --> Extractor
  Extractor --> Store
  Store --> Index
  Index --> Agent
```

Recommended service boundaries:

- `api`: auth, billing, request validation, job creation.
- `scheduler`: per-domain politeness, dedupe, retry, crawl budget.
- `fetcher`: direct HTTP fetch, headers, redirects, decompression.
- `renderer`: Playwright/browser fallback for pages that need JavaScript.
- `recording-studio`: live browser screenshot viewer, element picker, and recipe editor.
- `recipe-runner`: deterministic Playwright replay for saved scraping recipes.
- `extractor`: content cleaning, metadata parsing, markdown conversion.
- `research-agent`: query planning, source ranking, synthesis, citations.
- `storage`: raw HTML, text, markdown, screenshots, content hashes.

## Bot-Proofing Checklist

### Reliability

- Per-origin queues with concurrency limits.
- Global job timeout and per-stage timeout.
- Retry only on transient failures.
- Circuit-break origins after repeated 403, 429, 5xx, or CAPTCHA-like responses.
- Cache by normalized URL and content hash.
- Keep raw HTML snapshots for reproducibility.
- Make browser rendering an expensive fallback, not the default path.

### Compliance

- Parse and enforce `robots.txt`.
- Support customer allowlists and denylists.
- Publish crawler identity and contact email.
- Store source URL, fetched timestamp, and policy decision with every result.
- Add takedown/delete workflows.
- Do not scrape logged-in content unless the customer owns the account and grants explicit credentials.

### Extraction Quality

- Compare multiple extractors and choose by quality score.
- Detect boilerplate, navigation, cookie banners, duplicate text, and empty pages.
- Preserve citations at paragraph or sentence level.
- Track language, publish date, author, canonical URL, and source domain.
- Use screenshots only as evidence, not as the primary extraction path.

### Research Quality

- Require source diversity.
- Penalize copied syndicated content.
- Prefer primary sources over summaries.
- Surface disagreements instead of flattening them.
- Return evidence with every claim.

## What Not To Build

- No CAPTCHA solving as a normal path.
- No stealth fingerprint rotation as the core reliability strategy.
- No scraping search engine result pages as the primary search index.
- No "all websites always work" promise.
- No hidden browser automation that ignores robots or access controls.

The product should promise "high-coverage, policy-aware extraction with transparent failures," not magical access to every page on the internet.

## Build Phases

### Phase 1: Extraction Core

- Build `/extract` for direct HTTP URLs.
- Add metadata extraction and readability cleanup.
- Store raw HTML, clean text, markdown, and evidence.
- Add regression fixtures for 20 representative pages.

Exit criteria:

- Clean extraction works for static news, blogs, docs, ecommerce pages, PDFs if in scope, and bad HTML.
- Every result includes evidence and a reproducible content hash.

### Phase 2: Browser Fallback

- Add Playwright renderer workers.
- Trigger rendering only when direct extraction quality is low.
- Capture final DOM, network status, title, screenshot, and render errors.

Exit criteria:

- JavaScript-heavy pages extract when allowed.
- Browser failures are classified, not hidden.

### Phase 3: Search And Crawl

- Add `/search` using a licensed search API or customer seed URLs.
- Add sitemaps and RSS discovery.
- Add per-origin scheduler and robots enforcement.

Exit criteria:

- Domain crawls stay within configured budgets.
- Repeated jobs reuse cache instead of refetching everything.

### Phase 4: Recorded Workflow Scraper

- Add `/studio` or `/record` with a live Playwright screenshot viewer.
- Add session APIs for start, screenshot, identify, click, fill, extract, and replay.
- Save recorded steps as scraping recipes with selector fallbacks and extraction schemas.
- Add recipe runner with per-step screenshots, typed outputs, and cache integration.

Exit criteria:

- A user can record a workflow against a JavaScript-heavy site, save it, replay it headless, and get structured extraction output without Pi.
- Failed selectors produce actionable step-level diagnostics and screenshots.

### Phase 5: Research Agent

- Add `/research` with query planning, source scoring, crawl expansion, and cited synthesis.
- Add source-quality scoring and conflict detection.

Exit criteria:

- Research answers include citations, confidence, source list, and unresolved gaps.

### Phase 6: Production Hardening

- Add API keys, quotas, billing events, observability, admin dashboard, and takedown workflows.
- Add customer-visible job logs and extraction diagnostics.

Exit criteria:

- Operators can explain why a page succeeded, failed, was skipped, or was blocked.

## First Technical Stack

Use boring infrastructure first:

- API: FastAPI or TypeScript service
- Queue: Redis Queue, Celery, BullMQ, or Temporal if workflows get complex
- Browser: Playwright workers
- Extraction: trafilatura/readability-style pipeline plus custom scoring
- Storage: Postgres for jobs and metadata, object storage for raw artifacts
- Search: licensed search API first, then optional internal index
- Index: Postgres full-text initially; vector index only for research ranking if needed

## Acceptance Tests

- Static article extraction returns title, text, metadata, and markdown.
- JavaScript page falls back to browser render and records that mode.
- `robots.txt` disallow blocks a fetch before network crawling.
- 429 responses reduce per-origin concurrency.
- Duplicate URLs dedupe into one content record.
- Research answer cites every factual claim.
- Blocked/CAPTCHA/paywall pages return classified failures.
- Cache hit does not re-fetch within TTL.

## Product Positioning

Position the service as:

> Policy-aware autonomous web research and extraction for teams that need cited, reproducible source evidence.

Do not position it as:

> Scrape anything, bypass any website, never get blocked.

The second promise attracts abuse and makes the infrastructure brittle. The first promise can become a reliable product.
