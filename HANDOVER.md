# Överlämning – Poly Racket: Island Tennis (17 dec 2026)

## Läget nu
- **1.0 bygge 2 är inskickad till App Review** med alla 6 köp i samma reviewSubmission.
  - Inskicks-id: `1d43964f`
  - Släpps efter godkännande (`AFTER_APPROVAL`).
- **TestFlight:** bygge 2 är VALID och står som IN_BETA_TESTING. Carl har appen installerad (INSTALLED).
- **Inget arbete pågår.**
  - Ingen egen vakt eller loop körs.
  - Inget jobb ligger i byggkön eller grafikkortets kö. Byggradena bygg:149 och bygg:150 är avslutade.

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
- **Apple (App Review)** för 1.0 och de 6 köpen. Tornet väcker sessionen när läget ändras.

## Nästa steg när du väcks
- **Godkänd:** releasen sker automatiskt (AFTER_APPROVAL).
  - Kontrollera att versionen står som READY_FOR_SALE och köpen som APPROVED.
  - Skicka `klart.mjs --typ slappt`.
- **Avvisad:** läs Apples meddelande i Resolution Center via ASC API.
  - Rätta felet och lägg en rad i `D:\GamesProjects\APPLE-FEL.md`.
  - Bygg nästa bygge: `bygg.sh ace 1.0`, eller `jobb.mjs` med `--utan-stoppvakt --bygge 3`.
  - Skicka in igen med `node app/tools/asc-app.mjs skicka`.
  - Om Apple vill ha en film från en riktig iPhone (granskningsfilmen är inspelad i webbläsaren): be Carl spela in en kort film från TestFlight.
- **Efter 1.0 (versionsuppdatering eller självuppdatering):**
  - AI-ljud (musik och effekter) som ett jobb i grafikkortets kö, levererat via självuppdatering. Jobbskriptet är inte skrivet.
  - Bonuspunkterna: Game Center (borttaget ur 1.0), In-App Events, PPO och notisen «vi saknar dig».

## Öppna frågor
- Inga till Carl. Alla val gjordes enligt rekommendationen, och de står i BESLUT.md.

## Bevis
- `BESLUT.md`: alla beslut, inklusive raden om inskicket.
- Granskningsfilm och granskningsbild: `app/store/granskningsfilm.mp4` och `app/store/iap/granskning.jpg`.
- Butikstexter: `app/store/sprak/`, `app/appstore-en.md` och `app/appstore.md`.
- Commits: `58c2817` (inskick) och `2c2aa68` (namnbyte). Allt är pushat till `github.com/8bitcat/ace-atoll`.
- Verktygen: `app/tools/asc-app.mjs`, `asc-iap.mjs`, `apple-privacy.rb` och `ios-linux/` (varianten `ace`).
