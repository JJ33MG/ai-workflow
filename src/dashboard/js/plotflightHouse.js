// PlotFlight page, the house film (29 Dec): what each customer sent, the photos per room and the floor plan. The photos
// are private: they come through the admin route with the token, never as a plain link. Server text only through h().
import { fill, h, stamp, state, toast } from "./core.js";

const MISSING = { rooms: "foto's van de kamers", outside: "foto's van de buitenkant" };

/** The order's photos in groups: [["Buitenkant", files], ["Keuken", files], ..., ["Plattegrond", files]]. */
export function photoGroups(files) {
  const rooms = new Map();
  for (const f of files) if (f.kind === "room") rooms.set(f.room || "Kamer zonder naam", [...(rooms.get(f.room || "Kamer zonder naam") ?? []), f]);
  const of = (kind) => files.filter((f) => f.kind === kind);
  return [["Buitenkant", of("outside")], ...rooms, ["Plattegrond", of("plan")]].filter(([, l]) => l.length);
}

/** One line on where the photos of an order stand. */
export function houseLine(o) {
  const files = o.house?.files ?? [], plan = files.some((f) => f.kind === "plan"), photos = files.filter((f) => f.kind !== "plan").length;
  if (!files.length && o.house?.deletedAt) return `Foto's gewist op ${stamp(o.house.deletedAt)}.`;
  const missing = (o.missing ?? []).map((m) => MISSING[m] ?? m);
  const have = [photos ? `${photos} ${photos === 1 ? "foto" : "foto's"}` : "", plan ? "plattegrond" : "geen plattegrond (dan tonen we geen maten)"].filter(Boolean).join(", ");
  if (missing.length) return `${have}. Ontbreekt nog: ${missing.join(" en ")}. De klant heeft een link om ze te sturen.`;
  return `${have}${o.listing ? ", link van de klant" : ""}. ${o.house?.doneAt ? `Alles binnen op ${stamp(o.house.doneAt)}: nakijken en de betaallink mailen.` : "De klant is nog bezig."}`;
}

async function blobOf(order, f) {
  const res = await fetch(`/api/plotflight/orders/${order.id}/photo-files/${f.id}`, { headers: { authorization: `Bearer ${state.token}` } });
  if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error ?? `fout ${res.status}`);
  return URL.createObjectURL(await res.blob());
}

/** Opens the photos of one order under its line, group by group. */
async function showPhotos(button, order, box) {
  button.disabled = true;
  try {
    const groups = [];
    for (const [name, files] of photoGroups(order.house.files)) {
      const figs = [];
      for (const f of files) {
        const url = await blobOf(order, f);
        figs.push(f.type === "pdf"
          ? h("p", { class: "flush" }, h("a", { href: url, download: `${order.id}-plattegrond.pdf` }, "Plattegrond (pdf) bewaren"))
          : h("figure", {}, h("a", { href: url, target: "_blank", rel: "noopener" }, h("img", { src: url, alt: name })), h("figcaption", {}, `${f.w} × ${f.h}`)));
      }
      groups.push(h("h4", {}, `${name} (${files.length})`), h("div", { class: "dec-photos" }, ...figs));
    }
    fill(box, ...groups);
    button.remove();
  } catch (err) { toast(`Foto's laden mislukte: ${err.message}`); button.disabled = false; }
}

/** The block with every house-film order; nothing at all while there is none. */
export function houseBlock(orders) {
  const mine = orders.filter((o) => o.package === "home_inside");
  if (!mine.length) return null;
  return h("div", { class: "panel" }, h("h2", {}, `Woningfilm: foto's van klanten (${mine.length})`),
    ...mine.map((o) => {
      const box = h("div", {}), link = /^https?:\/\//i.test(o.listing ?? "") ? o.listing : null;
      return h("div", {}, h("h3", {}, `${o.address} · ${o.name}`), h("p", { class: "flush" }, `${o.id}: ${houseLine(o)}`),
        link ? h("p", { class: "flush" }, "Link van de klant: ", h("a", { href: link, target: "_blank", rel: "noopener noreferrer" }, link)) : null,
        o.house?.files?.length ? h("div", { class: "actions" }, h("button", { class: "btn btn-sm", onclick: (e) => showPhotos(e.currentTarget, o, box) }, "Foto's per kamer tonen")) : null, box);
    }));
}
