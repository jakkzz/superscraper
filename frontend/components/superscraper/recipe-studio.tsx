"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Camera,
  CheckCircle2,
  Circle,
  Code2,
  Download,
  Edit,
  FileJson,
  Filter,
  Fullscreen,
  Image as ImageIcon,
  Link2,
  ListPlus,
  Lock,
  MoreVertical,
  Pause,
  PlayCircle,
  RefreshCw,
  RotateCcw,
  Square,
  Terminal,
  TriangleAlert,
  Video,
} from "lucide-react";

import { AppShell } from "@/components/superscraper/app-shell";
import { StatusChip } from "@/components/superscraper/status-chip";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  getActiveRecipe,
  replayRecipe,
  saveRecipe,
  type ExtractedRow,
  type RecipePayload,
  type RecipeStep,
  type RunPayload,
} from "@/lib/api";
import { cn } from "@/lib/utils";

type DataTab = "Data" | "Step" | "Selectors" | "JSON";
type BrowserView = "Screenshot" | "DOM Outline" | "Text Preview";

function TogglePill({ label, enabled, onClick }: { label: string; enabled: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "flex items-center gap-2 rounded border border-outline-variant/40 bg-surface-container-low px-2 py-1",
        !enabled && "opacity-60",
      )}
    >
      <span className="text-[10px] font-bold text-muted-foreground">{label}</span>
      <span className={cn("flex h-4 w-8 items-center rounded-full px-0.5", enabled ? "bg-primary" : "bg-outline-variant")}>
        <span className={cn("h-3 w-3 rounded-full bg-white", enabled ? "ml-auto" : "mr-auto")} />
      </span>
    </button>
  );
}

function StudioToolbar({
  recipe,
  name,
  url,
  headless,
  auth,
  loading,
  onName,
  onUrl,
  onHeadless,
  onAuth,
  onReplay,
  onStart,
  onSave,
}: {
  recipe: RecipePayload | null;
  name: string;
  url: string;
  headless: boolean;
  auth: boolean;
  loading: boolean;
  onName: (value: string) => void;
  onUrl: (value: string) => void;
  onHeadless: () => void;
  onAuth: () => void;
  onReplay: () => void;
  onStart: () => void;
  onSave: () => void;
}) {
  const statuses = recipe?.status ?? [];
  return (
    <section className="flex h-16 shrink-0 items-center justify-between border-b border-outline-variant bg-surface px-6">
      <div className="flex min-w-0 items-center gap-6">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <input
              value={name}
              onChange={(event) => onName(event.target.value)}
              className="w-56 border-0 bg-transparent p-0 font-bold outline-none"
              placeholder="Recipe name"
            />
            {recipe ? (
              <span className="rounded border border-outline-variant px-1.5 text-[10px] font-medium uppercase text-muted-foreground">
                saved
              </span>
            ) : null}
          </div>
          <div className="mt-1 flex items-center gap-1.5">
            <Link2 className="h-3.5 w-3.5 text-muted-foreground" />
            <input
              className="w-64 border-0 bg-transparent p-0 text-[11px] font-medium text-primary outline-none"
              value={url}
              onChange={(event) => onUrl(event.target.value)}
              placeholder="https://example.com"
            />
          </div>
        </div>
        <div className="h-8 w-px bg-outline-variant" />
        <div className="flex max-w-xl flex-wrap items-center gap-2">
          {statuses.length ? statuses.map((status) => <StatusChip key={status} tone={status.includes("passed") ? "success" : "default"}>{status.replaceAll("_", " ")}</StatusChip>) : <StatusChip>Unsaved</StatusChip>}
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-4">
        <div className="flex items-center gap-2">
          <TogglePill label="HEADLESS" enabled={headless} onClick={onHeadless} />
          <TogglePill label="AUTH" enabled={auth} onClick={onAuth} />
        </div>
        <div className="flex items-center gap-2">
          <Button variant="secondary" onClick={onReplay} disabled={!recipe || loading}>
            <RotateCcw className="h-4 w-4" />
            Replay
          </Button>
          <Button onClick={onStart} disabled={loading || !url.trim()}>
            <Video className="h-4 w-4" />
            {loading ? "Running" : "Start Session"}
          </Button>
          <Button variant="outline" onClick={onSave} disabled={loading || !url.trim()}>
            Save Recipe
          </Button>
        </div>
      </div>
    </section>
  );
}

