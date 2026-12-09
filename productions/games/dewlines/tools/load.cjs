// Loads the shared game logic for the Node tools from index.html (between LOGIC-BEGIN and LOGIC-END).
const fs = require("fs"), path = require("path");
const src = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
const a = src.indexOf("// LOGIC-BEGIN"), b = src.indexOf("// LOGIC-END");
if (a < 0 || b < a) throw new Error("LOGIC markers missing in index.html");
module.exports = new Function(src.slice(a, b) + "\nreturn { DX, DY, BIT, rotm, BASE, NROT, turns, chans, taps, parseLevel, flow, solve, levelCost, chOf };")();
