// The mails around a customer's photos for the house film (29 Dec): what we received, what is missing, and the link to
// send the rest. Same voice and layout as lib/plotflight.ts; everything the customer typed is repeated through echoText.
import { echoText } from "./echoText.js";
import { type MailParts, type PlotOrder, NL_COUNTRY, SIGN, esc, first, html, nlEnglish, nlMail } from "./plotflight.js";
import { HOUSE, KEEP_DAYS, LINK_DAYS, UNFINISHED_HOURS, missingOf, perRoom } from "./plotHouse.js";

type Order = PlotOrder & { id: string };
const n = (k: number, one: string, many: string) => `${k} ${k === 1 ? one : many}`;

/** What came in, as one line per part. */
export function received(o: Order): string[] {
  const nl = o.lang === "nl", files = o.house?.files ?? [], out: string[] = [];
  const rooms = perRoom(files), k = rooms.reduce((a, r) => a + r[1], 0), outside = files.filter((f) => f.kind === "outside").length, plan = files.filter((f) => f.kind === "plan").length;
  const per = rooms.map(([r, c]) => `${r ? echoText(r, 40) : nl ? "zonder naam" : "no room name"} ${c}`).join(", ");
  if (k) out.push(nl ? `${n(k, "foto", "foto's")} van binnen (${per})` : `${n(k, "photo", "photos")} of the inside (${per})`);
  if (outside) out.push(nl ? `${n(outside, "foto", "foto's")} van de buitenkant` : `${n(outside, "photo", "photos")} of the outside`);
  if (plan) out.push(nl ? "de plattegrond" : "the floor plan");
  if (o.listing) out.push(nl ? "uw link naar de foto's" : "your link to the photos");
  return out;
}
const missing = (o: Order): string[] => missingOf(o).map((m) => o.lang === "nl" ? (m === "rooms" ? "foto's van elke kamer" : "foto's van de buitenkant") : m === "rooms" ? "photos of each room" : "photos of the house outside");

/** After the form: what we have, what is missing, and what happens next. `link` = null when the server cannot take photos. */
export function houseReceivedEmail(order: Order, link: string | null): MailParts {
  const o = { ...order, name: echoText(order.name, 80), address: echoText(order.address), country: echoText(order.country, 60), ...(order.county ? { county: echoText(order.county, 120) } : {}) };
  const have = received(o), lack = missing(o), hasPlan = (o.house?.files ?? []).some((f) => f.kind === "plan"), stored = (o.house?.files ?? []).length > 0;
  if (o.lang === "nl") {
    const send = link ? `Stuur ze via uw eigen link: ${link}` : "Antwoord op deze mail met de foto's of met een link naar uw map of advertentie.";
    return nlMail(lack.length ? `Uw woningfilm bij PlotFlight (${o.id}): we hebben nog foto's nodig` : `Uw woningfilm bij PlotFlight (${o.id}): we kijken alles na`, [
      `Beste ${o.name},`,
      `Bedankt voor uw bestelling: woningfilm, buiten en binnen, voor ${o.address}${o.county ? `, ${o.county}` : ""} (${NL_COUNTRY[o.country] ?? o.country}). Uw nummer is ${o.id}.`,
      have.length ? `Dit hebben we ontvangen: ${have.join("; ")}.` : "We hebben nog geen foto's ontvangen.",
      ...(lack.length ? [`Dit ontbreekt nog: ${lack.join(" en ")}. ${send}`, ...(stored ? [`Doet u dat graag binnen ${UNFINISHED_HOURS} uur? Daarna wissen we wat al binnen is en stuurt u alles opnieuw.`] : [])] : []),
      ...(!hasPlan ? [`Hebt u een plattegrond met maten? ${link ? (lack.length ? "Voeg hem toe via dezelfde link" : `Voeg hem toe via ${link}`) : "Stuur hem mee"}. Dan zien kopers de hele indeling in 3D, met de grootte van elke kamer. Zonder plattegrond kan het ook; dan tonen we geen maten.`] : []),
      `Wat er dan gebeurt: we kijken de officiële kaartgegevens en uw foto's na. U betaalt pas nadat we bevestigd hebben dat we de film kunnen maken; we mailen u dan de betaallink. Binnen ${HOUSE.hours} uur na uw betaling krijgt u de film, een versie zonder onze naam erin en de feitenfiche per mail.`,
      ...nlEnglish(o),
      `Uw foto's zijn alleen voor deze film. We wissen ze ${KEEP_DAYS} dagen na de levering.${link ? ` De link is persoonlijk en werkt ${LINK_DAYS} dagen.` : ""}`,
      "Hebt u een vraag? Antwoord gewoon op deze mail."]);
  }
  const send = link ? `Send them through your own link: ${link}` : "Reply to this email with the photos, or with a link to your folder or listing.";
  const lines = [
    `Hi ${first(o.name)},`,
    `Thanks for your order: house film, outside and inside, for ${o.address}${o.county ? `, ${o.county}` : ""} (${o.country}). Order number: ${o.id}.`,
    have.length ? `What we received: ${have.join("; ")}.` : "We have not received any photos yet.",
    ...(lack.length ? [`Still missing: ${lack.join(" and ")}. ${send}`, ...(stored ? [`Please do that within ${UNFINISHED_HOURS} hours. After that we delete what came in, and you would have to send everything again.`] : [])] : []),
    ...(!hasPlan ? [`Do you have a floor plan with sizes? ${link ? (lack.length ? "Add it through the same link" : `Add it here: ${link}`) : "Send it along"}. Your buyers will then see the whole layout in 3D, with the size of every room. It also works without one; we then show no sizes.`] : []),
    `What happens next: we check the official map data and your photos. You only pay once we confirm we can make the film; we then email you the payment link. Within ${HOUSE.hours} hours of your payment you get the film, a version without our name in it for the MLS, and the fact sheet by email.`,
    `Your photos are only used for this film. We delete them ${KEEP_DAYS} days after delivery.${link ? ` The link is personal and works for ${LINK_DAYS} days.` : ""}`,
    "Questions? Just reply to this email.",
  ];
  return { subject: lack.length ? `Your PlotFlight house film ${o.id}: we still need photos` : `Your PlotFlight house film ${o.id}: we're checking everything`, text: [...lines, "", SIGN].join("\n\n"), html: html(lines.map(esc)) };
}

/** Later, when the rest came in through the link. */
export function photosInEmail(order: Order): MailParts {
  const o = { ...order, name: echoText(order.name, 80) }, have = received(o);
  if (o.lang === "nl") return nlMail(`Uw woningfilm bij PlotFlight (${o.id}): alles is binnen`, [
    `Beste ${o.name},`, `Bedankt, we hebben nu alles voor bestelling ${o.id}: ${have.join("; ")}.`,
    "We kijken de officiële kaartgegevens en uw foto's na en mailen u de betaallink zodra we weten dat we de film kunnen maken. Voordien betaalt u niets."]);
  const lines = [`Hi ${first(o.name)},`, `Thank you, we now have everything for order ${o.id}: ${have.join("; ")}.`,
    "We check the official map data and your photos, and email you the payment link once we know we can make the film. There is nothing to pay before that."];
  return { subject: `Your PlotFlight house film ${o.id}: everything is in`, text: [...lines, "", SIGN].join("\n\n"), html: html(lines.map(esc)) };
}
