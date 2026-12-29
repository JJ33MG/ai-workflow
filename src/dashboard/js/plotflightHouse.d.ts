export function photoGroups<T extends { kind: string; room?: string }>(files: T[]): [string, T[]][];
export function houseLine(o: { house?: { files?: { kind: string }[]; doneAt?: string; deletedAt?: string }; missing?: string[]; listing?: string }): string;
export function houseBlock(orders: unknown[]): Node | null;
