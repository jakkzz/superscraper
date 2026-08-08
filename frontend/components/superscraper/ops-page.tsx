"use client";

import { useCallback, useEffect, useMemo, useState, type ComponentType } from "react";
import {
  AlertTriangle,
  Archive,
  BookOpen,
  CheckCircle2,
  Database,
  Eye,
  FileJson,
  RefreshCw,
  SearchCode,
  Settings,
} from "lucide-react";
import Link from "next/link";

import { AppShell } from "@/components/superscraper/app-shell";
import { StatusChip } from "@/components/superscraper/status-chip";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import {
  getAppSettings,
  getResearchIndex,
  listEvidence,
  listFailures,
  listRecipes,
  listSources,
  listWatches,
  type AppSettings,
  type EvidenceItem,
  type RecipePayload,
  type ResearchIndex,
  type RunSummary,
  type SourceSummary,
  type WatchSummary,
} from "@/lib/api";
import { cn } from "@/lib/utils";

type OpsKind = "Sources" | "Recipes" | "Watches" | "Research" | "Evidence" | "Failures" | "Settings";

type PageData = {
  sources?: SourceSummary[];
  recipes?: RecipePayload[];
  watches?: WatchSummary[];
  research?: ResearchIndex;
  evidence?: EvidenceItem[];
  failures?: RunSummary[];
  settings?: AppSettings;
};

const pageMeta: Record<OpsKind, { title: string; search: string; icon: ComponentType<{ className?: string }> }> = {
  Sources: { title: "Sources", search: "Filter sources...", icon: Database },
  Recipes: { title: "Recipe Library", search: "Filter recipes...", icon: FileJson },
  Watches: { title: "Watches", search: "Filter watches...", icon: Eye },
  Research: { title: "Research Index", search: "Filter extracted records...", icon: SearchCode },
  Evidence: { title: "Evidence Store", search: "Filter evidence...", icon: BookOpen },
  Failures: { title: "Failures", search: "Filter failures...", icon: AlertTriangle },
  Settings: { title: "Settings", search: "Filter settings...", icon: Settings },
};

export function OpsPage({ kind }: { kind: OpsKind }) {
  const meta = pageMeta[kind];
  const [data, setData] = useState<PageData>({});
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      if (kind === "Sources") setData({ sources: await listSources() });
      if (kind === "Recipes") setData({ recipes: await listRecipes() });
      if (kind === "Watches") setData({ watches: await listWatches() });
      if (kind === "Research") setData({ research: await getResearchIndex() });
      if (kind === "Evidence") setData({ evidence: await listEvidence() });
      if (kind === "Failures") setData({ failures: await listFailures() });
      if (kind === "Settings") setData({ settings: await getAppSettings() });
    } catch (exc) {
      setError(exc instanceof Error ? exc.message : "Load failed.");
    } finally {
      setLoading(false);
    }
  }, [kind]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void load();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  const content = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return selectContent(kind, data, needle);
  }, [data, kind, query]);

  const Icon = meta.icon;
  return (
    <AppShell active={kind} title={meta.title} searchPlaceholder={meta.search} searchValue={query} onSearchChange={setQuery}>
      <div className="flex h-full min-h-0 flex-col gap-3 p-4">
        <section className="flex shrink-0 items-center justify-between gap-3 rounded border border-outline-variant bg-surface p-3">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded bg-primary/10 text-primary">
              <Icon className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <h1 className="font-bold">{meta.title}</h1>
              <p className="truncate text-sm text-muted-foreground">{content.subtitle}</p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              className="h-9 w-72 rounded border border-outline-variant bg-background px-3 text-sm outline-none focus:border-primary"
              placeholder={meta.search}
            />
            <Button variant="outline" onClick={() => void load()} disabled={loading}>
              <RefreshCw className={cn("h-4 w-4", loading && "animate-spin")} />
              Refresh
            </Button>
          </div>
        </section>

        {error ? <div className="rounded border border-error/30 bg-error/5 px-3 py-2 text-sm text-error">{error}</div> : null}

        <div className="grid shrink-0 grid-cols-4 gap-3">
          {content.stats.map((stat) => (
            <Card key={stat.label} className="bg-surface">
              <CardContent>
                <p className="mb-1 text-[10px] font-bold uppercase text-muted-foreground">{stat.label}</p>
                <p className="text-xl font-bold text-foreground">{stat.value}</p>
              </CardContent>
            </Card>
          ))}
        </div>

        <Card className="min-h-0 flex-1 overflow-hidden">
          <CardHeader className="flex flex-row items-center justify-between bg-surface-container-low">
            <h2 className="font-bold">{content.heading}</h2>
            <StatusChip tone={loading ? "primary" : error ? "warning" : "success"}>
              {loading ? "Loading" : error ? "Needs attention" : "Live"}
            </StatusChip>
          </CardHeader>
          <CardContent className="h-[calc(100%-49px)] overflow-y-auto p-0 custom-scrollbar">
            {loading ? <EmptyState label="Loading live data..." /> : content.body}
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}

