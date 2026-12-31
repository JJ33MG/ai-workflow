export declare function adsModel(
  s: Record<string, unknown> | null,
  now?: Date,
  fresh?: unknown,
): {
  state: "waiting" | "no_access" | "no_campaign" | "ok";
  headline: string;
  budgetLine: string;
  pct?: number;
  fresh: string;
  kpis: [string, string, string][];
  rules: { text: string; open: boolean | null }[];
  ads: { name: string; set: string; spend: string; ctr: string; cpc: string; trips: string; perTrip: string; status: string }[];
  findings: string[];
};
export declare function adsBlock(s: Record<string, unknown> | null, now?: Date, fresh?: unknown): HTMLElement;
export declare function setupModel(setup: Record<string, unknown> | null | undefined): {
  status: string;
  text: string;
  canStart: boolean;
  canPause: boolean;
  paused: string[];
};
export declare function previewModel(p: Record<string, unknown> | null | undefined): {
  changed: boolean;
  intro: string;
  source: string;
  ads: { name: string; videoUrl: string; primaryText: string; headline: string; button: string; link: string }[];
  missing: string | null;
  campaign: [string, string][];
  blocked: string | null;
} | null;
export declare function runModel(s: Record<string, unknown> | null, now?: Date, fresh?: unknown): Record<string, any> & { running: boolean };
export declare function dayChartModel(days: { date: string; spendEur: number; linkClicks?: number }[]): {
  bars: { date: string; spend: number; clicks: number | null }[];
  hasClicks: boolean;
  maxSpend: number;
  maxClicks: number;
};
export declare function adsJumpLine(s: Record<string, unknown> | null): string;
export declare function verifyModel(v: Record<string, any> | null | undefined, now?: Date): {
  ok: boolean;
  text: string;
  mismatches: string[];
  review: string[];
} | null;
export declare function retargetModel(setup: Record<string, any> | null | undefined): {
  status: string;
  on: boolean;
  text: string;
  budget: string;
  sizeAt: string | null;
  canBuild: boolean;
} | null;
export declare function splitModel(s: Record<string, any> | null | undefined): { title: string; rows: string[][] }[] | null;
export declare function leadModel(s: Record<string, any> | null | undefined): {
  status: string;
  text: string;
  result: string | null;
  rule: string;
  canBuild: boolean;
  canAsk: boolean;
  canPause: boolean;
  pixel: { at: string; rows: { event: string; web: number; server: number }[]; text: string } | null;
};
