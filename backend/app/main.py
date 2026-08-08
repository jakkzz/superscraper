from __future__ import annotations

import time
from datetime import UTC, datetime
from typing import Any
from uuid import UUID

import httpx
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from psycopg.types.json import Jsonb

from app.config import get_settings
from app.db import connect, init_db, many, one
from app.extractor import ExtractedPage, build_dom_outline, check_robots, fetch_and_extract, normalize_target

settings = get_settings()

app = FastAPI(title=settings.app_name)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class RunOptions(BaseModel):
    markdown: bool = True
    screenshots: bool = False
    force_refresh: bool = False
    strict_robots: bool = True


class RunRequest(BaseModel):
    target: str = Field(min_length=1)
    mode: str = "auto"
    options: RunOptions = Field(default_factory=RunOptions)


class RecipeStepIn(BaseModel):
    position: int
    action: str
    selector: str = ""
    attribute: str = ""
    output_key: str = ""
    required: bool = True
    status: str = "pending"
    duration_ms: int | None = None
    value_preview: str = ""


class RecipeRequest(BaseModel):
    name: str = Field(min_length=1)
    url: str = Field(min_length=1)
    status: list[str] = Field(default_factory=list)
    steps: list[RecipeStepIn] = Field(default_factory=list)


@app.on_event("startup")
def startup() -> None:
    init_db()


@app.get("/health")
def health() -> dict[str, Any]:
    database = "ok"
    try:
        one("SELECT 1 AS ok")
    except Exception as exc:  # pragma: no cover - health endpoint should report dependency failures.
        database = f"error:{exc.__class__.__name__}"
    return {
        "status": "ok" if database == "ok" else "degraded",
        "service": settings.app_name,
        "environment": settings.app_env,
        "database": database,
    }


@app.post("/api/runs")
async def create_run(request: RunRequest) -> dict[str, Any]:
    return await _execute_run(request)


@app.get("/api/runs/latest")
def latest_run() -> dict[str, Any] | None:
    row = one("SELECT * FROM runs ORDER BY created_at DESC LIMIT 1")
    return _run_payload(row) if row else None


@app.get("/api/runs")
def list_runs() -> list[dict[str, Any]]:
    rows = many("SELECT * FROM runs ORDER BY created_at DESC LIMIT 50")
    return [_run_summary(row) for row in rows]


@app.get("/api/runs/{run_id}")
def get_run(run_id: UUID) -> dict[str, Any]:
    row = one("SELECT * FROM runs WHERE id = %s", (run_id,))
    if not row:
        raise HTTPException(status_code=404, detail="Run not found.")
    return _run_payload(row)


@app.get("/api/recipes/active")
def active_recipe() -> dict[str, Any] | None:
    recipe = one("SELECT * FROM recipes ORDER BY updated_at DESC LIMIT 1")
    return _recipe_payload(recipe) if recipe else None


@app.get("/api/recipes")
def list_recipes() -> list[dict[str, Any]]:
    recipes = many("SELECT * FROM recipes ORDER BY updated_at DESC LIMIT 50")
    return [_recipe_payload(recipe) for recipe in recipes]


@app.get("/api/sources")
def list_sources() -> list[dict[str, Any]]:
    rows = many(
        """
        SELECT DISTINCT ON (r.normalized_url)
            r.normalized_url,
            r.target,
            r.status AS latest_status,
            r.error AS latest_error,
            r.created_at AS last_run_at,
            r.metadata AS latest_metadata,
            s.id AS snapshot_id,
            s.final_url,
            s.status_code,
            s.content_type,
            s.content_hash,
            s.title,
            s.created_at AS snapshot_time,
            jsonb_array_length(COALESCE(s.links, '[]'::jsonb)) AS link_count,
            jsonb_array_length(COALESCE(s.rows, '[]'::jsonb)) AS row_count,
            (SELECT count(*) FROM runs r2 WHERE r2.normalized_url = r.normalized_url) AS run_count,
            (SELECT count(*) FROM snapshots s2 WHERE s2.url = r.normalized_url) AS snapshot_count
        FROM runs r
        LEFT JOIN snapshots s ON s.id = r.snapshot_id
        ORDER BY r.normalized_url, r.created_at DESC
        LIMIT 100
        """
    )
    return [
        {
            "url": row["normalized_url"],
            "target": row["target"],
            "final_url": row["final_url"],
            "title": row["title"] or row["normalized_url"],
            "latest_status": row["latest_status"],
            "latest_error": row["latest_error"],
            "last_run_at": row["last_run_at"],
            "cache_status": (row["latest_metadata"] or {}).get("cache_status"),
            "robots_policy": (row["latest_metadata"] or {}).get("robots_policy"),
            "status_code": row["status_code"],
            "content_type": row["content_type"],
            "content_hash": row["content_hash"],
            "snapshot_id": row["snapshot_id"],
            "snapshot_time": row["snapshot_time"],
            "link_count": row["link_count"] or 0,
            "row_count": row["row_count"] or 0,
            "run_count": row["run_count"],
            "snapshot_count": row["snapshot_count"],
        }
        for row in rows
    ]