function selectContent(kind: OpsKind, data: PageData, needle: string) {
  if (kind === "Sources") return sourcesContent(data.sources ?? [], needle);
  if (kind === "Recipes") return recipesContent(data.recipes ?? [], needle);
  if (kind === "Watches") return watchesContent(data.watches ?? [], needle);
  if (kind === "Research") return researchContent(data.research, needle);
  if (kind === "Evidence") return evidenceContent(data.evidence ?? [], needle);
  if (kind === "Failures") return failuresContent(data.failures ?? [], needle);
  return settingsContent(data.settings, needle);
}

function sourcesContent(items: SourceSummary[], needle: string) {
  const filtered = filterItems(items, needle, (item) => [item.url, item.title, item.latest_status, item.cache_status ?? ""]);
  return {
    subtitle: "Canonical URLs discovered from persisted extraction runs.",
    stats: [
      { label: "Sources", value: items.length },
      { label: "Snapshots", value: sum(items, "snapshot_count") },
      { label: "Runs", value: sum(items, "run_count") },
      { label: "Rows", value: sum(items, "row_count") },
    ],
    heading: "Source Inventory",
    body: filtered.length ? (
      <Table>
        <thead>
          <tr>
            <Th>Source</Th>
            <Th>Status</Th>
            <Th>Evidence</Th>
            <Th>Last Run</Th>
          </tr>
        </thead>
        <tbody>
          {filtered.map((item) => (
            <tr key={item.url} className="border-b border-outline-variant/50">
              <Td>
                <p className="font-bold">{item.title}</p>
                <p className="break-all text-xs text-primary">{item.url}</p>
              </Td>
              <Td>
                <StatusChip tone={item.latest_status === "failed" ? "warning" : "success"}>{item.latest_status}</StatusChip>
                <p className="mt-2 text-xs text-muted-foreground">{item.cache_status ?? "cache unknown"}</p>
              </Td>
              <Td>
                <p className="text-sm">{item.snapshot_count} snapshots</p>
                <p className="text-xs text-muted-foreground">{item.link_count} links / {item.row_count} rows</p>
              </Td>
              <Td>{formatDate(item.last_run_at)}</Td>
            </tr>
          ))}
        </tbody>
      </Table>
    ) : <EmptyState label="No sources match the current filter." />,
  };
}

