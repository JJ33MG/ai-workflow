# Telegram: three example messages (12 Dec)

Exactly as the new code renders them (`src/lib/notify.ts`), built from real production data of 12 Dec: three of the
Black Box videos the check sent back, a real Scout idea of that morning, and that evening's numbers.

## 1. Approval: three videos at once

First one album with the three videos (playable, with sound); each video has its number as caption:

```
[video] 1. A Plane Was Standing on the Runway in the Dark | Japan Airlines Fligh…
[video] 2. An A350 hit a plane on the runway in Tokyo. 379 on board.
[video] 3. Cleared to Land, Lined Up With a Taxiway | Air Canada Flight 759
```

Then one message with the buttons:

```
🟡 3 om te keuren · YouTube · The Black Box Files
1. A Plane Was Standing on the Runway in the… · ⚠️ te stil: -19.72 LUFS
2. An A350 hit a plane on the runway in Toky… · ⚠️ te stil: -19.67 LUFS
3. Cleared to Land, Lined Up With a Taxiway… · ⚠️ te stil: -19.48 LUFS

[ ✅ 1 ] [ ❌ 1 ]
[ ✅ 2 ] [ ❌ 2 ]
[ ✅ 3 ] [ ❌ 3 ]
[ ℹ️ Meer ]   → dashboard, Beslissingen
```

A tap removes only that row; the other videos stay tappable. A single approval is one message: the video (or photo, or
picture card) with this caption and the buttons right under it:

```
[video]
🟡 A Plane Was Standing on the Runway in the Dark | Japan Airlines Fligh…
📍 YouTube · The Black Box Files
🕒 na jouw akkoord · ⚠️ te stil: -19.72 LUFS
[ ✅ Goedkeuren ] [ ❌ Afwijzen ]
[ ℹ️ Meer ]
```

Before, each of these was two messages: the video, then "🟡 Jouw akkoord nodig: …" with the whole YouTube description
and the check's reasons (800–1,200 characters).

## 2. Idea

```
💡 Bloedwaarden-Uitleg: bloedtest-PDF in gewone taal uitgelegd
Wat: De gebruiker uploadt een PDF van zijn bloedtest.
Verdienen: Na een half jaar is €150-700 per maand realistisch.
Kost: Domein ongeveer €10-15 per jaar. · moeite medium
Risico: Gezondheidsgegevens vallen onder strenge AVG-regels.

[ 👍 Ja ] [ 👎 Nee ] [ 🕐 Later ]
```

Before: a header message, then about 2,000 characters per idea (summary, why now, money, cost, effort, first step, risks,
sources). The rest stays on the dashboard (Ideeën). From now on Scout also writes these fields short, with the source of
the amount (e.g. "(bron: example.com)").

## 3. Evening digest (21:05)

```
🌙 Avond · za 12 dec (+5 in het overzicht)
💰 vandaag: omzet €0,00, kosten €0,26 · maand netto -€7,23
🎬 Video's: Vandaag online: The Black Box Files 2, RoamGem 1 · controle: 4 zelf, 19 naar jou
   The Black Box Files: Off the Runway, Into a Ravine
✂️ clipzss: 3 clips klaar om te publiceren en in te dienen → Clips indienen · 16 reel(s) online vandaag
🤖 Trader: Copy-trade papier dag 14/21: 0 van 4 klaar voor live → Copy-trade
   Papier €100: nu €100,00 (+0,0%, BTC +0,0%) · vandaag +€0,00, 1 gekocht, 0 verkocht, 1 open
🟡 13 wachten op jouw akkoord
Meer: https://ai-workflow-production-4c95.up.railway.app/dashboard/

[ 📥 Toon wat wacht (13) ]
[ 📊 Dashboard ]
```

This one message replaces, that evening: the clipzss message (18:31), the copy-trade report (20:00, 5,800 characters in
two messages), the video overview (20:15), the paper portfolio (21:05) and
every "Op YouTube gezet" message. On weekdays the stock radar (~2,500 characters at 18:07) becomes one more line: "📈 Beleggen: Aandelenradar: VS HHH, ECVT, LPG · EU ARGX.BR, UCB.BR, INVE-B.ST → Beleggen". "(+5 in het overzicht)" means five messages were held back by the daily cap;
"📥 Toon wat wacht" sends the waiting approvals, with their videos, when Jarne taps it.