@app.get("/api/watches")
def list_watches() -> list[dict[str, Any]]:
    recipes = many("SELECT * FROM recipes ORDER BY updated_at DESC LIMIT 100")
    watches: list[dict[str, Any]] = []
    for recipe in recipes:
        latest = one("SELECT * FROM runs WHERE normalized_url = %s ORDER BY created_at DESC LIMIT 1", (recipe["url"],))
        step_counts = one(
            """
            SELECT
                count(*) AS total,
                count(*) FILTER (WHERE status = 'success') AS success,
                count(*) FILTER (WHERE required AND status NOT IN ('success', 'skipped')) AS required_open
            FROM recipe_steps
            WHERE recipe_id = %s
            """,
            (recipe["id"],),
        )
        watches.append(
            {
                "id": recipe["id"],
                "name": recipe["name"],
                "url": recipe["url"],
                "status": recipe["status"],
                "updated_at": recipe["updated_at"],
                "step_count": (step_counts or {}).get("total", 0),
                "successful_steps": (step_counts or {}).get("success", 0),
                "required_open_steps": (step_counts or {}).get("required_open", 0),
                "latest_run": _run_summary(latest) if latest else None,
            }
        )
    return watches


@app.get("/api/research")
def research_index() -> dict[str, Any]:
    snapshots = many(
        """
        SELECT id, url, final_url, title, rows, links, created_at
        FROM snapshots
        ORDER BY created_at DESC
        LIMIT 50
        """
    )
    records: list[dict[str, Any]] = []
    domains: dict[str, int] = {}
    for snapshot in snapshots:
        for record in (snapshot["rows"] or [])[:50]:
            domain = record.get("domain", "")
            if domain:
                domains[domain] = domains.get(domain, 0) + 1
            records.append(
                {
                    "snapshot_id": snapshot["id"],
                    "source_url": snapshot["url"],
                    "source_title": snapshot["title"] or snapshot["url"],
                    "captured_at": snapshot["created_at"],
                    "rank": record.get("rank"),
                    "title": record.get("title", ""),
                    "url": record.get("source_url", ""),
                    "domain": domain,
                }
            )
    return {
        "records": records[:200],
        "source_count": len(snapshots),
        "record_count": len(records),
        "domains": [
            {"domain": domain, "count": count}
            for domain, count in sorted(domains.items(), key=lambda item: item[1], reverse=True)[:30]
        ],
    }


@app.get("/api/evidence")
def evidence_index() -> list[dict[str, Any]]:
    rows = many(
        """
        SELECT
            id, url, final_url, status_code, content_type, content_hash,
            title, headers, created_at,
            jsonb_array_length(COALESCE(links, '[]'::jsonb)) AS link_count,
            jsonb_array_length(COALESCE(rows, '[]'::jsonb)) AS row_count,
            length(raw_html) AS raw_bytes,
            length(clean_text) AS clean_chars
        FROM snapshots
        ORDER BY created_at DESC
        LIMIT 100
        """
    )
    return [
        {
            "id": row["id"],
            "url": row["url"],
            "final_url": row["final_url"],
            "status_code": row["status_code"],
            "content_type": row["content_type"],
            "content_hash": row["content_hash"],
            "title": row["title"] or row["url"],
            "created_at": row["created_at"],
            "header_count": len(row["headers"] or {}),
            "link_count": row["link_count"] or 0,
            "row_count": row["row_count"] or 0,
            "raw_bytes": row["raw_bytes"] or 0,
            "clean_chars": row["clean_chars"] or 0,
        }
        for row in rows
    ]


