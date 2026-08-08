from __future__ import annotations

import hashlib
import re
import time
from dataclasses import dataclass
from html import unescape
from typing import Any
from urllib.parse import urljoin, urlparse
from urllib.robotparser import RobotFileParser

import httpx
from bs4 import BeautifulSoup

from app.config import get_settings


@dataclass
class RobotsDecision:
    allowed: bool
    label: str
    detail: str
    duration_ms: int


@dataclass
class ExtractedPage:
    url: str
    final_url: str
    status_code: int
    content_type: str
    content_hash: str
    title: str
    clean_text: str
    markdown: str
    raw_html: str
    headers: dict[str, str]
    links: list[dict[str, str]]
    rows: list[dict[str, Any]]
    confidence_score: float
    fetch_duration_ms: int
    extract_duration_ms: int


def normalize_target(target: str) -> str:
    value = target.strip()
    if not value:
        raise ValueError("Target URL is required.")
    if " " in value and not value.startswith(("http://", "https://")):
        raise ValueError("Research questions are not wired yet. Enter a URL or domain.")
    if not value.startswith(("http://", "https://")):
        value = f"https://{value}"
    parsed = urlparse(value)
    if not parsed.netloc:
        raise ValueError("Target must include a valid domain.")
    return value


async def check_robots(url: str) -> RobotsDecision:
    settings = get_settings()
    start = time.perf_counter()
    parsed = urlparse(url)
    robots_url = f"{parsed.scheme}://{parsed.netloc}/robots.txt"
    try:
        async with httpx.AsyncClient(timeout=min(settings.fetch_timeout_seconds, 8.0), follow_redirects=True) as client:
            response = await client.get(robots_url, headers={"User-Agent": settings.user_agent})
    except httpx.HTTPError as exc:
        return RobotsDecision(
            allowed=True,
            label="unavailable",
            detail=f"robots.txt unavailable: {exc.__class__.__name__}",
            duration_ms=_elapsed_ms(start),
        )
    if response.status_code >= 400:
        return RobotsDecision(
            allowed=True,
            label=f"unavailable ({response.status_code})",
            detail=f"robots.txt returned HTTP {response.status_code}",
            duration_ms=_elapsed_ms(start),
        )
    parser = RobotFileParser()
    parser.set_url(robots_url)
    parser.parse(response.text.splitlines())
    allowed = parser.can_fetch(settings.user_agent, url)
    return RobotsDecision(
        allowed=allowed,
        label="allowed" if allowed else "blocked",
        detail=f"robots.txt {'allows' if allowed else 'blocks'} {settings.user_agent}",
        duration_ms=_elapsed_ms(start),
    )


async def fetch_and_extract(url: str) -> ExtractedPage:
    settings = get_settings()
    fetch_start = time.perf_counter()
    async with httpx.AsyncClient(timeout=settings.fetch_timeout_seconds, follow_redirects=True) as client:
        response = await client.get(
            url,
            headers={
                "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
                "User-Agent": settings.user_agent,
            },
        )
    fetch_duration_ms = _elapsed_ms(fetch_start)
    response.raise_for_status()

    raw_html = response.text
    raw_bytes = response.content
    content_hash = hashlib.sha256(raw_bytes).hexdigest()

    extract_start = time.perf_counter()
    soup = BeautifulSoup(raw_html, "html.parser")
    for tag in soup(["script", "style", "noscript", "template", "svg"]):
        tag.decompose()

    title = _clean_text(soup.title.string if soup.title and soup.title.string else "")
    clean_text = _clean_text(soup.get_text("\n"))
    links = _extract_links(soup, str(response.url))
    rows = _links_to_rows(links)
    markdown = _to_markdown(title, str(response.url), clean_text, links)
    extract_duration_ms = _elapsed_ms(extract_start)

    text_length = len(clean_text)
    confidence_score = min(99.0, 45.0 + min(text_length, 5000) / 100.0 + min(len(links), 50) / 2.0)

    return ExtractedPage(
        url=url,
        final_url=str(response.url),
        status_code=response.status_code,
        content_type=response.headers.get("content-type", ""),
        content_hash=content_hash,
        title=title,
        clean_text=clean_text,
        markdown=markdown,
        raw_html=raw_html[:2_000_000],
        headers={key: value for key, value in response.headers.items()},
        links=links,
        rows=rows,
        confidence_score=round(confidence_score, 1),
        fetch_duration_ms=fetch_duration_ms,
        extract_duration_ms=extract_duration_ms,
    )


def build_dom_outline(page: ExtractedPage) -> list[dict[str, str]]:
    soup = BeautifulSoup(page.raw_html, "html.parser")
    outline: list[dict[str, str]] = []
    for tag in soup.find_all(re.compile("^h[1-6]$"))[:50]:
        text = _clean_text(tag.get_text(" "))
        if text:
            outline.append({"tag": tag.name, "text": text})
    return outline


def _extract_links(soup: BeautifulSoup, base_url: str) -> list[dict[str, str]]:
    links: list[dict[str, str]] = []
    seen: set[str] = set()
    for anchor in soup.find_all("a", href=True):
        href = urljoin(base_url, str(anchor.get("href")))
        text = _clean_text(anchor.get_text(" "))
        if not href or href in seen:
            continue
        seen.add(href)
        links.append(
            {
                "text": text or href,
                "href": href,
                "domain": urlparse(href).netloc,
            }
        )
        if len(links) >= 100:
            break
    return links


def _links_to_rows(links: list[dict[str, str]]) -> list[dict[str, Any]]:
    return [
        {
            "rank": index + 1,
            "title": link["text"],
            "source_url": link["href"],
            "domain": link["domain"],
        }
        for index, link in enumerate(links[:50])
    ]


def _to_markdown(title: str, final_url: str, clean_text: str, links: list[dict[str, str]]) -> str:
    lines = [f"# {title or final_url}", "", f"Source: {final_url}", ""]
    if clean_text:
        lines.extend([clean_text[:4000], ""])
    if links:
        lines.append("## Links")
        lines.extend(f"- [{link['text']}]({link['href']})" for link in links[:25])
    return "\n".join(lines).strip()


def _clean_text(value: str) -> str:
    text = unescape(value or "")
    text = re.sub(r"[ \t]+", " ", text)
    text = re.sub(r"\n{3,}", "\n\n", text)
    return text.strip()


def _elapsed_ms(start: float) -> int:
    return int((time.perf_counter() - start) * 1000)
