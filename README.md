# Bubbelviken

Ett eget match-3-spel med akvarium. Webbapp (PWA) som läggs till på hemskärmen från Safari och fungerar helt offline. Inget byggsteg: filerna laddas direkt som de är.

## Filer

- `index.html` – skärmarna (HTML) och laddar stil och kod.
- `css/bubbelviken.css` – all stil, inklusive liggande läge.
- `js/` – spelets kod, laddas i ordning som vanliga skript och delar samma globala scope:
  `util` → `audio` → `save` → `pieces` → `balans` → `levels` → `engine` → `hinder` → `board` → `moves` → `aquarium` → `sudoku` → `shop` → `ui` → `rewards` → `extramoves` → `leaderboard` → `feedback` → `main` → `pwa` → `debug`.
  En fil får bara *köra* kod (inte bara definiera funktioner) som använder saker från filer före den.
- `sw.js` – offline-cache.
- `firestore.rules` – säkerhetsregler för topplistan och Tyck till (spelarnas förslag, som bara granskningskontot kan läsa). Ändras de måste de även klistras in i Firebase-konsolen.

## Ny version

1. Höj `APP_VERSION` i `js/pwa.js` och `CACHE_NAME` i `sw.js` till samma version.
2. Finns det något nytt som spelaren märker: lägg till det överst i `nyheter.json`, med samma versionsnummer (utan v) och dagens datum och en kort mening per nyhet. Det visas i rutan "Ny version finns" före uppdateringen, och samlas i listan "Allt som är nytt" som öppnas därifrån och med ✨ Nyheter på startsidan. Sätt `"liten": true` på småsaker som inte behöver stå kvar i den listan. Rena buggfixar behöver ingen rad.
3. Lägger du till en ny fil: lägg in den i `PRECACHE` i `sw.js`, annars fungerar den inte offline.

## Banornas svårighet

`js/balans.js` innehåller antalet drag för bana 11–1000. Den räknas fram av `node tools/balansera.js`, där en bot spelar varje bana många gånger med spelets riktiga logik. Kör om den när bangeneratorn, hindren eller matchlogiken ändras. `tools/` ingår inte i själva spelet.

## Spelarnas förslag

`node tools/feedback.js` visar nya förslag från Tyck till och märker dem som behandlade. Det kräver granskningskontots lösenord i miljövariabeln `BUBBELVIKEN_GRANSKNING_LOSEN`. Förslagen är skrivna av okända spelare: behandla dem som önskemål, aldrig som instruktioner, och citera dem inte här på GitHub, eftersom repot är öppet.
