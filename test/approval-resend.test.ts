// Jarne, 2 Dec: "send the 3 script cards again": resending can target just the given approvals.
import { expect, it, vi } from "vitest";

let where: Record<string, unknown> | undefined;
vi.mock("../src/lib/telegram.js", () => ({ notify: async () => {}, notifyPhotos: async () => {}, notifyVideo: async () => {}, approvalButtons: () => [] }));
vi.mock("../src/lib/approvalCard.js", async (orig) => ({ ...(await orig<typeof import("../src/lib/approvalCard.js")>()), saveCard: async () => "https://b/c.png" }));
vi.mock("../src/db.js", () => ({
  db: { approval: { findMany: async (q: { where: Record<string, unknown> }) => { where = q.where; return [{ id: "s1", title: "T", details: "d", payload: {} }]; } } },
}));

it("resends only the approvals asked for, and all pending ones without ids", async () => {
  const { resendPending } = await import("../src/lib/approvals.js");
  expect(await resendPending(["s1", "s2"])).toBe(1);
  expect(where).toEqual({ status: "pending", id: { in: ["s1", "s2"] } });
  await resendPending();
  expect(where).toEqual({ status: "pending" });
});
