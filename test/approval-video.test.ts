// An approval about a video shows the video itself on Telegram before the buttons (Jarne, 27 Nov).
import { describe, expect, it, vi } from "vitest";

const sent: string[] = [];
vi.mock("../src/lib/telegram.js", () => ({
  notify: async (text: string) => { sent.push(`text:${text.split("\n")[0]}`); },
  notifyPhotos: async () => { sent.push("photos"); },
  notifyVideo: async (url: string) => { sent.push(`video:${url}`); },
  approvalButtons: () => [],
}));
vi.mock("../src/db.js", () => ({ db: { approval: { create: async () => ({ id: "a1" }) }, listing: { findMany: async () => [] } } }));

describe("approvals with a video", () => {
  it("sends the video first, then the question with the buttons", async () => {
    const { requestApproval } = await import("../src/lib/approvals.js");
    await requestApproval({ agentId: "routify", kind: "video_post", title: "Video: markets", details: "Geluid: x", payload: { videoUrl: "https://cdn.example/v.mp4" } });
    expect(sent).toEqual(["video:https://cdn.example/v.mp4", "text:🟡 Jouw akkoord nodig: Video: markets"]);
  });
});
