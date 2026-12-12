// Jarne, 2 Dec: "send the 3 script cards again": resending can target just the given approvals, and only those that
// went out as text only; since 12 Dec they are shown at once, visual, outside the daily cap.
import { expect, it, vi } from "vitest";

let where: Record<string, unknown> | undefined;
const shown: string[][] = [];
vi.mock("../src/lib/notify.js", () => ({ queueApproval: async () => undefined, showPending: async (ids: string[]) => { shown.push(ids); return ""; } }));
vi.mock("../src/db.js", () => ({
  db: { approval: { findMany: async (q: { where: Record<string, unknown> }) => { where = q.where; return [{ id: "s1", title: "T", details: "d", payload: {} }, { id: "v1", title: "V", details: "d", payload: { videoUrl: "https://v.mp4" } }]; } } },
}));

it("resends only the approvals asked for, and all pending ones without ids", async () => {
  const { resendPending } = await import("../src/lib/approvals.js");
  expect(await resendPending(["s1", "s2"])).toBe(1);
  expect(where).toEqual({ status: "pending", id: { in: ["s1", "s2"] } });
  expect(shown.at(-1)).toEqual(["s1"]); // the one with a video of its own was visual already
  await resendPending();
  expect(where).toEqual({ status: "pending" });
});
