// Types for todoPriority.js (plain ES module served to the dashboard; the server imports the same file).
export type TodoPriority = "dringend" | "deze-week" | "later";
export interface Prioritized { priority?: TodoPriority | string | null; impact?: number | null }
export const PRIORITIES: TodoPriority[];
export const PRIORITY_LABEL: Record<TodoPriority, string>;
export function priorityOf(item: Prioritized | null | undefined): TodoPriority;
export function rankTodos<T extends Prioritized>(items: readonly T[] | null | undefined): T[];
export function priorityCounts(items: readonly Prioritized[] | null | undefined): Record<TodoPriority, number>;
export function countsLine(items: readonly Prioritized[] | null | undefined): string;
