// Routing (Jarne, 12 Dec): an approval is not sent the moment it is asked; it is queued for the Telegram tick, which
// sends it after the quiet hours, batched with others and within the daily cap. A quiet one (the autopost check decides
// it) is not queued at all.
import { describe, expect, it, vi } from "vitest";

const queued: string[] = [];
vi.mock("../src/lib/notify.js", () => ({ queueApproval: async (id: string) => { queued.push(id); }, showPending: async () => "" }));
vi.mock("../src/db.js", () => ({ db: { approval: { create: async (q: { data: { title: string } }) => ({ id: q.data.title === "Video" ? "a1" : "a2" }) } } }));

describe("requestApproval", () => {
  it("queues the approval for Jarne's Telegram instead of sending at once", async () => {
    const { requestApproval } = await import("../src/lib/approvals.js");
    await requestApproval({ agentId: "routify", kind: "video_post", title: "Video", details: "Geluid: x", payload: { videoUrl: "https://cdn.example/v.mp4" } });
    expect(queued).toEqual(["a1"]);
  });

  it("does not queue a quiet request (the autopost check shows it only when it fails)", async () => {
    const { requestApproval } = await import("../src/lib/approvals.js");
    await requestApproval({ agentId: "marketing", kind: "youtube_upload", title: "Quiet", details: "x", quiet: true });
    expect(queued).toEqual(["a1"]);
  });
});
