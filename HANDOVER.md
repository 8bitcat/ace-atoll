# Överlämning – Poly Racket: Island Tennis (22 dec 2026)

## Läget nu
- **1.0 bygge 3 väntar på App Review** (WAITING_FOR_REVIEW, AFTER_APPROVAL, inskick `62ef4b80`) med de 6 köpen.
  Tornet väcker sessionen när Apples läge ändras.
- **Inget arbete pågår.** Ingen vakt, loop eller bakgrundsjobb körs, och inget ligger i byggkön eller på grafikkortet.
- **Rapportvalen: 37/39 klara**, men inget är publicerat. p1 och p6 väntar på att 1.0 släpps.
- **Omritningen är klar (22 dec, Opus 5.6)** och ligger i 1.0 bygge 4 i TestFlight. Den är hopslagen med `main` lokalt.
  Före och efter: https://kingensdator.taildec823.ts.net/rapport/gor-ett-spel-likande-racket-rivals-omritning/
- **`main` är inte pushad**, eftersom en push publicerar. Grenen `omritning` är pushad. Ingen självuppdatering medan 1.0 granskas.
- Push kräver GitHub-kontot 8bitcat (annars 403).
- Poly Racket har app-id `6848499832`. 6846996020 är Hollowmere: det id:t låg fel i asc-ny-version.mjs och är rättat 20 dec.
- Bara den här appens session arbetar med appen (inte curried-parasol eller toasty-marble).

## Klart
- **Till självuppdatering efter 1.0** (committat, inte publicerat):
  - s3 hjältenivåer 1–10 med jubel, bollspår och guldversion (`2a54f87`)
  - s4 vänmatch mot en väns hjälte som spöke, 100 mynt per vän och dag (`e27c52c`)
  - s5 Isfjorden, femte ön, fem rivaler och isbana (`89ce8bb`)
  - s6 vind på Stormtoppen och regn på Korallrevet (`6bc2521`)
  - s7 träningsplanen för serve, lobb och stoppboll med stjärnor (`8f17ba4`)
  - s8 dubbel med datorpartner som har eget ULTRA (`cf8e382`)
- **Till bygge 1.1:**
  - s9 Game Center (`2fbb8d4`): topplistorna `aceatoll.lb.dailychallenge` och `aceatoll.lb.islandcup` är skapade i ASC
    (15 språk). Entitlementen är tillbaka i App.entitlements, och App Store-profilen har game-center.
  - p7 Mästarpaketet (`fe93d56`): `io.eightbitcat.aceatoll.masterpack` (6849877130), $4.99 (samma pris som spelets butik),
    READY_TO_SUBMIT, 15 språk, 174 länder utan Kina, egen granskningsbild. Det syns i appen först när App Store gett ett pris.
- Tidigare: spelet, 15 språk, guide, 6 köp, servern `aceatoll.8bitcat.io`, självuppdatering via GitHub Pages och butikssidan.

## Väntar på
- **Apple:** granskningen av 1.0 och de 6 köpen. Inget väntar på byggkön eller grafikkortet.

## Nästa steg när du väcks
**1.0 godkänd (READY_FOR_SALE):**
1. Självuppdateringen: `node tools/slapp.mjs 1.0.1 "Ny grafik, hjältenivåer, vänmatch, Isfjorden, väder, träningsplan och dubbel"`.
   Kommandot committar, taggar och pushar. Skicka `klart.mjs --typ slappt`.
2. Version 1.1: `node app/tools/asc-ny-version.mjs 1.1`.
   - Ta nya App Store-bilder, de gamla visar den gamla grafiken: servern `node tools/serve.mjs 18971`, sedan
     `BASE=http://localhost:18971/ node tools/storebilder.mjs all`. Den nya appikonen följer med bygget.
   - Butikstexterna ska nämna 5 öar och 21 rivaler, dubbel, träningsplanen och Game Center (15 språk, `app/store/sprak/`).
   - Bygg: `wsl.exe -d Ubuntu -- bash /mnt/d/GamesProjects/gor-ett-spel-likande-racket-rivals/ios-linux/bygg.sh ace 1.1`.
   - När bygget är VALID: `node app/tools/asc-testflight.mjs --bundle io.eightbitcat.aceatoll`. Carl ska stå som ACCEPTED eller INSTALLED.
   - Gå igenom likhetskollen, APPLE-FEL.md och grundreglerna.
   - `node app/tools/asc-gamecenter.mjs koppla 1.1` FÖRE inskick (annars 409 BUILD_INDICATES_GAME_CENTER_ENABLED).
   - `node app/tools/asc-app.mjs skicka` med masterpack som inAppPurchaseVersion i samma reviewSubmission.
3. p1: köp Startpaketet i TestFlight-sandlådan och kolla `kop_fel` första dagen efter släppet, sedan `framsteg.mjs --klar p1`.
4. p6: PPO-test med ULTRA-bilden först och undertiteln «9 hjältar · superslag · 16 rivaler», sedan `--klar p6`.

**1.0 avvisad:**
- Läs Apples meddelande via ASC API och rätta felet. Skriv en rad i `D:\GamesProjects\APPLE-FEL.md`.
- Bygg på nytt med `bygg.sh ace 1.0` och skicka in med `asc-app.mjs skicka`.
- Ett nytt 1.0-bygge får med Game Center-entitlementen. Koppla därför Game Center till 1.0 först
  (`asc-gamecenter.mjs koppla 1.0`), eller ta bort entitlementen ur App.entitlements för det bygget.

## Öppna frågor
- Inga till Carl. Alla val följer rekommendationen och står i BESLUT.md.

## Bevis
- BESLUT.md har en rad per del (s3–s9, p7), plus raderna om app-id-felet och hjältesidans z-index.
- Skärmbilder från proven ligger i `shots/` (s3–s9, p7). Alla prov gav «fel: inga».
- Granskningsbilder: `app/store/iap/granskning.jpg` och `app/store/iap/granskning-masterpack.jpg`.
- Verktyg i `app/tools/`: `asc-app.mjs`, `asc-iap.mjs`, `asc-gamecenter.mjs`, `asc-ny-version.mjs`, `asc-testflight.mjs`, och `ios-linux/` (varianten `ace`).
- Commits `2a54f87` … `fe93d56` och den här överlämningen.