function recipesContent(items: RecipePayload[], needle: string) {
  const filtered = filterItems(items, needle, (item) => [item.name, item.url, item.status.join(" ")]);
  return {
    subtitle: "Recipes generated from actual extraction evidence and saved edits.",
    stats: [
      { label: "Recipes", value: items.length },
      { label: "Steps", value: items.reduce((total, item) => total + item.steps.length, 0) },
      { label: "With Runs", value: items.filter((item) => item.latest_run).length },
      { label: "Passed", value: items.filter((item) => item.status.includes("last_run_passed")).length },
    ],
    heading: "Recipe Library",
    body: filtered.length ? (
      <div className="grid grid-cols-2 gap-3 p-3">
        {filtered.map((item) => (
          <Link key={item.id} href="/studio" className="rounded border border-outline-variant bg-background p-3 hover:border-primary/50">
            <div className="mb-3 flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="truncate font-bold">{item.name}</p>
                <p className="truncate text-xs text-primary">{item.url}</p>
              </div>
              <StatusChip tone={item.latest_run?.status === "failed" ? "warning" : "success"}>{item.latest_run?.status ?? "saved"}</StatusChip>
            </div>
            <p className="text-sm">{item.steps.length} persisted steps</p>
            <p className="mt-1 text-xs text-muted-foreground">Updated {formatDate(item.updated_at)}</p>
          </Link>
        ))}
      </div>
    ) : <EmptyState label="No recipes match the current filter." />,
  };
}

function watchesContent(items: WatchSummary[], needle: string) {
  const filtered = filterItems(items, needle, (item) => [item.name, item.url, item.status.join(" "), item.latest_run?.status ?? ""]);
  return {
    subtitle: "Watch readiness derived from saved recipes and their latest replay.",
    stats: [
      { label: "Watches", value: items.length },
      { label: "Ready", value: items.filter((item) => item.status.includes("replay_ready")).length },
      { label: "Open Required", value: items.reduce((total, item) => total + item.required_open_steps, 0) },
      { label: "Passed", value: items.filter((item) => item.latest_run?.status === "completed").length },
    ],
    heading: "Watch Readiness",
    body: filtered.length ? (
      <Table>
        <thead>
          <tr>
            <Th>Watch</Th>
            <Th>Recipe Health</Th>
            <Th>Latest Run</Th>
            <Th>Updated</Th>
          </tr>
        </thead>
        <tbody>
          {filtered.map((item) => (
            <tr key={item.id} className="border-b border-outline-variant/50">
              <Td>
                <p className="font-bold">{item.name}</p>
                <p className="break-all text-xs text-primary">{item.url}</p>
              </Td>
              <Td>
                <p className="text-sm">{item.successful_steps}/{item.step_count} steps passed</p>
                <p className="text-xs text-muted-foreground">{item.required_open_steps} required unresolved</p>
              </Td>
              <Td>
                <StatusChip tone={item.latest_run?.status === "failed" ? "warning" : item.latest_run ? "success" : "default"}>
                  {item.latest_run?.status ?? "not run"}
                </StatusChip>
              </Td>
              <Td>{formatDate(item.updated_at)}</Td>
            </tr>
          ))}
        </tbody>
      </Table>
    ) : <EmptyState label="No watches match the current filter." />,
  };
}

function researchContent(index: ResearchIndex | undefined, needle: string) {
  const records = index?.records ?? [];
  const filtered = filterItems(records, needle, (item) => [item.title, item.url, item.domain, item.source_title]);
  return {
    subtitle: "Flattened extracted rows from stored snapshots.",
    stats: [
      { label: "Records", value: index?.record_count ?? 0 },
      { label: "Sources", value: index?.source_count ?? 0 },
      { label: "Domains", value: index?.domains.length ?? 0 },
      { label: "Visible", value: filtered.length },
    ],
    heading: "Extracted Research Records",
    body: (
      <div className="grid min-h-full grid-cols-[1fr_260px]">
        <div className="min-w-0 border-r border-outline-variant">
          {filtered.length ? (
            <Table>
              <thead>
                <tr>
                  <Th>Record</Th>
                  <Th>Domain</Th>
                  <Th>Source</Th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((item, indexNumber) => (
                  <tr key={`${item.snapshot_id}-${item.rank}-${indexNumber}`} className="border-b border-outline-variant/50">
                    <Td>
                      <p className="font-bold">{item.title}</p>
                      <p className="break-all text-xs text-primary">{item.url}</p>
                    </Td>
                    <Td>{item.domain || "unknown"}</Td>
                    <Td>
                      <p className="text-sm">{item.source_title}</p>
                      <p className="text-xs text-muted-foreground">{formatDate(item.captured_at)}</p>
                    </Td>
                  </tr>
                ))}
              </tbody>
            </Table>
          ) : <EmptyState label="No extracted records match the current filter." />}
        </div>
        <div className="space-y-2 p-3">
          <h3 className="text-[11px] font-bold uppercase text-muted-foreground">Domain Frequency</h3>
          {(index?.domains ?? []).map((item) => (
            <div key={item.domain} className="flex items-center justify-between rounded border border-outline-variant bg-background px-2 py-1.5 text-sm">
              <span className="truncate">{item.domain}</span>
              <span className="font-bold text-primary">{item.count}</span>
            </div>
          ))}
        </div>
      </div>
    ),
  };
}

