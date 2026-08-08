"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Activity,
  Archive,
  Bolt,
  ChevronRight,
  Circle,
  CircleCheck,
  ClipboardList,
  Code2,
  Database,
  Download,
  FileJson,
  Globe,
  History,
  Languages,
  LoaderCircle,
  Play,
  RefreshCw,
  Save,
  SearchCode,
  ShieldCheck,
  TriangleAlert,
} from "lucide-react";

import { AppShell } from "@/components/superscraper/app-shell";
import { StatusChip } from "@/components/superscraper/status-chip";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import {
  createRun,
  getLatestRun,
  getRun,
  listRuns,
  type ExecutionStep,
  type RunOptions,
  type RunPayload,
  type RunSummary,
} from "@/lib/api";
import { cn } from "@/lib/utils";

const engineModes = [
  { label: "Auto", value: "auto", icon: Bolt },
  { label: "Fetch", value: "fetch", icon: Download },
  { label: "Browser", value: "browser", icon: Globe },
  { label: "Recipe", value: "recipe", icon: ClipboardList },
  { label: "Research", value: "research", icon: SearchCode },
];

const resultTabs = ["Clean", "Markdown", "JSON", "Screenshots", "Trace", "Raw"] as const;
type ResultTab = (typeof resultTabs)[number];

const defaultOptions: RunOptions = {
  markdown: true,
  screenshots: false,
  force_refresh: false,
  strict_robots: true,
};

function Toggle({ enabled, onClick }: { enabled: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "flex h-5 w-10 items-center rounded-full px-1 transition-colors",
        enabled ? "bg-primary" : "bg-outline-variant",
      )}
    >
      <span className={cn("h-3 w-3 rounded-full bg-white transition-all", enabled ? "ml-auto" : "mr-auto")} />
    </button>
  );
}

function statusTone(status: string) {
  if (["failed", "blocked"].includes(status)) return "warning";
  if (["done", "success", "completed"].includes(status)) return "success";
  if (status === "skipped") return "default";
  return "primary";
}

function ExecutionPath({ steps }: { steps: ExecutionStep[] }) {
  if (!steps.length) {
    return (
      <section className="rounded-lg border border-outline-variant bg-surface px-4 py-3 text-sm text-muted-foreground">
        Run a URL to generate cache, policy, fetch, extract, and persistence evidence.
      </section>
    );
  }

  return (
    <section className="flex items-center justify-between rounded-lg border border-outline-variant bg-surface px-4 py-3">
      <div className="flex min-w-0 flex-1 items-center justify-center gap-3 overflow-x-auto custom-scrollbar">
        {steps.map((step, index) => {
          const tone = statusTone(step.status);
          return (
            <div key={`${step.label}-${index}`} className="flex shrink-0 items-center gap-3">
              <div
                className={cn(
                  "flex flex-col items-center gap-1 text-[10px] font-bold uppercase",
                  tone === "warning" && "text-error",
                  tone === "primary" && "text-primary",
                  tone === "success" && "text-secondary",
                  tone === "default" && "text-muted-foreground",
                )}
              >
                <span>{step.label}</span>
                <span
                  className={cn(
                    "flex h-4 w-4 items-center justify-center rounded-full border-2",
                    tone === "warning" && "border-error bg-error/10",
                    tone === "primary" && "animate-pulse border-primary bg-primary text-white",
                    tone === "success" && "border-secondary bg-secondary text-white",
                    tone === "default" && "border-outline-variant bg-surface-container text-muted-foreground",
                  )}
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-current" />
                </span>
              </div>
              {index < steps.length - 1 ? <ChevronRight className="h-4 w-4 text-outline-variant" /> : null}
            </div>
          );
        })}
      </div>
      <div className="ml-4 flex shrink-0 items-center gap-2">
        {steps.slice(0, 2).map((step) => (
          <StatusChip key={step.label} tone={statusTone(step.status)}>
            {step.status}
          </StatusChip>
        ))}
      </div>
    </section>
  );
}

