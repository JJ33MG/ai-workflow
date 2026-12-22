// Types for ceoTalk.js (plain ES module served to the dashboard; tests import its pure helpers).
export function splitLines(buffer: string): { events: unknown[]; rest: string };
export function ownerLabel(owner: string): string;
export function renderCeoTalk(): Promise<void>;
export function renderCeoToday(boxId: string): Promise<void>;