function evidenceContent(items: EvidenceItem[], needle: string) {
  const filtered = filterItems(items, needle, (item) => [item.title, item.url, item.final_url, item.content_hash, item.content_type]);
  return {
    subtitle: "Stored snapshot artifacts created by real extraction runs.",
    stats: [
      { label: "Snapshots", value: items.length },
      { label: "Headers", value: sum(items, "header_count") },
      { label: "Links", value: sum(items, "link_count") },
      { label: "Raw KB", value: Math.round(sum(items, "raw_bytes") / 1024) },
    ],
    heading: "Snapshot Evidence",
    body: filtered.length ? (
      <Table>
        <thead>
          <tr>
            <Th>Snapshot</Th>
            <Th>HTTP</Th>
            <Th>Shape</Th>
            <Th>Captured</Th>
          </tr>
        </thead>
        <tbody>
          {filtered.map((item) => (
            <tr key={item.id} className="border-b border-outline-variant/50">
              <Td>
                <p className="font-bold">{item.title}</p>
                <p className="break-all text-xs text-primary">{item.final_url}</p>
                <p className="mt-1 text-xs text-muted-foreground">sha256:{item.content_hash.slice(0, 12)}</p>
              </Td>
              <Td>
                <StatusChip tone={item.status_code >= 400 ? "warning" : "success"}>{item.status_code}</StatusChip>
                <p className="mt-2 text-xs text-muted-foreground">{item.content_type}</p>
              </Td>
              <Td>
                <p className="text-sm">{item.clean_chars} chars</p>
                <p className="text-xs text-muted-foreground">{item.header_count} headers / {item.link_count} links</p>
              </Td>
              <Td>{formatDate(item.created_at)}</Td>
            </tr>
          ))}
        </tbody>
      </Table>
    ) : <EmptyState label="No evidence matches the current filter." />,
  };
}

function failuresContent(items: RunSummary[], needle: string) {
  const filtered = filterItems(items, needle, (item) => [item.target, item.status, item.error ?? ""]);
  return {
    subtitle: "Failed runs and blocked policy paths from persisted execution history.",
    stats: [
      { label: "Failures", value: items.length },
      { label: "Visible", value: filtered.length },
      { label: "Fetch Errors", value: items.filter((item) => item.error?.toLowerCase().includes("fetch")).length },
      { label: "Policy Blocks", value: items.filter((item) => item.error?.toLowerCase().includes("robots")).length },
    ],
    heading: "Failure Queue",
    body: filtered.length ? (
      <Table>
        <thead>
          <tr>
            <Th>Target</Th>
            <Th>Status</Th>
            <Th>Error</Th>
            <Th>Created</Th>
          </tr>
        </thead>
        <tbody>
          {filtered.map((item) => (
            <tr key={item.id} className="border-b border-outline-variant/50">
              <Td>
                <p className="break-all font-bold">{item.target}</p>
                <p className="text-xs text-muted-foreground">{item.mode}</p>
              </Td>
              <Td><StatusChip tone="warning">{item.status}</StatusChip></Td>
              <Td><p className="text-sm text-error">{item.error ?? "No error detail stored."}</p></Td>
              <Td>{formatDate(item.created_at)}</Td>
            </tr>
          ))}
        </tbody>
      </Table>
    ) : <EmptyState label="No failures are currently persisted." />,
  };
}

