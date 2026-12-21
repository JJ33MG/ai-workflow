import { describe, expect, it } from "vitest";
import { UPLOAD_SLOTS } from "../src/agents/youtubeUpload.js";

describe("YouTube upload slots", () => {
  it("What If uploads 3 a day (Jarne, 21 Dec): 12:45, 17:30 and 20:30 Prague", () => {
    expect(UPLOAD_SLOTS.whatif).toEqual([[12, 45], [17, 30], [20, 30]]);
  });
  it("Black Box and The Sticks keep one a day", () => {
    expect(UPLOAD_SLOTS["black-box-files"]).toHaveLength(1);
    expect(UPLOAD_SLOTS["the-sticks"]).toHaveLength(1);
  });
});
