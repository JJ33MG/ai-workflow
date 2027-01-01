// Agency Brain dashboard entry: login, navigation, polling and rendering.
import { renderActivity, renderBrain } from "./js/activity.js";
import { renderAgents } from "./js/agents.js";
import { renderBrainMap } from "./js/brainmap.js";
import { renderBusinesses } from "./js/businesses.js";
import { initChat, renderChat } from "./js/chat.js";
import { $, api, openSection, state, toast } from "./js/core.js";
import { renderHandbook } from "./js/handbook.js";
import { renderIdeas } from "./js/ideas.js";
import { initStatsUpload, renderStatsUpload } from "./js/stats.js";
import { renderOverview } from "./js/overview.js";
import { renderPlan } from "./js/plan.js";
import { renderRoutify } from "./js/routify.js";
import { renderCopyTrade } from "./js/copytrade.js";
import { renderVideos } from "./js/videos.js";
import { renderYoutube } from "./js/youtube.js";
import { renderClips } from "./js/clips.js";
import { renderCalendar } from "./js/calendar.js";
import { renderGames } from "./js/games.js";
import { renderApify } from "./js/apify.js";
import { renderPlotflight } from "./js/plotflight.js";
import { renderLearning, renderLearningGroup } from "./js/learning.js";
import { renderCrash } from "./js/crash.js";
import { renderMarketing } from "./js/marketing.js";
import { renderTelegram } from "./js/telegram.js";
import { renderEconomics } from "./js/economics.js";
import { renderDocs } from "./js/docs.js";
import { renderInvest } from "./js/invest.js";
import { renderAivis } from "./js/aivis.js";
import { renderImprove } from "./js/improve.js";
import { renderExperiments, renderExperimentsLink } from "./js/experiments.js";
import { renderTodo } from "./js/todo.js";
import { renderDecisions } from "./js/decisions.js";
import { renderGuide, renderProblems } from "./js/problems.js";
import { initNav } from "./js/nav.js";
import { loadToday, renderToday } from "./js/today.js";
import { renderOverleg } from "./js/overleg.js";
import { renderVillage } from "./js/village.js";
import { renderCeoTalk, renderCeoToday } from "./js/ceoTalk.js";
import { renderBrein } from "./js/brein.js";
import { renderEstate } from "./js/estate.js";

const TOKEN_KEY = "agency-brain-token";
const REFRESH_MS = 30_000;
let timer = null;
let active = "today";

function readToken() {
  try {
    return localStorage.getItem(TOKEN_KEY) ?? "";
  } catch {
    return "";
  }
}
function saveToken(v) {
  state.token = v;
  try {
    if (v) localStorage.setItem(TOKEN_KEY, v);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    /* private mode: the token lives only for this page load */
  }
}

