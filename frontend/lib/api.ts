export type ExecutionStep = {
  label: string;
  status: "done" | "skipped" | "failed" | "blocked" | "completed" | "success" | string;
  detail?: string;
  duration_ms?: number;
};

export type RunPayload = {
  id: string;
  target: string;
  normalized_url: string;
  mode: string;
  status: "completed" | "failed" | string;
  options: RunOptions;
  execution_path: ExecutionStep[];
  metadata: Record<string, unknown>;
  result: RunResult;
  snapshot_id?: string | null;
  error?: string | null;
  created_at: string;
};

export type RunSummary = {
  id: string;
  target: string;
  mode: string;
  status: string;
  cache_status?: string;
  confidence_score?: number;
  created_at: string;
  error?: string | null;
};

export type RunOptions = {
  markdown: boolean;
  screenshots: boolean;
  force_refresh: boolean;
  strict_robots: boolean;
};

export type RunResult = {
  clean?: string;
  markdown?: string;
  json?: Record<string, unknown>;
  headers?: Record<string, string>;
  links?: ExtractedLink[];
  rows?: ExtractedRow[];
  trace?: ExecutionStep[];
  raw?: string;
};

export type ExtractedLink = {
  text: string;
  href: string;
  domain: string;
};

export type ExtractedRow = {
  rank: number;
  title: string;
  source_url: string;
  domain: string;
};

export type RecipeStep = {
  id: string;
  recipe_id: string;
  position: number;
  action: string;
  selector: string;
  attribute: string;
  output_key: string;
  required: boolean;
  status: string;
  duration_ms?: number | null;
  value_preview: string;
};

export type RecipePayload = {
  id: string;
  name: string;
  url: string;
  status: string[];
  created_at: string;
  updated_at: string;
  steps: RecipeStep[];
  latest_run?: RunPayload | null;
};

export type SourceSummary = {
  url: string;
  target: string;
  final_url?: string | null;
  title: string;
  latest_status: string;
  latest_error?: string | null;
  last_run_at: string;
  cache_status?: string | null;
  robots_policy?: string | null;
  status_code?: number | null;
  content_type?: string | null;
  content_hash?: string | null;
  snapshot_id?: string | null;
  snapshot_time?: string | null;
  link_count: number;
  row_count: number;
  run_count: number;
  snapshot_count: number;
};

export type WatchSummary = {
  id: string;
  name: string;
  url: string;
  status: string[];
  updated_at: string;
  step_count: number;
  successful_steps: number;
  required_open_steps: number;
  latest_run?: RunSummary | null;
};

export type ResearchRecord = {
  snapshot_id: string;
  source_url: string;
  source_title: string;
  captured_at: string;
  rank?: number;
  title: string;
  url: string;
  domain: string;
};

export type ResearchIndex = {
  records: ResearchRecord[];
  source_count: number;
  record_count: number;
  domains: Array<{ domain: string; count: number }>;
};

export type EvidenceItem = {
  id: string;
  url: string;
  final_url: string;
  status_code: number;
  content_type: string;
  content_hash: string;
  title: string;
  created_at: string;
  header_count: number;
  link_count: number;
  row_count: number;
  raw_bytes: number;
  clean_chars: number;
};

export type AppSettings = {
  service: string;
  environment: string;
  cache_ttl_seconds: number;
  fetch_timeout_seconds: number;
  user_agent: string;
  cors_origins: string[];
  database: string;
  redis_configured: boolean;
  counts: {
    runs?: number;
    failed_runs?: number;
    snapshots?: number;
    recipes?: number;
    sources?: number;
  };
};

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8000";

export async function getLatestRun(): Promise<RunPayload | null> {
  return api<RunPayload | null>("/api/runs/latest");
}

export async function listRuns(): Promise<RunSummary[]> {
  return api<RunSummary[]>("/api/runs");
}

export async function getRun(runId: string): Promise<RunPayload> {
  return api<RunPayload>(`/api/runs/${runId}`);
}

export async function createRun(target: string, mode: string, options: RunOptions): Promise<RunPayload> {
  return api<RunPayload>("/api/runs", {
    method: "POST",
    body: JSON.stringify({ target, mode, options }),
  });
}

export async function getActiveRecipe(): Promise<RecipePayload | null> {
  return api<RecipePayload | null>("/api/recipes/active");
}

export async function listRecipes(): Promise<RecipePayload[]> {
  return api<RecipePayload[]>("/api/recipes");
}

export async function listSources(): Promise<SourceSummary[]> {
  return api<SourceSummary[]>("/api/sources");
}

export async function listWatches(): Promise<WatchSummary[]> {
  return api<WatchSummary[]>("/api/watches");
}

export async function getResearchIndex(): Promise<ResearchIndex> {
  return api<ResearchIndex>("/api/research");
}

export async function listEvidence(): Promise<EvidenceItem[]> {
  return api<EvidenceItem[]>("/api/evidence");
}

export async function listFailures(): Promise<RunSummary[]> {
  return api<RunSummary[]>("/api/failures");
}

export async function getAppSettings(): Promise<AppSettings> {
  return api<AppSettings>("/api/settings");
}

export async function saveRecipe(input: {
  id?: string;
  name: string;
  url: string;
  status: string[];
  steps: Array<
    Pick<
      RecipeStep,
      | "position"
      | "action"
      | "selector"
      | "attribute"
      | "output_key"
      | "required"
      | "status"
      | "duration_ms"
      | "value_preview"
    >
  >;
}): Promise<RecipePayload> {
  const path = input.id ? `/api/recipes/${input.id}` : "/api/recipes";
  return api<RecipePayload>(path, {
    method: input.id ? "PUT" : "POST",
    body: JSON.stringify(input),
  });
}

export async function replayRecipe(recipeId: string): Promise<RunPayload> {
  return api<RunPayload>(`/api/recipes/${recipeId}/replay`, { method: "POST" });
}

async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    cache: "no-store",
    headers: {
      "Content-Type": "application/json",
      ...init.headers,
    },
  });
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    const message = typeof body.detail === "string" ? body.detail : `Request failed: ${response.status}`;
    throw new Error(message);
  }
  if (response.status === 204) {
    return null as T;
  }
  return response.json() as Promise<T>;
}