function settingsContent(settings: AppSettings | undefined, needle: string) {
  const rows = settings
    ? [
        ["Service", settings.service],
        ["Environment", settings.environment],
        ["Database", settings.database],
        ["Redis configured", settings.redis_configured ? "yes" : "no"],
        ["Cache TTL", `${settings.cache_ttl_seconds}s`],
        ["Fetch timeout", `${settings.fetch_timeout_seconds}s`],
        ["User agent", settings.user_agent],
        ["CORS origins", settings.cors_origins.join(", ")],
      ]
    : [];
  const filtered = filterItems(rows, needle, (item) => item);
  return {
    subtitle: "Runtime configuration and current persisted object counts.",
    stats: [
      { label: "Runs", value: settings?.counts.runs ?? 0 },
      { label: "Sources", value: settings?.counts.sources ?? 0 },
      { label: "Snapshots", value: settings?.counts.snapshots ?? 0 },
      { label: "Recipes", value: settings?.counts.recipes ?? 0 },
    ],
    heading: "Runtime Settings",
    body: settings ? (
      <div className="grid grid-cols-[1fr_300px] gap-3 p-3">
        <div className="divide-y divide-outline-variant rounded border border-outline-variant bg-background">
          {filtered.map(([label, value]) => (
            <div key={label} className="grid grid-cols-[180px_1fr] gap-3 p-3">
              <p className="text-xs font-bold uppercase text-muted-foreground">{label}</p>
              <p className="break-all text-sm">{value}</p>
            </div>
          ))}
        </div>
        <div className="space-y-2">
          <Link href="/" className="flex items-center justify-between rounded border border-outline-variant bg-background p-3 hover:border-primary/50">
            <span className="font-bold">Run Console</span>
            <StatusChip tone="primary">Open</StatusChip>
          </Link>
          <Link href="/studio" className="flex items-center justify-between rounded border border-outline-variant bg-background p-3 hover:border-primary/50">
            <span className="font-bold">Recipe Workbench</span>
            <StatusChip tone="primary">Open</StatusChip>
          </Link>
        </div>
      </div>
    ) : <EmptyState label="Settings are not loaded yet." />,
  };
}

function Table({ children }: { children: React.ReactNode }) {
  return <table className="w-full min-w-[760px] border-collapse text-left">{children}</table>;
}

function Th({ children }: { children: React.ReactNode }) {
  return <th className="border-b border-outline-variant bg-surface-container-low px-3 py-2 text-[10px] font-bold uppercase text-muted-foreground">{children}</th>;
}

function Td({ children }: { children: React.ReactNode }) {
  return <td className="max-w-[420px] px-3 py-3 align-top text-sm">{children}</td>;
}

function EmptyState({ label }: { label: string }) {
  return (
    <div className="flex h-full min-h-56 items-center justify-center p-6 text-sm text-muted-foreground">
      <div className="flex items-center gap-2">
        <Archive className="h-4 w-4" />
        {label}
      </div>
    </div>
  );
}

function filterItems<T>(items: T[], needle: string, values: (item: T) => Array<string | number | null | undefined>) {
  if (!needle) return items;
  return items.filter((item) => values(item).some((value) => String(value ?? "").toLowerCase().includes(needle)));
}

function sum<T>(items: T[], key: keyof T) {
  return items.reduce((total, item) => total + Number(item[key] ?? 0), 0);
}

function formatDate(value?: string | null) {
  if (!value) return "not recorded";
  return new Date(value).toLocaleString();
}
