// Loads the shared game logic for the Node tools: from index.html (between LOGIC-BEGIN and LOGIC-END) when present.
const fs = require("fs"), path = require("path");
const html = path.join(__dirname, "..", "index.html");
let src = fs.existsSync(html) ? fs.readFileSync(html, "utf8") : "";
const a = src.indexOf("// LOGIC-BEGIN"), b = src.indexOf("// LOGIC-END");
src = a >= 0 && b > a ? src.slice(a, b) : fs.readFileSync(path.join(__dirname, "logic.cjs"), "utf8").split("// LOGIC-END")[0];
module.exports = new Function(src + "\nreturn { DX, DY, BIT, rotm, BASE, NROT, turns, chans, taps, parseLevel, flow, solve, levelCost, chOf };")();
