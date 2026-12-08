# Instagram clipaccount koppelen (checklist, nagekeken in Meta's documentatie op 9 dec)

Bron: developers.facebook.com/documentation/instagram-platform/instagram-api-with-unified-login (get-started, business-onboarding).

Al gedaan (8 dec): app `clipszposter` (2401771533912171) in een portfolio, clipssz83 als Instagram Tester (geaccepteerd),
configuratie 1784698645936518 "Instagram Login Compatible", redirect URL opgeslagen, CLIPS_META_APP_ID en
CLIPS_META_APP_SECRET in Railway.

Nog te doen (Jarne, ~5 min):
1. Weet het wachtwoord van clipssz83 (inloggen gebeurt in de browser, niet in de app).
2. Open de inloglink (met prompt=login, zodat je met Instagram kunt inloggen in plaats van als je Facebook-profiel).
3. Kies "Inloggen met Instagram", log in als clipssz83.
4. Kies een bedrijfsportfolio (niet All You Can Wish), dan clipssz83, sla het advertentieaccount over, bevestig.
5. Je komt uit op "Instagram gekoppeld: @clipssz83". Claude checkt /api/instagram/clips/status.

Inloglink (met prompt=login, nagekeken in de get-started-gids, stap 4):
https://www.facebook.com/v21.0/dialog/oauth?client_id=2401771533912171&config_id=1784698645936518&redirect_uri=https%3A%2F%2Fai-workflow-production-4c95.up.railway.app%2Fapi%2Finstagram%2Fcallback&response_type=code&prompt=login

Lukt koppelen niet: op Clips indienen staat bij elke Instagram-clip "Download" en "Kopieer tekst" om met de hand te posten.
