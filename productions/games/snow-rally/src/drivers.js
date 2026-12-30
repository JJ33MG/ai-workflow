// The drivers of the career. Every name is our own pun on how that driver really drives; `style` uses the numbers makeRivals reads
// (physics.js, 6th argument) and test/snow-rally-career.test.ts measures each one over many races. No link with real people, teams or brands.

/** Three teams in every season. `paint` is the colour on the boards. */
export const TEAMS = {
  nordlight: { name: "Nordlight", paint: "#00979b" },
  toast: { name: "Hot Toast", paint: "#f0b323" },
  moose: { name: "Tin Moose", paint: "#3f8f43" },
};

const D = (id, name, team, num, line, colours, pace, style, form) => {
  const [paint, second, stripe, rim] = colours;
  return { id, name, team, line, num, pace, style, form, livery: { paint, second, stripe, rim, num: String(num), name: name.split(" ").pop().toUpperCase() } };
};
/** pace multiplies the TIME and evens out what the style itself gains or costs, so a level stays as hard as its numbers say.
 *  form: how strong this driver is against the other three, and in which worlds a bit more. */
export const DRIVERS = Object.fromEntries([
  D("wanda", "Wanda Round", "nordlight", 64, "Uses the whole road. All of it.", ["#e8e4da", "#00979b", "#00979b", "#1c1f22"], 0.986, { line: 1 }, { base: 0.32, autumn: 0.2 }),
  D("axel", "Axel Grind", "moose", 13, "Fast, until something is in the way.", ["#a63a24", "#20242b", "#f2efe2", "#c9a24b"], 0.9865, { wild: 0.8, bold: 0.8 }, { base: 0.72, volcano: 0.2 }),
  D("cliff", "Cliff Hanger", "moose", 88, "Never saw a jump that was too big.", ["#6b2d8c", "#efe7f4", "#ff8f3f", "#efe7f4"], 1.018, { jump: 1.15 }, { base: 0.42, desert: 0.2 }),
  D("justin", "Justin Time", "toast", 59, "Asleep at the start, awake at the finish.", ["#f0b323", "#14181e", "#14181e", "#e9e6de"], 1, { start: 0.9, finish: 1.08 }, { base: 0.5, snow: 0.2 }),
  D("flora", "Flora Pedal", "nordlight", 71, "Flat out on the straights. Corners can wait.", ["#e0648c", "#00979b", "#f2efe2", "#f2efe2"], 0.972, { straight: 1.06, corner: 0.92 }, { base: 0.5, desert: 0.2 }),
  D("doris", "Doris Shut", "moose", 24, "You may pass. Just not here.", ["#3f8f43", "#f2efe2", "#f2efe2", "#1c1f22"], 0.995, { defend: 1 }, { base: 0.4, autumn: 0.2 }),
  D("miles", "Miles Ahead", "toast", 1, "Gone at the start, tired at the end.", ["#e8782a", "#14181e", "#f8efdc", "#1c1f22"], 1, { start: 1.12, finish: 0.94 }, { base: 0.62, volcano: 0.2 }),
  D("rhonda", "Rhonda Bend", "toast", 90, "Lives for corners, yawns on straights.", ["#a8327a", "#14181e", "#f0b323", "#f0b323"], 1.008, { corner: 1.08, straight: 0.94 }, { base: 0.68, snow: 0.2 }),
  D("connie", "Connie Stant", "nordlight", 50, "Same speed, every lap, no mistakes.", ["#2b4a8b", "#00979b", "#dfe7ee", "#dfe7ee"], 1.01, { slips: 0 }, { base: 0.8, desert: 0.1, snow: 0.1 }),
].map((d) => [d.id, d]));

/** The same four rivals for a whole season, so every driver starts every round and the board is always fair.
 *  One or two come along to the next level: you meet them again. */
export const CREWS = {
  beginner: ["justin", "axel", "cliff", "wanda"],
  amateur: ["justin", "miles", "flora", "doris"],
  professional: ["miles", "doris", "rhonda", "connie"],
};
export const PLAYER = { id: "player", name: "You", team: "nordlight", num: 27, livery: { paint: "#00979b" } };
export const who = (id) => (id === "player" ? PLAYER : DRIVERS[id]);
