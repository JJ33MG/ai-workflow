export declare function adsModel(
  s: Record<string, unknown> | null,
  now?: Date,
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
export declare function adsBlock(s: Record<string, unknown> | null, now?: Date): HTMLElement;
export declare function setupModel(setup: Record<string, unknown> | null | undefined): {
  status: string;
  text: string;
  canStart: boolean;
  canPause: boolean;
  paused: string[];
};
