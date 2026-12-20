# Överlämning – Poly Racket: Island Tennis (17 dec 2026, uppdaterad 20 dec)

## Läget nu (20 dec)
- **1.0 bygge 3 väntar fortfarande på App Review** (WAITING_FOR_REVIEW, AFTER_APPROVAL, inskick `62ef4b80`) med de 6 köpen.
- **Rapportvalen är byggda och committade, men inget är publicerat** (37/39 klara, p1 och p6 väntar på Apple):
  - Till självuppdatering efter 1.0: s3 hjältenivåer (`2a54f87`), s4 vänmatch (`e27c52c`), s5 Isfjorden (`89ce8bb`),
    s6 väder (`6bc2521`), s7 träningsplanen (`8f17ba4`), s8 dubbel (`cf8e382`).
  - Till bygge 1.1: s9 Game Center (`2fbb8d4`) och p7 Mästarpaketet (`fe93d56`).
- **Inget är pushat.** `main` ligger 15+ commits före origin. App Store-läget: ingen självuppdatering medan 1.0 granskas.
- **App-id:t:** Poly Racket är `6848499832`. 6846996020 är Hollowmere. asc-ny-version.mjs hade fel id, och det är rättat.
- Ingen vakt eller loop körs. Bara den här sessionen arbetar med appen (inte curried-parasol eller toasty-marble).

## När 1.0 är READY_FOR_SALE – i den här ordningen
1. **Självuppdateringen (s3–s9 och p7 i JS):** `node tools/slapp.mjs 1.0.1 "Hjältenivåer, vänmatch, Isfjorden, väder, träningsplan och dubbel"`
   (committar, taggar och pushar). Mästarpaketet och Game Center-knapparna syns inte i 1.0: köpet saknar pris tills det är
   godkänt, och knapparna visas först när Game Center har loggat in, vilket kräver entitlementen i 1.1.
2. **Version 1.1:** `node app/tools/asc-ny-version.mjs 1.1`.
   - Butikstexterna ska nämna 5 öar och 21 rivaler, dubbel, träningsplanen och Game Center (15 språk, `app/store/sprak/`).
   - Bygg: `wsl.exe -d Ubuntu -- bash /mnt/d/GamesProjects/mobilfabriken/ios-linux/bygg.sh ace 1.1`.
     Entitlementen `com.apple.developer.game-center` är tillbaka, och App Store-profilen har den redan.
   - När bygget är VALID: `asc-testflight.mjs --bundle io.eightbitcat.aceatoll`, och Carl ska stå som ACCEPTED/INSTALLED.
   - Kör likhetskollen, APPLE-FEL.md och grundreglerna.
   - **Game Center före inskick** (annars 409 BUILD_INDICATES_GAME_CENTER_ENABLED): `node app/tools/asc-gamecenter.mjs koppla 1.1`.
   - Skicka in med Mästarpaketet (`masterpack`, 6849877130, READY_TO_SUBMIT) som inAppPurchaseVersion i samma reviewSubmission:
     `node app/tools/asc-app.mjs skicka`.
3. **p1:** köp Startpaketet i TestFlight-sandlådan och kolla `kop_fel` i stats första dagen efter släppet.
   `framsteg.mjs --klar p1`.
4. **p6:** PPO-test med ULTRA-bilden först och undertiteln «9 hjältar · superslag · 16 rivaler». `--klar p6`.

## Klart
- Spelet: three.js low poly, 15 språk, guide i 6 steg, köp, notiser, liga och vänner via servern, stats8 och flerspel8.
- App Store Connect:
  - Texter och butiksbilder på 15 språk, 180 bilder, och granskningsfilm.
  - 4+, gratis, 174 länder (utan Kina), kategori Sport och Casual.
- App Privacy: 6 rader publicerade, statistik inräknad.
- Köpen: 6 köp med status READY_TO_SUBMIT, var och en med granskningsbild och anteckning, och alla skickade med 1.0.
  - allt $24.99
  - starter $1.99
  - coins_s $0.99
  - coins_m $4.99
  - coins_l $19.99
  - double $3.99
- Servern `aceatoll.8bitcat.io` (Cloudflare Worker) är deployad och svarar `{"tjanst":"Poly Racket"}`.
- Självuppdatering via version.json på GitHub Pages (`8bitcat.github.io/ace-atoll`).
- Namnbytet till «Poly Racket: Island Tennis» är gjort överallt. Bundle `io.eightbitcat.aceatoll` och servern har kvar sina gamla namn.
- `kontrolltorn/sessioner.json` har nycklar för de gamla och nya namnen.

## Väntar på
- **Apple (App Review)** för 1.0 och de 6 köpen. Tornet väcker sessionen när läget ändras. Se «När 1.0 är READY_FOR_SALE» ovan.

## Nästa steg när du väcks
- **Godkänd:** releasen sker automatiskt (AFTER_APPROVAL). Följ sedan stegen under «När 1.0 är READY_FOR_SALE».
  - Kontrollera att versionen står som READY_FOR_SALE och köpen som APPROVED.
  - Skicka `klart.mjs --typ slappt`.
- **Avvisad:** läs Apples meddelande i Resolution Center via ASC API.
  - Rätta felet och lägg en rad i `D:\GamesProjects\APPLE-FEL.md`.
  - Bygg nästa bygge: `bygg.sh ace 1.0`, eller `jobb.mjs` med `--utan-stoppvakt --bygge 4` (kör med `MSYS_NO_PATHCONV=1` från Git Bash, annars blir /mnt/d fel).
  - Skicka in igen med `node app/tools/asc-app.mjs skicka`.
  - Om Apple vill ha en film från en riktig iPhone (granskningsfilmen är inspelad i webbläsaren): be Carl spela in en kort film från TestFlight.
- **Efter 1.0 (versionsuppdatering eller självuppdatering):**
  - AI-ljud (musik och effekter) som ett jobb i grafikkortets kö, levererat via självuppdatering. Jobbskriptet är inte skrivet.
  - Bonuspunkterna: In-App Events och notisen «vi saknar dig». Game Center ligger i 1.1 (s9), och PPO är p6.

## Öppna frågor
- Inga till Carl. Alla val gjordes enligt rekommendationen, och de står i BESLUT.md.

## Bevis
- `BESLUT.md`: alla beslut, inklusive raden om inskicket.
- Granskningsfilm och granskningsbild: `app/store/granskningsfilm.mp4` och `app/store/iap/granskning.jpg`.
- Butikstexter: `app/store/sprak/`, `app/appstore-en.md` och `app/appstore.md`.
- Commits: `58c2817` (inskick) och `2c2aa68` (namnbyte). Allt är pushat till `github.com/8bitcat/ace-atoll`.
- Verktygen: `app/tools/asc-app.mjs`, `asc-iap.mjs`, `apple-privacy.rb` och `ios-linux/` (varianten `ace`).
