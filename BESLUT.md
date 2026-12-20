# Beslut (Carl frågas inte – rekommenderat val, en rad per beslut)

## 17 dec
- 2026-12-17 Mappen ligger kvar på D: (hårddisken). Flytten till C:\GamesProjects med en junction gick inte, eftersom VS Code-fönstret håller mappen öppen. Kan göras senare när fönstret är stängt.
- 2026-12-17 Namnet: «Racket Rivals» är ledigt på App Store (US/SE/GB), men det är ett annat spels namn. Vi lånar inte andras varumärken, så spelet heter **Ace Atoll: Island Tennis** (ledigt i sökningen), bundle-id io.eightbitcat.aceatoll.
- 2026-12-17 Genren: arkadtennis en mot en mot rivaler med specialslag på racketen. Det är genren i idén, men figurer, öar, namn och grafik är egna.
- 2026-12-17 Stil: low poly (Carls ord), ritad i kod med three.js: platta ytor (flatShading), få hörn, färg per yta, mjuk dimma och varmt ö-ljus. Ingen pixelstil.
- 2026-12-17 Figurerna är djur från ön (utter, krabba, tukan, sköldpadda m.fl.) byggda av låga polygonformer, så att de syns tydligt på en liten skärm och inte liknar något annat spels figurer.
- 2026-12-17 Stående läge, kameran bakom spelaren. Figuren springer själv mot bollen (tumvänligt), spelaren sveper för att slå. Rekommenderat för ett ensamhandsspel på telefonen.
- 2026-12-17 Matcherna: först till 5 poäng (bossar 7), så att en match tar 2–3 minuter.
- 2026-12-17 Skalet (Capacitor, köp, notiser, push, vänner, statistik, betyg, självuppdatering, hemmabygge) kopieras från Santa Surfer, som också är three.js. Spelet, menyerna och grafiken skrivs nytt.
- 2026-12-17 Köpen: Startpaket $1.99, mynt $0.99/$4.99/$19.99, Dubbla mynt $3.99 och Allt $24.99 (G2, G3). Ingen reklam (G5). Ingen slumplåda som går att köpa (G7).

## 17 dec – inför bygge 1.0
- **Ljudet i 1.0 är spelets egna syntljud och steeldrum-slinga, gjorda i koden (js/audio.js).** GPU-kön har 18 pausade jobb, så AI-ljud (ACE-Step + Stable Audio) skulle hålla tillbaka hela släppet. Rekommenderat val, som Dino Zoo och Pebble Pond: AI-ljudet köas och kommer som självuppdatering (audio/ läses före syntljudet).
- **Guiden räknas som 6 steg** med räknare 1/6–6/6 (grundregel 1c: varje steg som pekar på en knapp går vidare först när knappen trycks).
- **Figurerna är 1,4× (bossar 1,55×) och bollen större i matchen**, så de syns på telefonen och i butiksbilderna. Specialslagen fick glöd, stora spår och gnistor.
- **Köpen:** Allt $24.99, Startpaketet $1.99, 1 200/7 500/40 000 mynt $0.99/$4.99/$19.99, Dubbla mynt $3.99 – priserna som spelets egen butik visar.
- **App Privacy:** vänkod (User ID), pushkod (Device ID), spelinnehåll och köphistorik för appens funktion + anonym statistik (Product Interaction, Device ID) – samma som Santa Surfer.
- **Kategori Games → Sports, Casual, 4+, gratis, alla länder utom Kina.**
- **Mappen ligger kvar på D:** (VS Code håller den, junction till C: gick inte). Bygget går via /mnt/d.
- **Nytt namn 17 dec: Poly Racket: Island Tennis** (Carl via sessionen «Flytt av iPhone-appar»: «racket» i namnet). Ledigt i App Store-sökningen (US, SE, GB). Bundle-id och server ligger kvar som io.eightbitcat.aceatoll / aceatoll.8bitcat.io, eftersom appen redan finns i ASC. «Racket Rivals» används ingenstans (annat spels namn, 4.1/5.2). Bygge 1 (Ace Atoll) gick till TestFlight, bygge 2 har det nya namnet.
- **Inskickad 17 dec:** 1.0 bygge 2 med alla 6 köp, inskick 1d43964f, släpps efter godkännande (AFTER_APPROVAL).

