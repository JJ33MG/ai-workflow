// Decisions page (Jarne, 2 Dec): every open decision in one place, each with what it is about
// (the video, the photos, the before/after) and big Yes and No buttons.
import { $, AGENT_LABEL, act, ago, empty, fill, h, money, openSection } from "./core.js";

// What Yes and No do, per kind of decision, in plain words.
const MEANING = {
  copytrade_live: ["Er gaat echt geld in copy-trade, met de harde limieten hieronder.", "Copy-trade blijft op papier."],
  video_post: ["De video gaat online op de genoemde platforms.", "De video wordt niet gepost."],
  social_post: ["De post gaat online op Facebook en Instagram.", "De post wordt niet geplaatst."],
  routify_video: ["Het videoplan wordt uitgewerkt tot een echte video (die krijg je daarna opnieuw te zien).", "Het plan vervalt."],
  collection_seo: ["De nieuwe titels en tags komen op Etsy.", "De listings blijven zoals ze zijn."],
  printify_photo_order: ["De lifestylefoto wordt de eerste foto van die listings.", "De foto's blijven zoals ze zijn."],
  etsy_publish: ["De listings gaan live op Etsy.", "De listings blijven in concept."],
  printful_order_confirm: ["De bestelling wordt bij Printful betaald en gedrukt.", "De bestelling wordt niet betaald."],
};

const PLATFORM = { tiktok: "TikTok", youtube: "YouTube", instagram: "Instagram", facebook: "Facebook", pinterest: "Pinterest", x: "X" };

function mediaBlock(m) {
  if (!m) return null;
  return h(
    "div",
    { class: "dec-media" },
    m.videoUrl && h("video", { src: m.videoUrl, controls: true, preload: "metadata", playsinline: true }),
    m.photos.length > 0 &&
      h(
        "div",
        { class: "dec-photos" },
        m.photos.slice(0, 8).map((p) =>
          h("figure", {}, h("a", { href: p.url, target: "_blank", rel: "noopener" }, h("img", { src: p.url, alt: p.caption ?? "", loading: "lazy" })), p.caption && h("figcaption", {}, p.caption)),
        ),
      ),
    m.caption && h("div", { class: "dec-caption" }, h("span", { class: "muted" }, "Tekst bij de post: "), m.caption),
    m.platforms.length > 0 && h("div", { class: "dec-platforms" }, m.platforms.map((p) => h("span", { class: "badge" }, PLATFORM[p] ?? p))),
    m.changes.length > 0 &&
      h(
        "div",
        { class: "dec-changes" },
        m.changes.map((c) =>
          h(
            "div",
            { class: c.photo ? "dec-change" : "dec-change no-photo" },
            c.photo && h("img", { src: c.photo, alt: "", loading: "lazy" }),
            h(
              "div",
              {},
              h("div", { class: "dec-before" }, h("span", { class: "muted" }, "Nu: "), c.beforeTitle),
              h("div", { class: "dec-after" }, h("span", { class: "muted" }, "Nieuw: "), c.afterTitle),
              (c.added.length > 0 || c.removed.length > 0) &&
                h(
                  "div",
                  { class: "dec-tags" },
                  c.added.map((t) => h("span", { class: "tag tag-add" }, `+ ${t}`)),
                  c.removed.map((t) => h("span", { class: "tag tag-del" }, `− ${t}`)),
                ),
            ),
          ),
        ),
      ),
  );
}

function card(a) {
  const amount = a.amountCents != null ? money(a.amountCents, a.currency) : null;
  const [yes, no] = MEANING[a.kind] ?? ["Het voorstel wordt uitgevoerd.", "Het voorstel vervalt."];
  const long = (a.details ?? "").length > 400;
  return h(
    "article",
    { class: "panel dec-card", id: `dec-${a.id}` },
    h("div", { class: "dec-head" }, h("span", { class: "badge" }, AGENT_LABEL[a.agentId] ?? a.agentId), h("span", { class: "muted" }, `gevraagd ${ago(a.createdAt)}`), amount && h("strong", { class: "dec-amount" }, amount)),
    h("h2", { class: "dec-title" }, a.title),
    mediaBlock(a.media),
    a.details &&
      (long
        ? h("details", { class: "dec-details" }, h("summary", {}, "Alle uitleg tonen"), h("div", { class: "pre" }, a.details))
        : h("div", { class: "dec-details pre" }, a.details)),
    h("ul", { class: "dec-meaning" }, h("li", {}, h("strong", {}, "Ja: "), yes), h("li", {}, h("strong", {}, "Nee: "), no)),
    h(
      "div",
      { class: "actions dec-actions" },
      h("button", { class: "btn btn-primary dec-yes", onclick: (e) => act(e.currentTarget, `/api/approvals/${a.id}/approve`, null, `Ja zeggen op "${a.title}"${amount ? ` (${amount})` : ""}?`) }, "✓ Ja"),
      h("button", { class: "btn btn-danger dec-no", onclick: (e) => act(e.currentTarget, `/api/approvals/${a.id}/reject`, null, `Nee zeggen op "${a.title}"?`) }, "✕ Nee"),
    ),
  );
}

/** A banner on the start pages that leads to the Decisions page. */
function banner(n) {
  return n === 0
    ? null
    : h(
        "button",
        { class: "dec-banner", onclick: () => openSection("decisions") },
        h("strong", {}, `${n} ${n === 1 ? "beslissing wacht" : "beslissingen wachten"} op jou`),
        h("span", {}, "Bekijken en Ja of Nee kiezen →"),
      );
}

export function renderDecisions(d) {
  const list = d.approvals ?? [];
  const badge = $("decision-count");
  if (badge) {
    badge.textContent = String(list.length);
    badge.hidden = list.length === 0;
  }
  fill("decisions-banner-map", banner(list.length));
  fill("decisions-banner-overview", banner(list.length));
  fill("decisions", list.length === 0 ? empty("Er wacht niets op een beslissing.", true) : list.map(card));
}
