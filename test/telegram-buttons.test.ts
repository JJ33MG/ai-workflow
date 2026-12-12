import { describe, expect, it } from "vitest";
import { approvalButtons, parseButton, remainingButtons } from "../src/lib/telegram.js";

describe("Telegram approval buttons", () => {
  it("puts approve and reject buttons under every approval, and approve-all under publications", () => {
    expect(approvalButtons("abc", "etsy_publish")).toEqual([
      [{ text: "✅ Goedkeuren", callback_data: "approve:abc" }, { text: "❌ Afwijzen", callback_data: "reject:abc" }],
      [{ text: "✅ Alles goedkeuren (alle publicaties)", callback_data: "approve:alles" }],
    ]);
  });

  it("keeps money decisions one by one: no approve-all button", () => {
    expect(approvalButtons("xyz", "printful_order_confirm")).toEqual([
      [{ text: "✅ Goedkeuren", callback_data: "approve:xyz" }, { text: "❌ Afwijzen", callback_data: "reject:xyz" }],
    ]);
  });

  it("turns a tapped button back into a command, and ignores anything else", () => {
    expect(parseButton("approve:abc")).toEqual({ command: "approve", args: ["abc"] });
    expect(parseButton("reject:abc")).toEqual({ command: "reject", args: ["abc"] });
    expect(parseButton("approve:alles")).toEqual({ command: "approve", args: ["alles"] });
    expect(parseButton("run:etsy-pod")).toBeNull();
    expect(parseButton(undefined)).toBeNull();
  });

  it("a digest's 'show what waits' button is a command too", () => {
    expect(parseButton("pending:all")).toEqual({ command: "pending", args: ["all"] });
  });

  it("after a tap only that item's row goes; the rest of a batch stays tappable", () => {
    const rows = [
      [{ text: "✅ 1", callback_data: "approve:a" }, { text: "❌ 1", callback_data: "reject:a" }],
      [{ text: "✅ 2", callback_data: "approve:b" }, { text: "❌ 2", callback_data: "reject:b" }],
      [{ text: "ℹ️ Meer", url: "https://brain.example/dashboard/#decisions" }],
    ];
    expect(remainingButtons(rows, "a")).toEqual([rows[1], rows[2]]);
    expect(remainingButtons([rows[0], rows[2]], "a")).toEqual([]); // only a link left: no buttons
    expect(remainingButtons(rows, "alles")).toEqual([]);
  });
});
