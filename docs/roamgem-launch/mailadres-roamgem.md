# RoamGem: mail versturen als hello@roamgem.com (2 jan 2027)

Nog niet aan Jarne gevraagd: eerst moeten er genoeg goede verhuurders zijn. Gelezen in de hulp van Google via
zoekresultaten (de pagina's zelf zijn hier geblokkeerd), dus knopteksten kunnen iets afwijken.

- **Weg:** roamgem.com als "user alias domain" bij de bestaande Google Workspace van PlotFlight. Google: geen extra kosten
  per gebruiker. `hello@plotflight.com` krijgt dan vanzelf ook `hello@roamgem.com`.
- **Doorsturen blijft:** de mail voor roamgem.com komt binnen via Cloudflare (MX nagekeken op 2 jan). Google en Cloudflare kunnen
  niet samen MX hebben; met "Skip Google MX setup" blijft Cloudflare ontvangen en mag Google verzenden.
- **Risico:** volgens een oude forumpost tekent Google mail van een aliasadres niet altijd met de sleutel van dat domein. Dus
  eerst een proefmail en de koppen nakijken, dan pas een echte.

## Wat Jarne doet (ongeveer 10 minuten)
1. https://admin.google.com/ac/domains/manage (als hello@plotflight.com) → **Add a domain** → `roamgem.com` → **User alias domain**.
2. Kies **My domain uses a different host**. De regel `google-site-verification=…` in de chat plakken (niet geheim) en in
   Cloudflare zetten: dash.cloudflare.com → roamgem.com → DNS → Add record → TXT, naam `@`.
3. Terug naar Google → **Confirm**. Daarna bij roamgem.com **Skip Google MX setup** → **I use another mail server**.
4. https://admin.google.com/ac/apps/gmail/authenticateemail → roamgem.com → **Generate new record** → de regel als TXT in Cloudflare → **Start authentication**.
5. In Cloudflare de bestaande SPF-regel vervangen door `v=spf1 include:_spf.mx.cloudflare.net include:_spf.google.com ~all`.
6. In Gmail: Instellingen → Accounts → **Send mail as** → `hello@roamgem.com`.

Bronnen: [alias domain](https://knowledge.workspace.google.com/admin/domains/add-a-user-alias-domain-or-secondary-domain),
[Skip Google MX](https://knowledge.workspace.google.com/admin/gmail/advanced/skipping-google-workspace-mx-record-setup),
[DKIM](https://knowledge.workspace.google.com/admin/security/set-up-dkim),
[SPF](https://knowledge.workspace.google.com/admin/security/set-up-spf).
