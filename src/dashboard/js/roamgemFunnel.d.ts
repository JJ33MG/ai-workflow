// Types for roamgemFunnel.js (plain ES module served to the dashboard; the server imports the same file).
export const STEPS: [string, string][];
export const PRODUCTS: [string, string][];
export const ENGAGEMENT: [string, string][];
export interface EngagementRow { key: "all" | "paid" | "organic"; label: string; views: number; text: string }
export interface EngagementModel { measured: boolean; text: string; rows: EngagementRow[] }
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function engagementModel(stats: any): EngagementModel;
export interface FunnelRow { key: string; label: string; counts: number[] }
export interface FunnelModel {
  measured: boolean;
  headline: string;
  since?: string | null;
  steps?: { key: string; label: string; d7: number; d30: number }[];
  products?: FunnelRow[];
  channels?: FunnelRow[];
  ownNote?: string;
}
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function funnelModel(stats: any): FunnelModel;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function funnelLine(stats: any): string;