function ModePanel({
  mode,
  options,
  onMode,
  onToggle,
  onEvidence,
}: {
  mode: string;
  options: RunOptions;
  onMode: (mode: string) => void;
  onToggle: (key: keyof RunOptions) => void;
  onEvidence: () => void;
}) {
  const runtimeOptions: Array<{ key: keyof RunOptions; label: string }> = [
    { key: "markdown", label: "Markdown Output" },
    { key: "screenshots", label: "Screenshots" },
    { key: "force_refresh", label: "Force Refresh" },
    { key: "strict_robots", label: "Strict Robots" },
  ];

  return (
    <div className="flex min-h-0 flex-col gap-2">
      <Card>
        <CardHeader>
          <h2 className="text-[11px] font-bold uppercase text-muted-foreground">Engine Mode</h2>
        </CardHeader>
        <CardContent className="space-y-1">
          {engineModes.map((item) => {
            const Icon = item.icon;
            const active = item.value === mode;
            return (
              <button
                type="button"
                key={item.value}
                onClick={() => onMode(item.value)}
                className={cn(
                  "flex w-full items-center gap-3 rounded px-3 py-2 text-left text-sm transition-colors",
                  active
                    ? "border border-primary/20 bg-primary/10 font-semibold text-primary"
                    : "text-muted-foreground hover:bg-surface-container-low hover:text-foreground",
                )}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </button>
            );
          })}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <h2 className="text-[11px] font-bold uppercase text-muted-foreground">Runtime Options</h2>
        </CardHeader>
        <CardContent className="space-y-3">
          {runtimeOptions.map((option) => (
            <div key={option.key} className="flex items-center justify-between gap-3 text-sm">
              <span>{option.label}</span>
              <Toggle enabled={options[option.key]} onClick={() => onToggle(option.key)} />
            </div>
          ))}
        </CardContent>
      </Card>

      <Button variant="outline" className="mt-auto" onClick={onEvidence}>
        <Archive className="h-4 w-4" />
        Evidence Drawer
      </Button>
    </div>
  );
}

function stepIcon(label: string) {
  const normalized = label.toLowerCase();
  if (normalized.includes("cache")) return Database;
  if (normalized.includes("robots")) return ShieldCheck;
  if (normalized.includes("fetch")) return RefreshCw;
  if (normalized.includes("extract")) return FileJson;
  if (normalized.includes("store")) return Save;
  if (normalized.includes("pi")) return Code2;
  return CircleCheck;
}

