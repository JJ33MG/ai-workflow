// The twelve courses: three in each of four worlds. Pure data; track.js builds the road from it.
// A plan is a list of steps: how the road goes on. Every course has one moment of its own (`moment`), no two share it.
//   turns  metres, [corner length], [corner degrees], chance of a straight, [straight length]
//   jump   height, run-up, landing, room     row  number, height, spacing
//   gap    { w, h, up, depth, floor }        drop { h, up, fall, len }     bridge length, depth
//   fair   pace of the rivals per level, measured with tools/odds.mjs so the chance to win is about the same everywhere (higher = slower rivals)
//   tunnel kind, length                      grade metres up or down over the next metres        slide / slideEnd
const T = (m, len, deg, p = 0.3, st = [16, 42]) => ["turns", m, len, deg, p, st];

export const WORLDS = { snow: "Snow", desert: "Desert", autumn: "Autumn", volcano: "Volcano" };
export const COURSES = {
  // ---- snow
  aurora: { name: "Aurora Pass", world: "snow", moment: "Race across a frozen lake", seed: 29, fog: 1, snow: 0.4 },
  ring: { name: "Birchwood Ring", fair: { beginner: 1.01, amateur: 1.012, professional: 1.02 }, world: "snow", moment: "Through the ice tunnel, 3 laps", seed: 3, laps: 3, fog: 1.15, snow: 0.6, tunnels: [{ kind: "ice", len: 52, find: [560, 1040] }] },
  slope: { name: "Thunder Slope", fair: { beginner: 1.055, amateur: 1.025, professional: 1.07 }, world: "snow", moment: "Outrun an avalanche", seed: 41, fog: 1.1, snow: 0.8, tod: [[0, 0.02], [0.45, 0.22], [0.8, 0.40], [1, 0.52]],
    plan: [T(110, [105, 125], [22, 32], 1), ["jump", 2.6], ["grade", 34, 620], T(560, [86, 118], [38, 66]), ["jump", 3.0, 26, 54, 122], T(180, [88, 110], [44, 70]), ["grade", -44, 640], ["slide"], T(560, [118, 150], [26, 44], 0.2), ["slideEnd"], ["jump", 3.1, 26, 60, 128], T(420, [84, 112], [44, 76]), ["row", 3, 1.75, 46], T(260, [90, 118], [40, 66]), ["jump", 3.0, 26, 52, 122]] },
  // ---- desert
  canyon: { name: "Red Kite Canyon", world: "desert", moment: "Fly over the canyon", seed: 7, fog: 1, snow: 0.05 },
  eight: { name: "Scorpion Eight", fair: { beginner: 0.965, amateur: 0.979, professional: 0.965 }, world: "desert", moment: "Bridge over your own road, 3 laps", seed: 25, laps: 3, fog: 0.9, snow: 0.05, cross: true, tod: [[0, 0.02], [0.4, 0.30], [0.75, 0.66], [1, 0.95]],
    pts: [[-210, -75], [-210, 0], [-210, 75], [-178, 128], [-118, 118], [-60, 60], [0, 0], [60, -60], [118, -118], [178, -128], [210, -75], [210, 0], [210, 75], [178, 128], [118, 118], [60, 60], [0, 0], [-60, -60], [-118, -118], [-178, -128]], jumps: [{ h: 2.7, up: 24, down: 48, find: [440, 640] }] },
  train: { name: "Mail Train Mesa", fair: { beginner: 1.018, amateur: 1.02, professional: 1.01 }, world: "desert", moment: "Jump over a moving train", seed: 23, fog: 0.95, snow: 0.05, tod: [[0, 0.10], [0.5, 0.42], [1, 0.80]],
    plan: [T(110, [110, 128], [22, 32], 1), ["jump", 2.8], T(430, [100, 135], [40, 68]), ["row", 2, 2.1, 58], T(420, [92, 122], [44, 74]), ["gap", { w: 24, h: 4.3, up: 34, depth: 5.1, floor: "rail" }], T(460, [96, 128], [40, 70]), ["jump", 3.2, 26, 54, 126], T(420, [90, 118], [44, 76]), ["row", 3, 1.75, 46], T(230, [100, 125], [36, 60]), ["jump", 3.0, 26, 52, 120]] },
  // ---- autumn
  falls: { name: "Misty Falls", fair: { beginner: 1.022, amateur: 1.06, professional: 1.036 }, world: "autumn", moment: "Drive through a waterfall", seed: 11, fog: 1.5, snow: 0.12, tod: [[0, 0], [0.5, 0.35], [1, 0.8]],
    plan: [T(110, [105, 122], [22, 32], 1), ["jump", 2.6], ["grade", -16, 480], T(520, [84, 116], [40, 70]), ["jump", 3.0, 26, 52, 118], T(330, [88, 114], [42, 72]), ["tunnel", "fall", 46], ["grade", 22, 560], T(480, [84, 114], [44, 78]), ["row", 3, 1.7, 46], T(400, [86, 116], [40, 72]), ["jump", 3.1, 26, 54, 124], T(200, [95, 120], [34, 58])] },
  giant: { name: "Old Giant Forest", fair: { beginner: 1.005, amateur: 1.061, professional: 1.022 }, world: "autumn", moment: "Right through a hollow giant tree", seed: 5, fog: 1.2, snow: 0.2, tod: [[0, 0.30], [0.55, 0.68], [1, 1]],
    plan: [T(110, [105, 122], [22, 32], 1), ["jump", 2.7], T(520, [80, 112], [44, 78]), ["jump", 3.0, 26, 52, 118], ["grade", 20, 420], T(330, [84, 112], [42, 74]), ["tunnel", "tree", 20], T(420, [84, 114], [42, 76]), ["grade", -20, 480], ["jump", 3.2, 26, 60, 128], T(430, [82, 112], [46, 80]), ["row", 2, 2.2, 58], T(260, [90, 118], [36, 64]), ["jump", 2.9, 26, 50, 116]] },
  barn: { name: "Pumpkin Ring", fair: { beginner: 0.955, amateur: 0.98, professional: 0.97 }, world: "autumn", moment: "Fly through a barn, 3 laps", seed: 13, laps: 3, fog: 1, snow: 0.1, tod: [[0, 0.20], [0.4, 0.45], [0.75, 0.72], [1, 0.96]],
    pts: [[0, 0], [0, 100], [0, 205], [30, 268], [96, 280], [140, 232], [122, 170], [146, 112], [206, 84], [222, 20], [222, -60], [222, -150], [196, -214], [124, -236], [60, -200], [16, -120]], jumps: [{ h: 3.2, up: 26, down: 58, find: [560, 900], through: "barn" }, { h: 2.4, up: 22, down: 44, s: 124 }] },
  // ---- volcano
  leap: { name: "Cinder Leap", fair: { beginner: 1.008, amateur: 1.06, professional: 1.022 }, world: "volcano", moment: "The giant leap down to the sea", seed: 17, fog: 0.8, snow: 0.1, start: 78, tod: [[0, 0], [0.5, 0.35], [1, 0.72]],
    plan: [T(110, [110, 128], [22, 32], 1), ["jump", 2.7], T(520, [96, 128], [38, 66]), ["jump", 3.0, 26, 52, 118], T(300, [92, 120], [40, 68]), ["drop", { h: 3.3, up: 34, fall: 46, len: 172 }], T(500, [94, 124], [42, 74]), ["grade", -18, 520], ["row", 3, 1.8, 47], T(420, [90, 120], [42, 74]), ["jump", 3.2, 26, 54, 126], T(180, [100, 124], [32, 54])] },
  gorge: { name: "Gull Gorge", fair: { beginner: 1.045, amateur: 1.028, professional: 1.05 }, world: "volcano", moment: "A rope bridge high above the sea", seed: 37, fog: 0.85, snow: 0.05, start: 40, tod: [[0, 0.24], [0.5, 0.60], [1, 0.92]],
    plan: [T(110, [110, 128], [22, 32], 1), ["jump", 2.8], T(420, [92, 124], [40, 70]), ["row", 2, 2.1, 58], T(420, [90, 120], [42, 74]), ["bridge", 128, 46], T(420, [88, 118], [44, 76]), ["jump", 3.1, 26, 54, 124], ["grade", -24, 620], T(520, [88, 118], [42, 76]), ["jump", 3.0, 26, 52, 118], T(260, [96, 122], [34, 60])] },
  crater: { name: "Crater Ring", fair: { beginner: 0.961, amateur: 0.989, professional: 0.97 }, world: "volcano", moment: "Jump the lava river, 3 laps", seed: 33, laps: 3, fog: 1.1, snow: 0.35, lava: true, tod: [[0, 0.62], [0.35, 0.8], [0.7, 0.95], [1, 1]],
    pts: [[0, 0], [0, 110], [0, 205], [-28, 268], [-92, 276], [-126, 226], [-170, 196], [-222, 176], [-240, 112], [-240, 10], [-240, -90], [-214, -164], [-150, -196], [-96, -170], [-44, -178], [-8, -110]], gaps: [{ w: 17, h: 3.7, up: 32, depth: 5, floor: "lava", find: [480, 900] }], jumps: [{ h: 2.5, up: 22, down: 44, s: 124 }] },
};
export const ORDER = Object.keys(COURSES);
/** What makeTrack needs for one course. */
export const courseOf = (key) => ({ key, ...COURSES[key] });
