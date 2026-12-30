---
title: "Klanten en betalingen"
business: [roadgem, crash-explainer, plotflight]
tags: [klanten, betalingen, postvak]
updated: 2026-12-29
---

# Klanten en betalingen

Zie ook: [[crash-explainer]], [[plotflight-product]], [[roamgem-site]]

The rule "Customers get what they pay for" is in CLAUDE.md: it counts for every business.

## Regels

- A message for every customer, and no mail lost (Jarne, 29 Dec: "vanaf het moment dat ik een abonnee heb op roadgem, vanaf iemand die koopt op Crash Explainer, of op PlotFlight, moet ik een soort van melding krijgen op het agency brain … zeker bij de eerste, zodat ik kan nakijken of dat alles correct verloopt"; "ik zou niet willen dat we al antwoorden hebben ontvangen … of dat er nog geen enkele e-mail is toegekomen"): every payment goes to Telegram at once (the first of a business says so) and stands in the block "Klanten" on Vandaag with a check per step; a step that fails is a second message. `src/lib/customers.ts` (pure), `src/customers.ts` (task `routify:customers`, after every stats round and right after a payment; reads RoamGem's `/api/stats/payments`, the one place with the Stripe key; books Sale rows), GET `/api/customers`. Crash Explainer's post: `src/lib/crashPost.ts` reads inbox and spam of the last 30 days, seen or not, keeps what people wrote, sends a stranger's mail to Jarne and counts what the receiving servers report (DMARC); block "Postvak" on the Crash Explainer page. A new business that sells must appear in `customerList`. Known gap (found 29 Dec after the deploy): the payment links of Crash Explainer and PlotFlight live in other Stripe accounts than RoamGem's, so there only the ORDER is announced at once. PlotFlight: solved in code on 30 Dec, works once PLOTFLIGHT_STRIPE_KEY is in Railway (payments and euro amounts). Crash Explainer still needs its own key.
