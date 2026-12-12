// The one style sheet every piece of art follows (drawn at 2x, shown at 1x world units):
// flat base colour, a 15%-darker inner rim on the bottom-right, a small white gloss top-left,
// a 5 px (2x) rounded dark-slate outline, and a soft drop shadow on the water. No gradients on objects.
export const OUTLINE = "#1f2a37";
export const LINE = 5;          // outline width at 2x
export const RIM = 6;           // inner shadow rim width at 2x
export const DROP = "rgba(8,40,60,0.28)";

export const C = {
  sea: "#2a8cab", seaDeep: "#1d6f8f", seaLight: "#4fb4c8", foam: "#e9f7f4",
  wood: "#d39a5c", woodDark: "#a8693a", woodLight: "#e8bb80",
  plasticRed: "#e45a46", plasticWhite: "#f3efe6", blue: "#5aa8e0", blueDark: "#3a7fbf",
  leaf: "#69bf4f", leafDark: "#3f8f3c",
  metal: "#aab6c4", metalDark: "#6d7b8e",
  rope: "#d8b878", coconut: "#8a5a35", coconutDark: "#5e3a20",
  fish: "#7fb2c9", fishBelly: "#e7eef0", cooked: "#c78145",
  shark: "#6f8499", sharkBelly: "#dce6ec",
  cloth: "#f2e6cc", sailCloth: "#f6efe0", red: "#d9503f", yellow: "#f4c34d", orange: "#ee8a3a",
  skinA: "#e8b48a", skinB: "#b9784f", hairA: "#6a4128", hairB: "#2f1d17", shirtA: "#3f7fd4", shirtB: "#e8665a",
  sand: "#f0d79a", palm: "#4fa64a",
};

// UI colours (DOM) taken from the same palette.
export const UI = { panel: "rgba(250,244,230,0.96)", ink: "#1f2a37", accent: C.orange, good: "#4caf50", bad: C.red };
