# SuperScraper

Evidence-first web extraction. Every fetch is stored as a full, hashed snapshot, so any value you
extract can be traced back to the exact bytes it came from.

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

---

## Why

Most scrapers return a value and throw the page away. When the number turns out to be wrong — or
the site changes and nobody notices — there's nothing left to check against.

SuperScraper keeps the evidence. Each run persists the raw HTML, the cleaned text, a markdown
rendering, the response headers, the status code, the final URL after redirects, and a content
hash. Extraction runs against that stored snapshot rather than against the live web, which means
results are reproducible, changes are detectable, and a bad extraction can be diagnosed instead of
guessed at.

It also **respects `robots.txt`** before fetching, using Python's `RobotFileParser`.

---

## What it does

**Snapshot and hash** — fetch a URL once, store everything: raw HTML, clean text, markdown,
headers, links, tabular rows, status, redirect chain, and a SHA content hash.

**Recipes** — named, versioned extraction pipelines built from ordered steps. Recipes are stored
in Postgres and **replayable**, so you can re-run an extraction against an old snapshot after
changing the logic and compare results.

**Run console** — every execution recorded with its inputs, outputs, timing and failures. Failed
runs get their own view rather than disappearing into logs.

**Evidence index** — browse stored snapshots by URL, status, content type, hash, link count, row
count and payload size. This is the audit trail.

**Source and watch tracking** — group snapshots by domain, and track which targets you're
monitoring over time.

---

## Stack

| Layer | |
|---|---|
| Frontend | Next.js, Tailwind, shadcn-style local components |
| Backend | FastAPI, httpx, BeautifulSoup |
| Storage | PostgreSQL (JSONB-heavy schema) |
| Queue/cache | Redis |
| Runtime | Docker Compose |

~1,200 lines of Python, ~2,400 lines of TypeScript.

---

## Run it

```bash
cp .env.example .env
docker compose up --build
```

| | |
|---|---|
| Frontend | http://localhost:3000 |
| Backend | http://localhost:8000 |
| API docs | http://localhost:8000/docs |

Postgres and Redis stay internal to the Compose network by default, so nothing collides with a
local database you already run.

### Local development

```bash
# frontend
cd frontend && npm install && npm run dev

# backend
cd backend
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload
```

---

## API

| Method | Path | |
|---|---|---|
| `POST` | `/api/runs` | execute an extraction run |
| `GET` | `/api/runs`, `/api/runs/latest`, `/api/runs/{id}` | run history and detail |
| `GET` `POST` `PUT` | `/api/recipes`, `/api/recipes/{id}` | manage extraction recipes |
| `POST` | `/api/recipes/{id}/replay` | re-run a recipe against stored snapshots |
| `GET` | `/api/evidence` | snapshot index — the audit trail |
| `GET` | `/api/sources`, `/api/watches`, `/api/research` | aggregate views |
| `GET` | `/api/failures` | failed runs |
| `GET` | `/health` | liveness |

Full schema at `/docs`.

---

## Schema

Four tables: `snapshots` (the evidence), `runs` (execution history), `recipes` and `recipe_steps`
(extraction logic). Snapshots use JSONB for headers, links and extracted rows, so the shape can
vary per site without migrations.

---

## Configuration

All configuration is environment-based — see [`.env.example`](.env.example). Nothing
machine-specific is compiled in.

---

## Scope and etiquette

This is a research and monitoring tool. It checks `robots.txt`, fetches politely, and stores what
it retrieves so you don't need to re-fetch to re-analyze. Respect the terms of the sites you point
it at.

## License

[MIT](LICENSE)