@app.get("/api/failures")
def list_failures() -> list[dict[str, Any]]:
    rows = many("SELECT * FROM runs WHERE status = 'failed' OR error IS NOT NULL ORDER BY created_at DESC LIMIT 100")
    return [_run_summary(row) for row in rows]


@app.get("/api/settings")
def app_settings() -> dict[str, Any]:
    counts = one(
        """
        SELECT
            (SELECT count(*) FROM runs) AS runs,
            (SELECT count(*) FROM runs WHERE status = 'failed') AS failed_runs,
            (SELECT count(*) FROM snapshots) AS snapshots,
            (SELECT count(*) FROM recipes) AS recipes,
            (SELECT count(DISTINCT normalized_url) FROM runs) AS sources
        """
    ) or {}
    return {
        "service": settings.app_name,
        "environment": settings.app_env,
        "cache_ttl_seconds": settings.cache_ttl_seconds,
        "fetch_timeout_seconds": settings.fetch_timeout_seconds,
        "user_agent": settings.user_agent,
        "cors_origins": settings.cors_origin_list,
        "database": "ok",
        "redis_configured": bool(settings.redis_url),
        "counts": counts,
    }


@app.post("/api/recipes")
def save_recipe(request: RecipeRequest) -> dict[str, Any]:
    url = normalize_target(request.url)
    recipe = _upsert_recipe(request.name, url, request.status or ["saved"], [step.model_dump() for step in request.steps])
    return _recipe_payload(recipe)