## 17 dec kväll – Turbo (Carl: «spelet för mesigt … fart och specialslag … coola karaktärer», «helt nya figurer i poly format och cool designs där man kan välja»)
- **Spelarens figurer blir nio människohjältar i low poly** (Kai, Lani, Yuki, Jet, Bolt-9, Mika, Ronin, Nyx, Rex) med egna namn och utseenden. Inget lånas från andra spel. Djuren ligger kvar som rivaler och får utrustning (pannband, solglasögon, mask, mantel, glödögon). Bossarna blir jättemonster med eget ULTRA och går att spela som när de är slagna.
- **Tre designer per hjälte.** Den första ingår, de andra kostar 600 och 1 500 mynt. Hjältarna kostar 0–18 000 mynt. Inga nya köp för riktiga pengar: «Allt» ($24.99) ger alla hjältar och designer, utan prisändring.
- **Kraftmätaren har tre laddningar.** Specialslag kostar 1 och ULTRA kostar 3. Ett PERFEKT slag tillbaka på ett specialslag är en gratis kontring. Tre nya specialslag (skalv, spöke, delning) och tre nya racketar, elva totalt.
- **Snabbare matcher:** snabbare slag, löpning och pauser. ULTRA har slowmotion, kameraåkning och banderoll.
- **Ny ikon:** Kai med eldboll i stället för uttern. Butiksbilderna visar hjältarna och ULTRA. Texterna beskriver 9 hjältar, 27 designer och ULTRA på alla 15 språk.
- **1.0 dras tillbaka och skickas in igen med bygge 3** (rekommenderat val): 1.0 hade inte börjat granskas (WAITING_FOR_REVIEW), så Turbo kan komma med från början i stället för som självuppdatering. Den nya ikonen kräver ändå ett nytt bygge.
- **Inskickad igen 18 dec:** 1.0 bygge 3 (Turbo) med alla 6 köp, inskick 62ef4b80, AFTER_APPROVAL. Nya butiksbilder (180), texter på 15 språk och granskningsfilm med ULTRA och hjältarna.

## 19 dec – apprapporten
- **Apprapport klar** (rules/rapport.md, fem flikar, 39 förslag): https://kingensdator.taildec823.ts.net/rapport/gor-ett-spel-likande-racket-rivals/. Största fynden: kameran följer bara 0,3 × figurens sidled så figuren går ur bild vid breda bollar; Special/ULTRA ligger över banans hörn; guidens sista ruta ligger över gåvans belöning; Skåpets flik klipps på 390; dagens utmanings räknare står still på 0 och 0/20 (chalhit uppdaterar inte HUD:en); provet gav 12 kop_fel på 12 köpförsök (köpen ej godkända än – kolla första dagen efter släppet). Förslagen byggs i nästa version (1.0 bygge 3 ligger hos Apple). Verktygen: kontrolltorn/app/rapporter/_verktyg/polyracket/.

## 20 dec – rapportvalen (s1–s3)
- **s1 Ö-cupen: förlust ger ett nytt försök från kvartsfinalen, två försök per vecka.** Rekommenderat val: en förlust direkt ut för hela veckan blir för hårt för nya spelare, men obegränsade försök gör pokalen värdelös. Att lämna matchen räknas som förlust.
- **s1 Cupens rivaler skalas ner till det spelaren klarar:** varje rivals värden (fart, kraft, träff, lobb, stopp, smarthet) blir högst den svåraste slagna rivalens, −0,05 i kvarten och +0,05 i finalen. Ingen boss-storlek, först till 5/5/7, ULTRA bara i finalen och först när en ö är klar. Ön och svårigheten låses när veckan börjar.
- **s1 En ny cup varje ISO-vecka (måndag):** öarna som är öppna turas om vecka för vecka, de sju rivalerna lottas från alla 16 med veckan som frö. Bara spelarens matcher spelas, de andra resultaten lottas (samma hela veckan).
- **s1 Priset är en pokal och en cupdesign i öns färger till alla nio hjältar** (fyra designer, en per ö, byggda av hjältens första design). Är öns design redan vunnen blir priset 1 000 mynt. Ingen slumplåda, inga riktiga pengar. «Allt» ger inte cupdesignerna, de vinns.
- **s1 Ingången är en tredje knapp «Ö-cupen» under SPELA** (ikonen över texten i alla tre), med prick tills veckans cup är klar. Syns efter första vinsten. Toppraden krympte 4 punkter så att kugghjulet inte längre hamnar utanför skärmen på 390.
- **s2 Mästarserien öppnas per ö när bossen är slagen**, med fliken «Karriär | Mästare» på ökartan. Rivalerna får +0,15 fart, +0,1 kraft, träff och smarthet (högst 0,97), först till 7, bossens mätartakt (0,32) och 1,5 × mynten första gången (0,4 × sedan).
- **s2 Rivalens ULTRA på Mästare:** bossarna behåller sitt eget, de andra får det som hör till deras specialslag (Eldslag → Infernoslag, Vågskruv → Tsunami, Vindlobb → Regnbågsraket, Frostglid → Glaciär, Skalv → Jordskred, Spöke → Skuggslag, Delning → Spökklingor, Åskslag → Överladdning). Matchmotorn använder redan ULTRA när rivalens mätare är full.
- **s2 Guldkanten gäller alla hjältar och kontot, inte en enskild hjälte**: guldstjärnorna hör till rivalerna, så kanten följer spelaren. Den syns som en guldring runt figurens fötter på startskärmen, på hjälteskärmen och i matchen (två ringar från två öar), och som märket «👑 Mästare ×N» och en guldkant på hjälteskärmen.
