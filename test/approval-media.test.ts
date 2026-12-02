// Jarne, 2 Dec: decisions get their own dashboard page, each shown with what it is about (video, photos, before/after).
import { expect, it } from "vitest";
import { approvalMedia } from "../src/lib/approvalMedia.js";

it("takes the video, the photo and the carried photos of an approval", () => {
  const m = approvalMedia({ videoUrl: "https://b/v.mp4", photoUrl: "https://b/p.jpg", photos: [{ url: "https://b/a.jpg", caption: "A" }, { url: 3 }] }, []);
  expect(m.videoUrl).toBe("https://b/v.mp4");
  expect(m.photos).toEqual([{ url: "https://b/p.jpg" }, { url: "https://b/a.jpg", caption: "A" }]);
});

it("adds a photo per listing it changes, and the before/after of titles and tags", () => {
  const m = approvalMedia(
    {
      listingIds: ["l1", "l2"],
      changes: [{ listingId: "l1", before: { title: "Old", tags: ["a", "b"] }, after: { title: "New", tags: ["b", "c"] } }],
    },
    [
      { id: "l1", title: "Mug", priceCents: 1990, imageUrl: "https://b/m.jpg" },
      { id: "l2", title: "Bag", priceCents: null, imageUrl: null },
    ],
  );
  expect(m.photos).toEqual([{ url: "https://b/m.jpg", caption: "Mug · €19.90" }]);
  expect(m.changes).toEqual([{ beforeTitle: "Old", afterTitle: "New", added: ["c"], removed: ["a"], photo: "https://b/m.jpg" }]);
});

it("shows the caption and platforms of a post", () => {
  const m = approvalMedia({ caption: "Hi", platforms: ["tiktok", "youtube"] }, []);
  expect(m.caption).toBe("Hi");
  expect(m.platforms).toEqual(["tiktok", "youtube"]);
});

it("keeps an approval without media empty and never throws on odd payloads", () => {
  expect(approvalMedia(null, [])).toEqual({ videoUrl: null, photos: [], changes: [], caption: null, platforms: [] });
  expect(approvalMedia({ photos: "x", changes: [null, 1], platforms: "tiktok" }, []).changes).toEqual([]);
});
