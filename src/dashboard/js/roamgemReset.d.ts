export declare const LOW_STOCK: number;
export declare function resetSummary(
  status: { private: number; restored: number; firstAt: string | null } | null,
  queue: { waiting: number; planned: number } | null,
): { headline: string; stock: string; warning: string | null; canUndo: boolean; restored: number };
