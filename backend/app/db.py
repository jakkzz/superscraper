from collections.abc import Iterable
from contextlib import contextmanager
from typing import Any

import psycopg
from psycopg.rows import dict_row

from app.config import get_settings


@contextmanager
def connect():
    settings = get_settings()
    with psycopg.connect(settings.database_url, row_factory=dict_row) as conn:
        yield conn


def init_db() -> None:
    statements: Iterable[str] = (
        "CREATE EXTENSION IF NOT EXISTS pgcrypto",
        """
        CREATE TABLE IF NOT EXISTS snapshots (
            id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
            url text NOT NULL,
            final_url text NOT NULL,
            status_code integer NOT NULL,
            content_type text NOT NULL DEFAULT '',
            content_hash text NOT NULL,
            title text NOT NULL DEFAULT '',
            clean_text text NOT NULL DEFAULT '',
            markdown text NOT NULL DEFAULT '',
            raw_html text NOT NULL DEFAULT '',
            headers jsonb NOT NULL DEFAULT '{}'::jsonb,
            links jsonb NOT NULL DEFAULT '[]'::jsonb,
            rows jsonb NOT NULL DEFAULT '[]'::jsonb,
            created_at timestamptz NOT NULL DEFAULT now()
        )
        """,
        "CREATE INDEX IF NOT EXISTS snapshots_url_created_idx ON snapshots (url, created_at DESC)",
        """
        CREATE TABLE IF NOT EXISTS runs (
            id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
            target text NOT NULL,
            normalized_url text NOT NULL,
            mode text NOT NULL,
            status text NOT NULL,
            options jsonb NOT NULL DEFAULT '{}'::jsonb,
            execution_path jsonb NOT NULL DEFAULT '[]'::jsonb,
            metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
            result jsonb NOT NULL DEFAULT '{}'::jsonb,
            snapshot_id uuid REFERENCES snapshots(id),
            error text,
            created_at timestamptz NOT NULL DEFAULT now()
        )
        """,
        "CREATE INDEX IF NOT EXISTS runs_created_idx ON runs (created_at DESC)",
        """
        CREATE TABLE IF NOT EXISTS recipes (
            id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
            name text NOT NULL,
            url text NOT NULL UNIQUE,
            status jsonb NOT NULL DEFAULT '[]'::jsonb,
            created_at timestamptz NOT NULL DEFAULT now(),
            updated_at timestamptz NOT NULL DEFAULT now()
        )
        """,
        """
        CREATE TABLE IF NOT EXISTS recipe_steps (
            id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
            recipe_id uuid NOT NULL REFERENCES recipes(id) ON DELETE CASCADE,
            position integer NOT NULL,
            action text NOT NULL,
            selector text NOT NULL DEFAULT '',
            attribute text NOT NULL DEFAULT '',
            output_key text NOT NULL DEFAULT '',
            required boolean NOT NULL DEFAULT true,
            status text NOT NULL DEFAULT 'pending',
            duration_ms integer,
            value_preview text NOT NULL DEFAULT '',
            created_at timestamptz NOT NULL DEFAULT now(),
            UNIQUE (recipe_id, position)
        )
        """,
    )
    with connect() as conn:
        with conn.cursor() as cur:
            for statement in statements:
                cur.execute(statement)


def one(query: str, params: tuple[Any, ...] = ()) -> dict[str, Any] | None:
    with connect() as conn:
        with conn.cursor() as cur:
            cur.execute(query, params)
            return cur.fetchone()


def many(query: str, params: tuple[Any, ...] = ()) -> list[dict[str, Any]]:
    with connect() as conn:
        with conn.cursor() as cur:
            cur.execute(query, params)
            return list(cur.fetchall())
