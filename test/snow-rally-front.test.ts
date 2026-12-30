import { describe, expect, it } from "vitest";
// @ts-expect-error plain JavaScript module of the game, no types
import { CSS, STEPS, frontText, gridRows, gridText } from "../productions/games/snow-rally/src/front.js";
// @ts-expect-error plain JavaScript module of the game, no types
import { finishRace, newCareer, nextRace, proceed, eventOf } from "../productions/games/snow-rally/src/career.js";

type Cars = { id: string }[];
/** Drives rounds in which the player ends on the given place. */
function drive(c: any, rounds: number, place: number) {
  for (let i = 0; i < rounds; i++) {
    const r = nextRace(c), cars = (r.drivers as Cars).map((d) => d.id); cars.splice(place - 1, 0, "player");
    c = proceed(finishRace(c, { course: r.course, medal: null, cars: cars.map((who, k) => ({ who, place: k + 1, time: 90 + k })) }).career);
  }
  return c;
}
const gridOf = (c: any, at: number) => { const order = (nextRace(c).drivers as Cars).map((d) => d.id); order.splice(at - 1, 0, "player"); return { order, times: order.map((_, i) => 60 + i * 1.5) }; };

describe("front page of the rally game", () => {
  it("tells a new player what a season is, with the rounds of the chosen level", () => {
    expect(frontText(null, "beginner")).toMatchObject({ running: false, title: "Season", sub: "8 rallies, 4 rivals. Score points: the top 3 move up." });
    expect(frontText(null, "professional").sub).toContain("10 rallies");
    expect(frontText(newCareer(5, "beginner"), "beginner").running).toBe(false);
    expect(STEPS.map((s: { title: string }) => s.title)).toEqual(["Qualify", "Race", "Win medals"]);
  });

  it("continues with qualifying, round, rally and place", () => {
    const c = drive(newCareer(5, "beginner"), 2, 1), t = frontText(c, "beginner", { ...nextRace(c), grid: null });
    expect(t).toMatchObject({ running: true, title: "Continue: qualify", sub: `Round 3 of 8, ${eventOf(c.calendar[2]).name}. You are 1st` });
  });

  it("continues with the race and the place on the grid once qualifying is done, also in the very first round", () => {
    const c = drive(newCareer(5, "beginner"), 2, 1), first = newCareer(5, "beginner");
    expect(frontText(c, "beginner", { grid: gridOf(c, 2) }).title).toBe("Continue: race, you start 2nd");
    const t = frontText(first, "beginner", { grid: gridOf(first, 4) });
    expect(t).toMatchObject({ running: true, title: "Continue: race, you start 4th" }); expect(t.sub).not.toContain("You are");
  });

  it("says when the season is over", () => {
    expect(frontText(drive(newCareer(5, "beginner"), 8, 1), "beginner", null)).toMatchObject({ title: "Season is over", sub: "You finished 1st. See the champion." });
  });

  it("fills the grid from ids and times, and says what the gap was", () => {
    const c = newCareer(5, "beginner"), rows = gridRows(gridOf(c, 2));
    expect(rows).toHaveLength(5); expect(rows[1]).toMatchObject({ me: true, name: "You", number: 27, time: 61.5 });
    for (const r of rows) { expect(r.name).toBeTruthy(); expect(r.color).toMatch(/^#[0-9a-f]{6}$/i); }
    expect(gridText(rows)).toEqual({ title: "You start 2nd", sub: `1.50 s behind ${rows[0].name}.` });
    expect(gridText(gridRows(gridOf(c, 1)))).toEqual({ title: "You start 1st", sub: "Fastest, by 1.50 s." });
  });

  it("survives a car without a time", () => {
    const g = gridOf(newCareer(5, "beginner"), 5), none = { order: g.order, times: [60, 61, 62, 63, null] };
    expect(gridText(gridRows(none))).toEqual({ title: "You start 5th", sub: "No time in qualifying." });
    expect(gridRows({ order: g.order })[0].time).toBeNull(); expect(gridText([])).toEqual({ title: "Starting grid", sub: "" });
  });

  it("keeps to plain text and to its own styles", () => {
    const all = JSON.stringify([STEPS, frontText(null), frontText(drive(newCareer(5, "beginner"), 3, 4))]);
    expect(all).not.toMatch(/[\u2013\u2014]/); expect(CSS).not.toMatch(/https?:/);
    expect(CSS.split("{").length).toBe(CSS.split("}").length);
  });
});