function render() {
  const d = state.data;
  if (!d) return;
  $("mode-badge").textContent = window.AGENCY_PREVIEW ? (window.AGENCY_PREVIEW.label ?? "Voorbeelddata") : d.dryRun ? "Dry run" : "Live";
  $("mode-badge").dataset.live = String(!d.dryRun && !window.AGENCY_PREVIEW);
  $("updated").textContent = `Bijgewerkt ${new Date(d.generatedAt).toLocaleTimeString("nl-NL")}`;
  const count = $("problem-count");
  count.hidden = d.problems.length === 0;
  count.textContent = d.problems.length;
  const sideStatus = $("side-status");
  sideStatus.className = `side-status s-${d.overall.status}`;
  sideStatus.textContent = d.overall.headline;

  renderDecisions(d);
  renderToday(d);
  renderVillage(d);
  renderBrainMap(d);
  renderOverview(d);
  renderPlan(d);
  renderRoutify(d);
  // Copy-trade loads a lot (its blocks fetch their own data): only while its page is open, not while Jarne types in it.
  if (active === "copytrade" && !document.getElementById("copytrade-body")?.contains(document.activeElement)) renderCopyTrade();
  if (active === "estate") renderEstate();
  renderVideos();
  renderYoutube();
  renderClips();
  renderInvest();
  renderAivis();
  renderTodo(d);
  renderIdeas(d);
  renderStatsUpload(d);
  renderHandbook(d);
  renderAgents(d);
  renderProblems(d);
  renderGuide(d);
  renderActivity(d);
  renderBrain(d);
  // These two keep local state (selection, typed text), so only refresh when visible.
  if (active === "businesses") renderBusinesses(d);
  if (active === "chat") renderChat(d);
  // Crash Explainer: refresh after an action, but not while Jarne is typing in its settings form.
  if (active === "crash" && !document.getElementById("crash-body")?.contains(document.activeElement)) renderCrash();
  // Every agent learns (15 Dec): the RoamGem growth strategist's block, refreshed while its page is open.
  if (active === "routify" && !document.getElementById("routify-growth")?.contains(document.activeElement)) renderLearning("roamgem-growth", "routify-growth");
  // Every agent learns (15 Dec): a coach per YouTube channel (ids yt-*, from the API list) and Crash Explainer's block.
  if (active === "youtube" && !document.getElementById("youtube-learning")?.contains(document.activeElement)) renderLearningGroup("yt-", "youtube-learning");
  if (active === "crash" && !document.getElementById("crash-learning")?.contains(document.activeElement)) renderLearning("crash-explainer", "crash-learning");
  // Clipping (clipzss) and the crypto radar on the loop (15 Dec): their blocks on Clips indienen and Beleggen.
  if (active === "clips" && !document.getElementById("clips-learning")?.contains(document.activeElement)) renderLearning("clipping", "clips-learning");
  if (active === "invest" && !document.getElementById("invest-learning")?.contains(document.activeElement)) renderLearning("invest", "invest-learning");
  // CEO and Debug on the loop (16 Dec): their blocks under the agent cards on Agents.
  for (const id of ["ceo", "debug"]) if (active === "agents" && !document.getElementById(`agents-learning-${id}`)?.contains(document.activeElement)) renderLearning(id, `agents-learning-${id}`);
  // Overleg (16 Dec): refreshed while open, but not while Jarne types a question.
  if (active === "overleg" && !document.getElementById("overleg-body")?.contains(document.activeElement)) renderOverleg();
  // The Verbeterlijst (17 Dec): refreshed while open, with the improver's scoreboard under it.
  if (active === "improve") { renderImprove(); renderLearning("self-improve", "improve-learning"); }
  // Experimenten (22 Dec): the weekly overview, and its one-line link on Agents and Mijn dashboard.
  if (active === "experiments") renderExperiments();
  if (active === "agents") renderExperimentsLink("agents-experiments");
  if (active === "today") renderExperimentsLink("today-experiments");
  // Marketing & SEO per business (15 Dec): the overview of every strategist, and each business's own block on its page.
  for (const [section, box, business] of MARKETING_BLOCKS) {
    if (active === section && !document.getElementById(box)?.contains(document.activeElement)) renderMarketing(box, business);
  }
}

/** Where the marketing & SEO blocks go: the overview (every business, from the API list) and the pages that exist. */
const MARKETING_BLOCKS = [["marketing", "marketing-body", null], ["routify", "routify-marketing", "roadgem"], ["crash", "crash-marketing", "crash-explainer"], ["apify", "apify-marketing", "apify-store"]];

async function load() {
  try {
    state.data = await api("/api/dashboard");
    render();
  } catch (err) {
    if (err.message !== "unauthorized") toast(`Laden mislukt: ${err.message}`);
  }
}
state.onReload = load;

function showLogin(message = "") {
  clearInterval(timer);
  $("app").hidden = true;
  $("login").hidden = false;
  $("login-error").textContent = message;
  $("token").focus();
}

async function start() {
  $("login").hidden = true;
  $("app").hidden = false;
  await load();
  clearInterval(timer);
  // Not while "Praat met de CEO" is open (23 Dec, Jarne: "het blijft haperen"): that page loads its own data, and
  // re-drawing every hidden page every 30 s stalled the phone in the middle of a streaming answer.
  timer = setInterval(() => document.visibilityState === "visible" && active !== "ceo" && load(), REFRESH_MS);
}