function BrowserChrome({ url }: { url: string }) {
  return (
    <>
      <div className="flex shrink-0 items-center gap-4 rounded-t-lg border-x border-t border-outline-variant bg-white px-4 py-2 shadow-sm">
        <div className="flex gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-error/40" />
          <span className="h-2.5 w-2.5 rounded-full bg-amber-500/40" />
          <span className="h-2.5 w-2.5 rounded-full bg-secondary/40" />
        </div>
        <div className="flex min-w-0 flex-1 items-center gap-2 rounded border border-outline-variant/40 bg-surface-container-low px-3 py-1">
          <Lock className="h-4 w-4 text-muted-foreground" />
          <span className="truncate text-sm text-muted-foreground">{url || "No target loaded"}</span>
        </div>
        <RefreshCw className="h-4 w-4 text-muted-foreground" />
        <MoreVertical className="h-4 w-4 text-muted-foreground" />
      </div>
    </>
  );
}

function BrowserWorkbench({
  run,
  url,
  selectedView,
  onView,
  onRefresh,
}: {
  run: RunPayload | null;
  url: string;
  selectedView: BrowserView;
  onView: (view: BrowserView) => void;
  onRefresh: () => void;
}) {
  const rows = run?.result.rows ?? [];
  return (
    <section className="flex min-h-0 flex-col overflow-hidden border-r border-outline-variant bg-surface-container p-4">
      <BrowserChrome url={run?.metadata.final_url ? String(run.metadata.final_url) : url} />
      <div className="flex shrink-0 items-center justify-between border-x border-b border-outline-variant bg-surface-container-low px-4 py-1.5">
        <div className="flex items-center gap-4">
          {(["Screenshot", "DOM Outline", "Text Preview"] as BrowserView[]).map((view) => (
            <button
              key={view}
              type="button"
              onClick={() => onView(view)}
              className={cn(
                "flex items-center gap-1 text-[10px] font-bold uppercase",
                selectedView === view ? "text-primary" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {view === "Screenshot" ? <ImageIcon className="h-4 w-4" /> : view === "DOM Outline" ? <Code2 className="h-4 w-4" /> : <FileJson className="h-4 w-4" />}
              {view}
            </button>
          ))}
        </div>
        <button type="button" onClick={onRefresh} className="text-muted-foreground hover:text-primary" title="Refresh extraction evidence">
          <RefreshCw className="h-4 w-4" />
        </button>
      </div>
      <div className="relative flex-1 overflow-hidden border-x border-b border-outline-variant bg-white shadow-inner">
        {run ? (
          <BrowserContent run={run} rows={rows} selectedView={selectedView} />
        ) : (
          <div className="flex h-full items-center justify-center p-6 text-sm text-muted-foreground">
            Start a session to capture live extraction evidence for this target.
          </div>
        )}
      </div>
    </section>
  );
}

function BrowserContent({ run, rows, selectedView }: { run: RunPayload; rows: ExtractedRow[]; selectedView: BrowserView }) {
  if (run.status === "failed") {
    return (
      <div className="m-6 flex items-start gap-3 rounded border border-error/30 bg-error/5 p-3 text-sm text-error">
        <TriangleAlert className="mt-0.5 h-4 w-4" />
        {run.error || "Extraction failed."}
      </div>
    );
  }
  if (selectedView === "DOM Outline") {
    const outline = Array.isArray(run.result.json?.dom_outline) ? run.result.json.dom_outline : [];
    return (
      <div className="h-full overflow-y-auto p-6 custom-scrollbar">
        <h3 className="mb-4 text-sm font-bold">DOM Outline</h3>
        {outline.length ? (
          <div className="space-y-2">
            {outline.map((entry, index) => {
              const item = entry as { tag?: string; text?: string };
              return (
                <div key={`${item.tag}-${index}`} className="rounded border border-outline-variant bg-surface-container-low p-2 text-xs">
                  <span className="mr-2 font-bold uppercase text-primary">{item.tag}</span>
                  {item.text}
                </div>
              );
            })}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">No headings were found in the fetched document.</p>
        )}
      </div>
    );
  }
  if (selectedView === "Text Preview") {
    return <pre className="h-full overflow-y-auto whitespace-pre-wrap p-6 text-xs leading-5 custom-scrollbar">{run.result.clean || "No text extracted."}</pre>;
  }
  return (
    <div className="h-full overflow-y-auto p-6 custom-scrollbar">
      <div className="mb-4 flex items-center gap-3 rounded bg-surface-container-low p-2">
        <div className="flex h-6 w-6 items-center justify-center bg-primary text-xs font-bold text-white">S</div>
        <div className="min-w-0">
          <div className="truncate text-xs font-bold uppercase">{String(run.result.json?.title || run.normalized_url)}</div>
          <div className="truncate text-[10px] text-muted-foreground">{run.normalized_url}</div>
        </div>
      </div>
      {rows.length ? (
        <div className="space-y-3">
          {rows.slice(0, 20).map((row) => (
            <div key={`${row.rank}-${row.source_url}`} className="flex items-start gap-3 rounded border border-outline-variant/40 p-2">
              <span className="mt-0.5 w-6 text-xs text-muted-foreground">{row.rank}.</span>
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-medium text-black">{row.title}</div>
                <div className="mt-1 truncate text-[10px] text-muted-foreground">{row.domain || row.source_url}</div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">The fetched document did not expose anchor rows.</p>
      )}
    </div>
  );
}

function RecipeStepCard({ step, active, onClick }: { step: RecipeStep; active: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "w-full rounded-lg p-4 text-left shadow-sm transition-colors",
        active ? "border-2 border-primary bg-primary/5 shadow-md" : "border border-outline-variant bg-white hover:border-primary/50",
      )}
    >
      <div className="mb-2 flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <span
            className={cn(
              "flex h-6 w-6 items-center justify-center rounded-lg text-[11px] font-bold",
              active ? "bg-primary text-white" : "bg-surface-container-highest text-muted-foreground",
            )}
          >
            {step.position}
          </span>
          <div className={cn("text-sm font-bold", active && "text-primary")}>{step.action}</div>
        </div>
        <div className="flex items-center gap-2 text-muted-foreground">
          {active ? <Edit className="h-4 w-4 text-primary" /> : null}
          <ListPlus className="h-4 w-4" />
        </div>
      </div>
      <div className="space-y-2 pl-9">
        <div className={cn("rounded p-2 text-[11px]", active ? "border border-primary/10 bg-white/60 text-primary" : "bg-surface-container-low text-muted-foreground")}>
          {step.selector || step.attribute || step.output_key}
        </div>
        <div className="flex flex-wrap items-center gap-3 text-[10px]">
          <span className={cn("font-bold", step.status === "success" ? "text-secondary" : "text-muted-foreground")}>{step.status}</span>
          {typeof step.duration_ms === "number" ? <span className="text-muted-foreground">{step.duration_ms}ms</span> : null}
          {step.output_key ? <span className="text-muted-foreground">{step.attribute} -&gt; {step.output_key}</span> : null}
        </div>
        {step.value_preview ? (
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded border border-outline-variant bg-surface-container-highest">
              <ImageIcon className="h-4 w-4 text-muted-foreground" />
            </div>
            <div className="min-w-0">
              <div className="text-[10px] font-medium text-muted-foreground">Value preview</div>
              <div className="truncate text-[11px] text-foreground">{step.value_preview}</div>
            </div>
          </div>
        ) : null}
      </div>
    </button>
  );
}

function RecipeStepList({
  steps,
  selectedStep,
  filter,
  onSelect,
  onFilter,
  onAddStep,
}: {
  steps: RecipeStep[];
  selectedStep: RecipeStep | null;
  filter: string;
  onSelect: (step: RecipeStep) => void;
  onFilter: (value: string) => void;
  onAddStep: () => void;
}) {
  return (
    <section className="flex min-h-0 flex-col overflow-hidden border-r border-outline-variant bg-surface">
      <div className="shrink-0 border-b border-outline-variant bg-surface p-4">
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2 className="font-bold">Recipe Steps</h2>
          <button
            type="button"
            onClick={onAddStep}
            className="flex items-center gap-1 rounded p-1 text-[11px] font-bold uppercase text-primary hover:bg-primary/5"
          >
            <ListPlus className="h-4 w-4" />
            Add Step
          </button>
        </div>
        <div className="flex items-center gap-2 rounded border border-outline-variant/40 bg-surface-container-low p-2">
          <Filter className="h-4 w-4 text-muted-foreground" />
          <input
            className="w-full border-0 bg-transparent p-0 text-[11px] outline-none"
            placeholder="Filter steps..."
            value={filter}
            onChange={(event) => onFilter(event.target.value)}
          />
        </div>
      </div>
      <div className="flex-1 space-y-3 overflow-y-auto bg-surface-container-low/40 p-3 custom-scrollbar">
        {steps.length ? (
          steps.map((step) => <RecipeStepCard key={step.id} step={step} active={selectedStep?.id === step.id} onClick={() => onSelect(step)} />)
        ) : (
          <div className="rounded border border-outline-variant bg-white p-4 text-sm text-muted-foreground">
            Save or replay a URL to generate deterministic recipe steps.
          </div>
        )}
      </div>
    </section>
  );
}

function DataPanel({ run, selectedStep, tab, onTab }: { run: RunPayload | null; selectedStep: RecipeStep | null; tab: DataTab; onTab: (tab: DataTab) => void }) {
  const tabs: DataTab[] = ["Data", "Step", "Selectors", "JSON"];
  return (
    <section className="flex min-h-0 flex-col overflow-hidden bg-surface">
      <div className="flex shrink-0 border-b border-outline-variant bg-surface">
        {tabs.map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => onTab(item)}
            className={cn(
              "flex-1 border-b-2 py-3 text-[11px] font-bold uppercase tracking-widest",
              tab === item ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground",
            )}
          >
            {item}
          </button>
        ))}
      </div>
      <div className="flex-1 overflow-y-auto p-4 custom-scrollbar">
        {tab === "Data" ? <DataTabContent run={run} /> : null}
        {tab === "Step" ? <StepTabContent step={selectedStep} /> : null}
        {tab === "Selectors" ? <SelectorsTabContent run={run} /> : null}
        {tab === "JSON" ? <pre className="text-xs leading-5">{JSON.stringify(run?.result.json ?? {}, null, 2)}</pre> : null}
      </div>
      <ReplayLog run={run} />
    </section>
  );
}

