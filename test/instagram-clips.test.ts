// Instagram for the clips account (Jarne, 9 Dec): Meta's login (Unified login, a configuration with the Instagram account
// as asset) sends a code to our callback; the Brain swaps it for a token and finds the account it may post to.
import { describe, expect, it } from "vitest";
import { pickInstagram } from "../src/integrations/instagramClips.js";

describe("pickInstagram", () => {
  it("finds the Instagram account behind a Page", () => {
    expect(pickInstagram([{ data: [{ id: "p1", instagram_business_account: { id: "1784", username: "clipssz83" } }] }]))
      .toEqual({ id: "1784", username: "clipssz83" });
  });
  it("finds an Instagram account listed directly", () => {
    expect(pickInstagram([{ data: [] }, { data: [{ id: "1785", username: "clipssz83" }] }])).toEqual({ id: "1785", username: "clipssz83" });
  });
  it("prefers the wanted username when there are several", () => {
    expect(pickInstagram([{ data: [{ id: "1", username: "allyoucanwish" }, { id: "2", username: "clipssz83" }] }], "clipssz83")).toEqual({ id: "2", username: "clipssz83" });
  });
  it("gives null when Meta returned none", () => {
    expect(pickInstagram([{ data: [] }, { error: "x" }])).toBeNull();
  });
});
