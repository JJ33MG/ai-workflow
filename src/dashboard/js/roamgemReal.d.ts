// Types for roamgemReal.js (plain ES module served to the dashboard; the server imports the same file).
export interface RealNumbers {
  users: number; usersApprox: boolean; usersNew7d: number; team: number; test: number; plusReal: number; plusOther: number;
  trips7d: number; trips30d: number | null; noSource7d: number; viaAds: number; viaAdsSignups: number; ownTrips7d: number;
  hasBreakdown: boolean; hasChannels: boolean;
}
export interface ClickNumbers { measured: boolean; count: number; top: [string, number][]; unknown: number; before: string | null; own: number }
export interface Tile { label: string; value: string; sub: string; note?: string }
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function realNumbers(s: any, now?: Date): RealNumbers | null;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function roamgemTiles(s: any, now?: Date): Tile[];
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function clickNumbers(s: any): ClickNumbers | null;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function clickLine(s: any): string;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function realLine(s: any, now?: Date): string;