@app.put("/api/recipes/{recipe_id}")
def update_recipe(recipe_id: UUID, request: RecipeRequest) -> dict[str, Any]:
    url = normalize_target(request.url)
    with connect() as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                UPDATE recipes
                SET name = %s, url = %s, status = %s, updated_at = now()
                WHERE id = %s
                RETURNING *
                """,
                (request.name, url, Jsonb(request.status or ["saved"]), recipe_id),
            )
            recipe = cur.fetchone()
            if not recipe:
                raise HTTPException(status_code=404, detail="Recipe not found.")
            cur.execute("DELETE FROM recipe_steps WHERE recipe_id = %s", (recipe_id,))
            _insert_steps(cur, recipe_id, [step.model_dump() for step in request.steps])
    return _recipe_payload(recipe)


@app.post("/api/recipes/{recipe_id}/replay")
async def replay_recipe(recipe_id: UUID) -> dict[str, Any]:
    recipe = one("SELECT * FROM recipes WHERE id = %s", (recipe_id,))
    if not recipe:
        raise HTTPException(status_code=404, detail="Recipe not found.")
    run = await _execute_run(
        RunRequest(
            target=recipe["url"],
            mode="recipe",
            options=RunOptions(markdown=True, screenshots=False, force_refresh=True, strict_robots=True),
        )
    )
    _set_recipe_status(recipe_id, ["replay_ready", "last_run_passed", "pi_skipped"])
    return run


async def _execute_run(request: RunRequest) -> dict[str, Any]:
    started = time.perf_counter()
    try:
        normalized_url = normalize_target(request.target)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    execution_path: list[dict[str, Any]] = []
    options = request.options.model_dump()

    cache_row = None
    if not request.options.force_refresh:
        cache_row = one(
            """
            SELECT *
            FROM snapshots
            WHERE url = %s AND created_at > now() - (%s::text || ' seconds')::interval
            ORDER BY created_at DESC
            LIMIT 1
            """,
            (normalized_url, settings.cache_ttl_seconds),
        )
    execution_path.append(
        {
            "label": "Cache lookup",
            "status": "done",
            "detail": "Valid snapshot found." if cache_row else "No fresh snapshot found.",
            "duration_ms": 0,
        }
    )

    robots = await check_robots(normalized_url)
    execution_path.append(
        {
            "label": "Robots policy",
            "status": "done" if robots.allowed else "blocked",
            "detail": robots.detail,
            "duration_ms": robots.duration_ms,
        }
    )
    if request.options.strict_robots and not robots.allowed:
        return _store_failed_run(
            request,
            normalized_url,
            execution_path,
            f"Robots policy blocked {normalized_url}",
            robots.label,
            time.perf_counter() - started,
        )

    if cache_row:
        page = _page_from_snapshot(cache_row)
        execution_path.extend(
            [
                {"label": "HTTP fetch", "status": "skipped", "detail": "Served from cache.", "duration_ms": 0},
                {
                    "label": "Extract content",
                    "status": "skipped",
                    "detail": "Reused stored extraction.",
                    "duration_ms": 0,
                },
                {
                    "label": "Store snapshot",
                    "status": "skipped",
                    "detail": "Snapshot already stored.",
                    "duration_ms": 0,
                },
                {"label": "Pi invocation", "status": "skipped", "detail": "Deterministic extractor satisfied request."},
            ]
        )
        snapshot_id = cache_row["id"]
        cache_status = "hit"
    else:
        try:
            page = await fetch_and_extract(normalized_url)
        except httpx.HTTPStatusError as exc:
            execution_path.append(
                {
                    "label": "HTTP fetch",
                    "status": "failed",
                    "detail": f"HTTP {exc.response.status_code}",
                    "duration_ms": 0,
                }
            )
            return _store_failed_run(
                request,
                normalized_url,
                execution_path,
                f"Fetch failed with HTTP {exc.response.status_code}.",
                robots.label,
                time.perf_counter() - started,
            )
        except httpx.HTTPError as exc:
            execution_path.append(
                {
                    "label": "HTTP fetch",
                    "status": "failed",
                    "detail": exc.__class__.__name__,
                    "duration_ms": 0,
                }
            )
            return _store_failed_run(
                request,
                normalized_url,
                execution_path,
                f"Fetch failed: {exc.__class__.__name__}.",
                robots.label,
                time.perf_counter() - started,
            )
        execution_path.extend(
            [
                {
                    "label": "HTTP fetch",
                    "status": "done",
                    "detail": f"HTTP {page.status_code} from {page.final_url}",
                    "duration_ms": page.fetch_duration_ms,
                },
                {
                    "label": "Extract content",
                    "status": "done",
                    "detail": f"Extracted {len(page.clean_text)} chars and {len(page.links)} links.",
                    "duration_ms": page.extract_duration_ms,
                },
            ]
        )
        snapshot_id = _insert_snapshot(page)
        execution_path.extend(
            [
                {
                    "label": "Store snapshot",
                    "status": "done",
                    "detail": page.content_hash,
                    "duration_ms": 0,
                },
                {"label": "Pi invocation", "status": "skipped", "detail": "Deterministic extractor satisfied request."},
            ]
        )
        cache_status = "refresh"

    metadata = _metadata(page, request.mode, cache_status, robots.label, time.perf_counter() - started)
    result = _result(page)
    result["trace"] = execution_path
    run = _insert_run(
        request=request,
        normalized_url=normalized_url,
        status="completed",
        execution_path=execution_path,
        metadata=metadata,
        result=result,
        snapshot_id=snapshot_id,
        error=None,
    )
    _upsert_recipe(_recipe_name(page, normalized_url), normalized_url, ["replay_ready", "last_run_passed", "pi_skipped"], _steps_from_run(page, execution_path))
    return _run_payload(run)


def _store_failed_run(
    request: RunRequest,
    normalized_url: str,
    execution_path: list[dict[str, Any]],
    error: str,
    robots_policy: str,
    elapsed_seconds: float,
) -> dict[str, Any]:
    metadata = {
        "fetch_mode": request.mode,
        "cache_status": "miss",
        "robots_policy": robots_policy,
        "content_hash": "",
        "snapshot_time": datetime.now(UTC).isoformat(),
        "confidence_score": 0,
        "extractor_version": "deterministic-html-v1",
        "pi_invocation": "skipped",
        "duration_ms": int(elapsed_seconds * 1000),
    }
    result = {
        "clean": "",
        "markdown": "",
        "json": {},
        "headers": {},
        "links": [],
        "rows": [],
        "trace": execution_path,
        "raw": "",
    }
    run = _insert_run(request, normalized_url, "failed", execution_path, metadata, result, None, error)
    return _run_payload(run)


def _insert_snapshot(page: ExtractedPage) -> UUID:
    row = one(
        """
        INSERT INTO snapshots (
            url, final_url, status_code, content_type, content_hash, title,
            clean_text, markdown, raw_html, headers, links, rows
        )
        VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
        RETURNING id
        """,
        (
            page.url,
            page.final_url,
            page.status_code,
            page.content_type,
            page.content_hash,
            page.title,
            page.clean_text,
            page.markdown,
            page.raw_html,
            Jsonb(page.headers),
            Jsonb(page.links),
            Jsonb(page.rows),
        ),
    )
    if not row:
        raise RuntimeError("Snapshot insert did not return an id.")
    return row["id"]


def _insert_run(
    request: RunRequest,
    normalized_url: str,
    status: str,
    execution_path: list[dict[str, Any]],
    metadata: dict[str, Any],
    result: dict[str, Any],
    snapshot_id: UUID | None,
    error: str | None,
) -> dict[str, Any]:
    row = one(
        """
        INSERT INTO runs (
            target, normalized_url, mode, status, options, execution_path,
            metadata, result, snapshot_id, error
        )
        VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
        RETURNING *
        """,
        (
            request.target,
            normalized_url,
            request.mode,
            status,
            Jsonb(request.options.model_dump()),
            Jsonb(execution_path),
            Jsonb(metadata),
            Jsonb(result),
            snapshot_id,
            error,
        ),
    )
    if not row:
        raise RuntimeError("Run insert did not return a row.")
    return row


def _upsert_recipe(name: str, url: str, status: list[str], steps: list[dict[str, Any]]) -> dict[str, Any]:
    with connect() as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                INSERT INTO recipes (name, url, status)
                VALUES (%s, %s, %s)
                ON CONFLICT (url)
                DO UPDATE SET name = EXCLUDED.name, status = EXCLUDED.status, updated_at = now()
                RETURNING *
                """,
                (name, url, Jsonb(status)),
            )
            recipe = cur.fetchone()
            if not recipe:
                raise RuntimeError("Recipe upsert did not return a row.")
            cur.execute("DELETE FROM recipe_steps WHERE recipe_id = %s", (recipe["id"],))
            _insert_steps(cur, recipe["id"], steps)
    return recipe