function TimelinePanel({ run, loading }: { run: RunPayload | null; loading: boolean }) {
  const steps = run?.execution_path ?? [];
  return (
    <Card className="flex min-h-0 flex-col overflow-hidden">
      <CardHeader className="flex flex-row items-center justify-between bg-surface-container-low">
        <div className="flex items-center gap-2">
          <Activity className="h-4 w-4 text-primary" />
          <h2 className="font-semibold">Live Execution Timeline</h2>
        </div>
        <StatusChip tone={run?.status === "failed" ? "warning" : loading ? "primary" : run ? "success" : "default"}>
          <Circle className="h-2 w-2 fill-current" />
          {loading ? "Running" : run?.status ?? "Idle"}
        </StatusChip>
      </CardHeader>
      <CardContent className="flex-1 overflow-y-auto p-6 custom-scrollbar">
        {!steps.length ? (
          <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
            No run evidence yet.
          </div>
        ) : (
          <div className="relative space-y-7">
            <div className="absolute bottom-3 left-4 top-3 w-px bg-outline-variant/60" />
            {steps.map((step, index) => {
              const Icon = stepIcon(step.label);
              const failed = ["failed", "blocked"].includes(step.status);
              const skipped = step.status === "skipped";
              return (
                <div key={`${step.label}-${index}`} className={cn("relative flex items-start gap-4", skipped && "opacity-60")}>
                  <div
                    className={cn(
                      "z-10 flex h-8 w-8 items-center justify-center rounded-full",
                      failed && "bg-error text-white",
                      skipped && "bg-surface-container-highest text-muted-foreground",
                      !failed && !skipped && "bg-secondary text-white",
                    )}
                  >
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className={cn("flex-1 rounded border p-3", failed ? "border-error/30 bg-error/5" : "border-outline-variant bg-background")}>
                    <div className="mb-1 flex items-start justify-between gap-3">
                      <h3 className={cn("text-sm font-bold", failed && "text-error")}>{step.label}</h3>
                      {typeof step.duration_ms === "number" ? (
                        <span className="text-[11px] font-bold text-muted-foreground">{step.duration_ms}ms</span>
                      ) : null}
                    </div>
                    <p className="text-sm text-muted-foreground">{step.detail || step.status}</p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function ResultPanel({ run, selectedTab, onTab }: { run: RunPayload | null; selectedTab: ResultTab; onTab: (tab: ResultTab) => void }) {
  const metadataRows = useMemo(() => {
    if (!run) return [];
    return Object.entries(run.metadata).map(([key, value]) => [formatLabel(key), stringify(value)] as const);
  }, [run]);

  return (
    <div className="flex min-h-0 flex-col gap-2">
      <Card className="flex min-h-0 flex-1 flex-col overflow-hidden">
        <div className="flex shrink-0 items-center gap-1 overflow-x-auto border-b border-outline-variant bg-surface-container-low p-1 custom-scrollbar">
          {resultTabs.map((tab) => (
            <button
              type="button"
              key={tab}
              onClick={() => onTab(tab)}
              className={cn(
                "rounded-t px-4 py-1.5 text-xs font-bold transition-colors",
                selectedTab === tab
                  ? "border-x border-t border-outline-variant bg-surface text-primary"
                  : "text-muted-foreground hover:bg-surface-container",
              )}
            >
              {tab}
            </button>
          ))}
        </div>
        <div className="flex-1 overflow-y-auto bg-background p-4 custom-scrollbar">
          {run ? <ResultTabContent run={run} tab={selectedTab} /> : <EmptyResult />}
        </div>
      </Card>

      <Card className="h-[34%] min-h-48 overflow-hidden">
        <CardHeader className="flex flex-row items-center justify-between bg-surface-container-low py-2">
          <h2 className="text-[11px] font-bold uppercase tracking-wide text-muted-foreground">Extraction Details</h2>
          {run ? <StatusChip tone={run.status === "failed" ? "warning" : "success"}>{run.status}</StatusChip> : <StatusChip>Idle</StatusChip>}
        </CardHeader>
        <CardContent className="grid h-[calc(100%-41px)] grid-cols-2 gap-x-4 gap-y-2 overflow-y-auto custom-scrollbar">
          {metadataRows.length ? (
            metadataRows.map(([label, value]) => (
              <div key={label} className="min-w-0">
                <p className="text-[10px] font-bold uppercase text-muted-foreground">{label}</p>
                <p className={cn("truncate text-sm", label === "Cache Status" && "font-bold text-primary")} title={value}>
                  {value}
                </p>
              </div>
            ))
          ) : (
            <p className="col-span-2 text-sm text-muted-foreground">Run metadata will appear after extraction.</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function ResultTabContent({ run, tab }: { run: RunPayload; tab: ResultTab }) {
  if (run.status === "failed") {
    return (
      <div className="flex items-start gap-3 rounded border border-error/30 bg-error/5 p-3 text-sm text-error">
        <TriangleAlert className="mt-0.5 h-4 w-4" />
        {run.error || "Run failed."}
      </div>
    );
  }
  if (tab === "Clean") return <pre className="whitespace-pre-wrap text-sm leading-6">{run.result.clean || "No extracted text."}</pre>;
  if (tab === "Markdown") return <pre className="whitespace-pre-wrap text-sm leading-6">{run.result.markdown || "Markdown output disabled."}</pre>;
  if (tab === "JSON") return <pre className="text-xs leading-5">{JSON.stringify(run.result.json ?? {}, null, 2)}</pre>;
  if (tab === "Screenshots") {
    return <p className="text-sm text-muted-foreground">No screenshot artifact was produced by the current HTTP extraction engine.</p>;
  }
  if (tab === "Trace") return <pre className="text-xs leading-5">{JSON.stringify(run.execution_path, null, 2)}</pre>;
  return <pre className="whitespace-pre-wrap text-xs leading-5">{run.result.raw || "No raw response stored."}</pre>;
}

function EmptyResult() {
  return (
    <div className="flex h-full items-center justify-center text-muted-foreground">
      <div className="flex flex-col items-center gap-4 opacity-70">
        <LoaderCircle className="h-10 w-10" />
        <p className="text-sm">Run a target to produce extraction output.</p>
      </div>
    </div>
  );
}

function HistoryDrawer({
  open,
  runs,
  loading,
  onClose,
  onSelect,
}: {
  open: boolean;
  runs: RunSummary[];
  loading: boolean;
  onClose: () => void;
  onSelect: (run: RunSummary) => void;
}) {
  if (!open) return null;
  return (
    <div className="fixed bottom-24 right-6 z-30 w-96 overflow-hidden rounded-lg border border-outline-variant bg-surface shadow-xl">
      <div className="flex items-center justify-between border-b border-outline-variant bg-surface-container-low px-3 py-2">
        <h2 className="text-sm font-bold">Run History</h2>
        <button type="button" onClick={onClose} className="text-xs font-bold uppercase text-muted-foreground hover:text-foreground">
          Close
        </button>
      </div>
      <div className="max-h-96 overflow-y-auto p-2 custom-scrollbar">
        {loading ? <p className="p-3 text-sm text-muted-foreground">Loading runs...</p> : null}
        {!loading && !runs.length ? <p className="p-3 text-sm text-muted-foreground">No persisted runs yet.</p> : null}
        {runs.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => onSelect(item)}
            className="mb-2 w-full rounded border border-outline-variant bg-background p-3 text-left hover:border-primary/50"
          >
            <div className="flex items-center justify-between gap-3">
              <span className="min-w-0 truncate text-sm font-bold">{item.target}</span>
              <StatusChip tone={item.status === "failed" ? "warning" : "success"}>{item.status}</StatusChip>
            </div>
            <div className="mt-2 flex items-center gap-3 text-[11px] text-muted-foreground">
              <span>{item.mode}</span>
              <span>{item.cache_status ?? "cache unknown"}</span>
              <span>{new Date(item.created_at).toLocaleString()}</span>
            </div>
            {item.error ? <p className="mt-2 text-xs text-error">{item.error}</p> : null}
          </button>
        ))}
      </div>
    </div>
  );
}

export function RunConsole() {
  const [target, setTarget] = useState("");
  const [mode, setMode] = useState("auto");
  const [options, setOptions] = useState<RunOptions>(defaultOptions);
  const [run, setRun] = useState<RunPayload | null>(null);
  const [selectedTab, setSelectedTab] = useState<ResultTab>("Clean");
  const [historyOpen, setHistoryOpen] = useState(false);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [runHistory, setRunHistory] = useState<RunSummary[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    getLatestRun()
      .then((latest) => {
        if (!mounted || !latest) return;
        setRun(latest);
        setTarget(latest.normalized_url);
        setMode(latest.mode || "auto");
        if (latest.options) setOptions({ ...defaultOptions, ...latest.options });
      })
      .catch((exc: Error) => mounted && setError(exc.message));
    return () => {
      mounted = false;
    };
  }, []);

  async function submitRun() {
    setLoading(true);
    setError(null);
    try {
      const nextRun = await createRun(target, mode, options);
      setRun(nextRun);
      setTarget(nextRun.normalized_url);
    } catch (exc) {
      setError(exc instanceof Error ? exc.message : "Run failed.");
    } finally {
      setLoading(false);
    }
  }

  function cycleMode() {
    const currentIndex = engineModes.findIndex((item) => item.value === mode);
    const next = engineModes[(currentIndex + 1) % engineModes.length];
    setMode(next.value);
  }

  async function openHistory() {
    setHistoryOpen(true);
    setHistoryLoading(true);
    setError(null);
    try {
      setRunHistory(await listRuns());
    } catch (exc) {
      setError(exc instanceof Error ? exc.message : "History load failed.");
    } finally {
      setHistoryLoading(false);
    }
  }

  async function selectHistoryRun(item: RunSummary) {
    setHistoryLoading(true);
    setError(null);
    try {
      const selected = await getRun(item.id);
      setRun(selected);
      setTarget(selected.normalized_url);
      setMode(selected.mode || "auto");
      setSelectedTab("Clean");
      setHistoryOpen(false);
    } catch (exc) {
      setError(exc instanceof Error ? exc.message : "Run load failed.");
    } finally {
      setHistoryLoading(false);
    }
  }

  return (
    <AppShell active="Run" title="Run Console" searchPlaceholder="Filter executions...">
      <div className="flex h-full flex-col gap-2 p-4">
        <section className="flex items-center gap-3 rounded border border-outline-variant bg-surface p-3">
          <div className="relative flex-1">
            <Globe className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
            <input
              className="h-12 w-full rounded border border-outline-variant bg-background pl-12 pr-4 text-base outline-none transition-colors focus:border-primary"
              value={target}
              onChange={(event) => setTarget(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") void submitRun();
              }}
              placeholder="Paste URL or domain"
            />
          </div>
          <div className="flex shrink-0 rounded border border-outline-variant bg-background">
            <button
              type="button"
              onClick={cycleMode}
              className="flex h-12 items-center gap-2 border-r border-outline-variant px-4 text-xs font-bold uppercase text-muted-foreground hover:bg-surface-container"
              title="Cycle extraction mode"
            >
              Mode: {mode}
              <ChevronRight className="h-4 w-4 rotate-90" />
            </button>
            <Button className="h-12 rounded-l-none px-6" onClick={() => void submitRun()} disabled={loading || !target.trim()}>
              {loading ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
              {loading ? "Running" : "Run"}
            </Button>
          </div>
        </section>

        {error ? (
          <div className="rounded border border-error/30 bg-error/5 px-3 py-2 text-sm text-error">{error}</div>
        ) : null}

        <ExecutionPath steps={run?.execution_path ?? []} />

        <div className="grid min-h-0 flex-1 grid-cols-12 gap-2">
          <aside className="col-span-2 min-h-0">
            <ModePanel
              mode={mode}
              options={options}
              onMode={setMode}
              onToggle={(key) => setOptions((current) => ({ ...current, [key]: !current[key] }))}
              onEvidence={() => setSelectedTab("Trace")}
            />
          </aside>
          <section className="col-span-4 min-h-0">
            <TimelinePanel run={run} loading={loading} />
          </section>
          <section className="col-span-6 min-h-0">
            <ResultPanel run={run} selectedTab={selectedTab} onTab={setSelectedTab} />
          </section>
        </div>

        <HistoryDrawer
          open={historyOpen}
          runs={runHistory}
          loading={historyLoading}
          onClose={() => setHistoryOpen(false)}
          onSelect={(item) => void selectHistoryRun(item)}
        />

        <Button
          className="fixed bottom-6 right-6 h-14 w-14 rounded-full shadow-lg"
          size="icon"
          aria-label="View history"
          onClick={() => void openHistory()}
        >
          <History className="h-6 w-6" />
        </Button>
      </div>
    </AppShell>
  );
}

function formatLabel(key: string) {
  return key.replaceAll("_", " ");
}

function stringify(value: unknown) {
  if (value === null || typeof value === "undefined") return "";
  if (typeof value === "string") return value;
  if (typeof value === "number" || typeof value === "boolean") return String(value);
  return JSON.stringify(value);
}
