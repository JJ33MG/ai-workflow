// Playwright is preinstalled globally (not a dependency of the game): load it through require so NODE_PATH works.
import { createRequire } from "node:module";
import { execSync } from "node:child_process";
const require = createRequire(import.meta.url);
let pw;
try { pw = require("playwright"); } catch { pw = require(execSync("npm root -g").toString().trim() + "/playwright"); }
export const { chromium } = pw;