def _insert_steps(cur: Any, recipe_id: UUID, steps: list[dict[str, Any]]) -> None:
    for index, step in enumerate(steps, start=1):
        cur.execute(
            """
            INSERT INTO recipe_steps (
                recipe_id, position, action, selector, attribute,
                output_key, required, status, duration_ms, value_preview
            )
            VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
            """,
            (
                recipe_id,
                step.get("position") or index,
                step.get("action", ""),
                step.get("selector", ""),
                step.get("attribute", ""),
                step.get("output_key", ""),
                step.get("required", True),
                step.get("status", "pending"),
                step.get("duration_ms"),
                step.get("value_preview", ""),
            ),
        )


def _set_recipe_status(recipe_id: UUID, status: list[str]) -> None:
    one("UPDATE recipes SET status = %s, updated_at = now() WHERE id = %s RETURNING id", (Jsonb(status), recipe_id))


def _recipe_payload(recipe: dict[str, Any] | None) -> dict[str, Any] | None:
    if not recipe:
        return None
    steps = many("SELECT * FROM recipe_steps WHERE recipe_id = %s ORDER BY position", (recipe["id"],))
    latest = one("SELECT * FROM runs WHERE normalized_url = %s ORDER BY created_at DESC LIMIT 1", (recipe["url"],))
    return {
        "id": recipe["id"],
        "name": recipe["name"],
        "url": recipe["url"],
        "status": recipe["status"],
        "created_at": recipe["created_at"],
        "updated_at": recipe["updated_at"],
        "steps": steps,
        "latest_run": _run_payload(latest) if latest else None,
    }


def _run_payload(row: dict[str, Any] | None) -> dict[str, Any] | None:
    if not row:
        return None
    return {
        "id": row["id"],
        "target": row["target"],
        "normalized_url": row["normalized_url"],
        "mode": row["mode"],
        "status": row["status"],
        "options": row["options"],
        "execution_path": row["execution_path"],
        "metadata": row["metadata"],
        "result": row["result"],
        "snapshot_id": row["snapshot_id"],
        "error": row["error"],
        "created_at": row["created_at"],
    }


def _run_summary(row: dict[str, Any]) -> dict[str, Any]:
    return {
        "id": row["id"],
        "target": row["target"],
        "mode": row["mode"],
        "status": row["status"],
        "cache_status": row["metadata"].get("cache_status"),
        "confidence_score": row["metadata"].get("confidence_score"),
        "created_at": row["created_at"],
        "error": row["error"],
    }