window.addEventListener("unauthorized", () => showLogin("Die code werd niet geaccepteerd."));
window.addEventListener("section", (e) => {
  active = e.detail;
  if (active === "businesses") renderBusinesses(state.data);
  if (active === "chat") renderChat(state.data);
  if (active === "today") { loadToday(); renderCeoToday("today-ceo"); }
  if (active === "ceo") renderCeoTalk();
  if (active === "brein") renderBrein();
  if (active === "estate") renderEstate();
  // Back from the CEO page (no refresh ran there): fresh numbers at once.
  if (active !== "ceo" && state.data && Date.now() - Date.parse(state.data.generatedAt) > REFRESH_MS) load();
  if (active === "copytrade") renderCopyTrade();
  if (active === "clips") { renderClips(true); renderLearning("clipping", "clips-learning"); }
  if (active === "invest") renderLearning("invest", "invest-learning");
  if (active === "agents") for (const id of ["ceo", "debug"]) renderLearning(id, `agents-learning-${id}`);
  if (active === "calendar") renderCalendar();
  if (active === "games") renderGames();
  if (active === "apify") renderApify();
  if (active === "plotflight") renderPlotflight();
  if (active === "routify") renderLearning("roamgem-growth", "routify-growth");
  if (active === "youtube") renderLearningGroup("yt-", "youtube-learning");
  if (active === "crash") { renderCrash(); renderLearning("crash-explainer", "crash-learning"); }
  for (const [section, box, business] of MARKETING_BLOCKS) if (active === section) renderMarketing(box, business);
  if (active === "telegram") renderTelegram();
  if (active === "economics") renderEconomics();
  if (active === "docs") renderDocs();
  if (active === "overleg") renderOverleg();
  if (active === "improve") { renderImprove(true); renderLearning("self-improve", "improve-learning"); }
  if (active === "experiments") renderExperiments(true);
  if (active === "agents") renderExperimentsLink("agents-experiments");
  if (active === "today") renderExperimentsLink("today-experiments");
  if (active === "today") renderCeoToday("today-ceo");
});

$("login-form").addEventListener("submit", (e) => {
  e.preventDefault();
  saveToken($("token").value.trim());
  start();
});
$("logout").addEventListener("click", () => {
  saveToken("");
  showLogin();
});
$("refresh").addEventListener("click", load);
$("guide-search").addEventListener("input", () => state.data && renderGuide(state.data));
$("filter-agent").addEventListener("change", () => state.data && renderActivity(state.data));
$("filter-level").addEventListener("change", () => state.data && renderActivity(state.data));
$("brain-kind").addEventListener("change", () => state.data && renderBrain(state.data));
$("brain-search").addEventListener("input", () => state.data && renderBrain(state.data));
$("plan-mine").addEventListener("change", () => state.data && renderPlan(state.data));
$("routify-mine").addEventListener("change", () => state.data && renderRoutify(state.data));
$("todo-done").addEventListener("change", () => state.data && renderTodo(state.data));
document.addEventListener("visibilitychange", () => document.visibilityState === "visible" && state.data && active !== "ceo" && load());
initChat();
initStatsUpload();

// The menu (16 Dec): 6 top items, built from the sections that exist.
initNav();
// The token first: opening a page can fetch its data.
if (!window.AGENCY_PREVIEW) state.token = readToken();

// A link from Telegram (".../dashboard/#decisions") opens that page; otherwise the last one opened in this tab, else Vandaag.
const exists = (id) => Boolean(id) && Boolean(document.getElementById(`section-${id}`));
let saved = null;
try {
  saved = sessionStorage.getItem("agency-brain-section");
} catch {
  /* storage unavailable */
}
// "#overleg?thread=…" (a link in an Overleg approval) opens the page; js/overleg.js reads the thread itself.
const fromLink = location.hash.slice(1).split("?")[0];
openSection(exists(fromLink) ? fromLink : exists(saved) ? saved : "today");
window.addEventListener("hashchange", () => {
  const page = location.hash.slice(1).split("?")[0];
  if (exists(page)) openSection(page);
});
// "#today" or "#decisions" also names an element on the page: the browser would jump past the top bar to it.
window.addEventListener("load", () => window.scrollTo({ top: 0 }), { once: true });

if (window.AGENCY_PREVIEW) {
  $("logout").hidden = true;
  start();
} else {
  if (state.token) start();
  else showLogin();
}