function DataTabContent({ run }: { run: RunPayload | null }) {
  const rows = run?.result.rows ?? [];
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3">
        <Card className="bg-surface-container-low">
          <CardContent>
            <p className="mb-1 text-[10px] font-bold uppercase text-muted-foreground">Confidence</p>
            <p className="text-lg font-bold text-secondary">{run ? `${String(run.metadata.confidence_score ?? 0)}%` : "0%"}</p>
          </CardContent>
        </Card>
        <Card className="bg-surface-container-low">
          <CardContent>
            <p className="mb-1 text-[10px] font-bold uppercase text-muted-foreground">Schema Status</p>
            <p className="flex items-center gap-1 text-[11px] font-bold text-primary">
              <CheckCircle2 className="h-3.5 w-3.5" />
              {run ? "Validated" : "Waiting"}
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="space-y-3">
        <h3 className="text-[11px] font-bold uppercase tracking-wide text-muted-foreground">Variables</h3>
        <div className="divide-y divide-outline-variant/40 rounded border border-outline-variant bg-white">
          <ValueRow label="title" value={String(run?.result.json?.title ?? "")} />
          <ValueRow label="source_url" value={run?.normalized_url ?? ""} />
          <ValueRow label="content_hash" value={String(run?.metadata.content_hash ?? "")} />
        </div>
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-[11px] font-bold uppercase tracking-wide text-muted-foreground">Table: extracted links</h3>
          <div className="flex gap-2 text-muted-foreground">
            <Download className="h-4 w-4" />
            <Fullscreen className="h-4 w-4" />
          </div>
        </div>
        <div className="overflow-x-auto rounded border border-outline-variant bg-white custom-scrollbar">
          <table className="w-full min-w-[460px] border-collapse text-left">
            <thead className="border-b border-outline-variant bg-surface-container-low text-[10px] uppercase text-muted-foreground">
              <tr>
                <th className="border-r border-outline-variant/40 px-2 py-2">rk</th>
                <th className="border-r border-outline-variant/40 px-2 py-2">title</th>
                <th className="border-r border-outline-variant/40 px-2 py-2">domain</th>
                <th className="px-2 py-2">url</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/40 text-[11px]">
              {rows.length ? (
                rows.slice(0, 20).map((row) => (
                  <tr key={`${row.rank}-${row.source_url}`}>
                    <td className="border-r border-outline-variant/40 px-2 py-1.5 text-muted-foreground">{row.rank}</td>
                    <td className="max-w-[120px] truncate border-r border-outline-variant/40 px-2 py-1.5 font-medium">{row.title}</td>
                    <td className="max-w-[90px] truncate border-r border-outline-variant/40 px-2 py-1.5 text-primary">{row.domain}</td>
                    <td className="max-w-[160px] truncate px-2 py-1.5 text-primary">{row.source_url}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td className="px-2 py-3 text-muted-foreground" colSpan={4}>
                    No extracted link rows yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function ValueRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="p-2.5">
      <p className="text-[10px] text-muted-foreground">{label}</p>
      <p className="truncate text-sm font-medium">{value || "empty"}</p>
    </div>
  );
}

function StepTabContent({ step }: { step: RecipeStep | null }) {
  if (!step) return <p className="text-sm text-muted-foreground">Select a recipe step to inspect it.</p>;
  return (
    <div className="space-y-3 text-sm">
      {Object.entries(step).map(([key, value]) => (
        <div key={key} className="rounded border border-outline-variant bg-surface-container-low p-2">
          <p className="text-[10px] font-bold uppercase text-muted-foreground">{key.replaceAll("_", " ")}</p>
          <p className="break-all">{String(value ?? "")}</p>
        </div>
      ))}
    </div>
  );
}

function SelectorsTabContent({ run }: { run: RunPayload | null }) {
  const links = run?.result.links ?? [];
  return (
    <div className="space-y-2">
      {links.length ? (
        links.slice(0, 30).map((link, index) => (
          <div key={`${link.href}-${index}`} className="rounded border border-outline-variant bg-surface-container-low p-2 text-xs">
            <p className="font-bold">{link.text}</p>
            <p className="break-all text-primary">{link.href}</p>
          </div>
        ))
      ) : (
        <p className="text-sm text-muted-foreground">No link selectors captured yet.</p>
      )}
    </div>
  );
}

function ReplayLog({ run }: { run: RunPayload | null }) {
  const trace = run?.execution_path ?? [];
  return (
    <div className="flex h-32 shrink-0 flex-col border-t border-outline-variant bg-inverse-surface text-inverse-on-surface">
      <div className="flex items-center justify-between border-b border-white/10 bg-black/30 px-3 py-1.5">
        <div className="flex items-center gap-2">
          <Terminal className="h-3.5 w-3.5" />
          <span className="text-[10px] font-bold uppercase tracking-widest text-white/60">Replay Log</span>
        </div>
        <PlayCircle className="h-3.5 w-3.5 text-white/40" />
      </div>
      <div className="flex-1 space-y-1 overflow-y-auto p-3 text-[10px] custom-scrollbar">
        {trace.length ? (
          trace.map((step, index) => (
            <div key={`${step.label}-${index}`} className="flex gap-2">
              <span className={step.status === "failed" ? "text-error" : "text-secondary"}>[{String(step.duration_ms ?? 0)}ms]</span>
              <span className="text-white/70">{step.label}: {step.detail || step.status}</span>
            </div>
          ))
        ) : (
          <div className="text-white/50">No replay events yet.</div>
        )}
      </div>
    </div>
  );
}

export function RecipeStudio() {
  const [recipe, setRecipe] = useState<RecipePayload | null>(null);
  const [name, setName] = useState("");
  const [url, setUrl] = useState("");
  const [selectedStepId, setSelectedStepId] = useState<string | null>(null);
  const [tab, setTab] = useState<DataTab>("Data");
  const [browserView, setBrowserView] = useState<BrowserView>("Screenshot");
  const [stepFilter, setStepFilter] = useState("");
  const [headless, setHeadless] = useState(true);
  const [auth, setAuth] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    getActiveRecipe()
      .then((active) => {
        if (!mounted || !active) return;
        applyRecipe(active);
      })
      .catch((exc: Error) => mounted && setError(exc.message));
    return () => {
      mounted = false;
    };
  }, []);

  const latestRun = recipe?.latest_run ?? null;
  const selectedStep = useMemo(
    () => recipe?.steps.find((step) => step.id === selectedStepId) ?? recipe?.steps[0] ?? null,
    [recipe?.steps, selectedStepId],
  );
  const visibleSteps = useMemo(() => {
    const needle = stepFilter.trim().toLowerCase();
    const steps = recipe?.steps ?? [];
    if (!needle) return steps;
    return steps.filter((step) =>
      [step.action, step.selector, step.attribute, step.output_key, step.status, step.value_preview]
        .some((value) => value.toLowerCase().includes(needle)),
    );
  }, [recipe?.steps, stepFilter]);

  function applyRecipe(nextRecipe: RecipePayload) {
    setRecipe(nextRecipe);
    setName(nextRecipe.name);
    setUrl(nextRecipe.url);
    setSelectedStepId(nextRecipe.steps[0]?.id ?? null);
  }

  function currentStepInput() {
    return (recipe?.steps ?? []).map((step) => ({
      position: step.position,
      action: step.action,
      selector: step.selector,
      attribute: step.attribute,
      output_key: step.output_key,
      required: step.required,
      status: step.status,
      duration_ms: step.duration_ms,
      value_preview: step.value_preview,
    }));
  }

  async function persistRecipe(status = recipe?.status ?? ["saved"]) {
    setLoading(true);
    setError(null);
    try {
      const saved = await saveRecipe({
        id: recipe?.id,
        name: name.trim() || url.trim(),
        url,
        status,
        steps: currentStepInput(),
      });
      applyRecipe(saved);
    } catch (exc) {
      setError(exc instanceof Error ? exc.message : "Save failed.");
    } finally {
      setLoading(false);
    }
  }

  async function startSession() {
    setLoading(true);
    setError(null);
    try {
      const saved = recipe ?? await saveRecipe({ name: name.trim() || url.trim(), url, status: ["recording"], steps: [] });
      const run = await replayRecipe(saved.id);
      const refreshed = await getActiveRecipe();
      if (refreshed) applyRecipe(refreshed);
      else applyRecipe({ ...saved, latest_run: run });
    } catch (exc) {
      setError(exc instanceof Error ? exc.message : "Session failed.");
    } finally {
      setLoading(false);
    }
  }

  async function replay() {
    if (!recipe) return;
    setLoading(true);
    setError(null);
    try {
      await replayRecipe(recipe.id);
      const refreshed = await getActiveRecipe();
      if (refreshed) applyRecipe(refreshed);
    } catch (exc) {
      setError(exc instanceof Error ? exc.message : "Replay failed.");
    } finally {
      setLoading(false);
    }
  }

  async function refreshEvidence() {
    if (recipe) await replay();
    else await startSession();
  }

  async function addStep() {
    if (!url.trim()) {
      setError("Add a recipe URL before creating steps.");
      return;
    }
    const nextPosition = (recipe?.steps.length ?? 0) + 1;
    setLoading(true);
    setError(null);
    try {
      const saved = await saveRecipe({
        id: recipe?.id,
        name: name.trim() || url.trim(),
        url,
        status: recipe?.status ?? ["saved"],
        steps: [
          ...currentStepInput(),
          {
            position: nextPosition,
            action: "Manual Step",
            selector: "",
            attribute: "",
            output_key: `field_${nextPosition}`,
            required: false,
            status: "pending",
            duration_ms: null,
            value_preview: "",
          },
        ],
      });
      applyRecipe(saved);
      setSelectedStepId(saved.steps.at(-1)?.id ?? null);
    } catch (exc) {
      setError(exc instanceof Error ? exc.message : "Step creation failed.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AppShell active="Recipes" title="Recipe Workbench" searchPlaceholder="Search Recipes...">
      <div className="flex h-full flex-col">
        <StudioToolbar
          recipe={recipe}
          name={name}
          url={url}
          headless={headless}
          auth={auth}
          loading={loading}
          onName={setName}
          onUrl={setUrl}
          onHeadless={() => setHeadless((value) => !value)}
          onAuth={() => setAuth((value) => !value)}
          onReplay={() => void replay()}
          onStart={() => void startSession()}
          onSave={() => void persistRecipe()}
        />
        {error ? <div className="border-b border-error/30 bg-error/5 px-4 py-2 text-sm text-error">{error}</div> : null}
        <div className="grid min-h-0 flex-1 grid-cols-[1fr_380px_340px] overflow-hidden bg-surface">
          <BrowserWorkbench run={latestRun} url={url} selectedView={browserView} onView={setBrowserView} onRefresh={() => void refreshEvidence()} />
          <RecipeStepList
            steps={visibleSteps}
            selectedStep={selectedStep}
            filter={stepFilter}
            onFilter={setStepFilter}
            onAddStep={() => void addStep()}
            onSelect={(step) => setSelectedStepId(step.id)}
          />
          <DataPanel run={latestRun} selectedStep={selectedStep} tab={tab} onTab={setTab} />
        </div>
      </div>
    </AppShell>
  );
}