def _page_from_snapshot(row: dict[str, Any]) -> ExtractedPage:
    return ExtractedPage(
        url=row["url"],
        final_url=row["final_url"],
        status_code=row["status_code"],
        content_type=row["content_type"],
        content_hash=row["content_hash"],
        title=row["title"],
        clean_text=row["clean_text"],
        markdown=row["markdown"],
        raw_html=row["raw_html"],
        headers=row["headers"],
        links=row["links"],
        rows=row["rows"],
        confidence_score=_confidence_from_snapshot(row),
        fetch_duration_ms=0,
        extract_duration_ms=0,
    )


def _confidence_from_snapshot(row: dict[str, Any]) -> float:
    text_length = len(row.get("clean_text") or "")
    link_count = len(row.get("links") or [])
    return round(min(99.0, 45.0 + min(text_length, 5000) / 100.0 + min(link_count, 50) / 2.0), 1)


def _metadata(
    page: ExtractedPage,
    mode: str,
    cache_status: str,
    robots_policy: str,
    elapsed_seconds: float,
) -> dict[str, Any]:
    return {
        "source_url": page.url,
        "final_url": page.final_url,
        "fetch_mode": mode,
        "cache_status": cache_status,
        "robots_policy": robots_policy,
        "content_hash": f"sha256:{page.content_hash[:12]}",
        "snapshot_time": datetime.now(UTC).isoformat(),
        "confidence_score": page.confidence_score,
        "extractor_version": "deterministic-html-v1",
        "pi_invocation": "skipped",
        "duration_ms": int(elapsed_seconds * 1000),
        "status_code": page.status_code,
        "content_type": page.content_type,
    }


def _result(page: ExtractedPage) -> dict[str, Any]:
    return {
        "clean": page.clean_text,
        "markdown": page.markdown,
        "json": {
            "title": page.title,
            "source_url": page.url,
            "final_url": page.final_url,
            "text_length": len(page.clean_text),
            "link_count": len(page.links),
            "dom_outline": build_dom_outline(page),
        },
        "headers": page.headers,
        "links": page.links,
        "rows": page.rows,
        "trace": [],
        "raw": page.raw_html,
    }


def _recipe_name(page: ExtractedPage, normalized_url: str) -> str:
    if page.title:
        return page.title[:80]
    return normalized_url.replace("https://", "").replace("http://", "").strip("/")[:80]


def _steps_from_run(page: ExtractedPage, execution_path: list[dict[str, Any]]) -> list[dict[str, Any]]:
    fetch_step = next((step for step in execution_path if step["label"] == "HTTP fetch"), {})
    extract_step = next((step for step in execution_path if step["label"] == "Extract content"), {})
    return [
        {
            "position": 1,
            "action": "Navigate",
            "selector": page.url,
            "attribute": "url",
            "output_key": "source_url",
            "required": True,
            "status": "success",
            "duration_ms": 0,
            "value_preview": page.url,
        },
        {
            "position": 2,
            "action": "Fetch Document",
            "selector": page.final_url,
            "attribute": "html",
            "output_key": "raw_html",
            "required": True,
            "status": "success" if page.status_code < 400 else "failed",
            "duration_ms": fetch_step.get("duration_ms"),
            "value_preview": f"HTTP {page.status_code}",
        },
        {
            "position": 3,
            "action": "Extract Title",
            "selector": "title",
            "attribute": "innerText",
            "output_key": "title",
            "required": False,
            "status": "success" if page.title else "empty",
            "duration_ms": extract_step.get("duration_ms"),
            "value_preview": page.title,
        },
        {
            "position": 4,
            "action": "Extract Links",
            "selector": "a[href]",
            "attribute": "href,innerText",
            "output_key": "links",
            "required": False,
            "status": "success" if page.links else "empty",
            "duration_ms": extract_step.get("duration_ms"),
            "value_preview": f"{len(page.links)} links",
        },
        {
            "position": 5,
            "action": "Store Snapshot",
            "selector": "sha256",
            "attribute": "content_hash",
            "output_key": "snapshot",
            "required": True,
            "status": "success",
            "duration_ms": 0,
            "value_preview": page.content_hash[:16],
        },
    ]
