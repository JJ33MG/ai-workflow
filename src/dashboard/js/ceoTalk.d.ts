// Types for ceoTalk.js (plain ES module served to the dashboard; tests import its pure helpers).
export function splitLines(buffer: string): { events: unknown[]; rest: string };
export function ownerLabel(owner: string): string;
export function frameBatcher<T>(paint: (value: T) => void, schedule?: (fn: () => void) => unknown): { push(value: T): void; flush(): void };
export function nearBottom(el: { scrollHeight: number; scrollTop: number; clientHeight: number }, slack?: number): boolean;
export function afterCut(view: { messages?: { author: string; text: string }[]; answering?: boolean } | null | undefined, question: string): "answered" | "waiting" | "lost" | "unsent";
export function failText(status: number, body: { error?: unknown } | null | undefined): string;
export function renderCeoTalk(): Promise<void>;
export function renderCeoToday(boxId: string): Promise<void>;
