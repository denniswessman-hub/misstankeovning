# Misstankeövning

Svensk PWA för polisstudenter som övar på att underrätta om en konkret brottsmisstanke och lämna rättighetsinformation. Övningen använder fiktiva uppgifter. Formuläret finns i arbetsminnet. Knappen **Uppdatera** bevarar övningen tillfälligt i samma flik och återställer den efter omladdningen. Appen använder varken konto, analystjänst eller extern textgenerering.

## Starta

Kravet är Node.js 24 eller senare och pnpm 11.25.0. Om pnpm saknas kan du installera det med `npm install --global pnpm@11.25.0`.

```powershell
cd "$env:USERPROFILE\Documents\DELGIVNING"
pnpm install --frozen-lockfile
pnpm dev
```

Öppna adressen som terminalen visar. Kör `pnpm build` och `pnpm preview` för att prova produktionsversionen på `http://127.0.0.1:4173/`. Produktionsbygget har en service worker som förbereder appfilerna för offlinebruk. Enheten behöver öppna appen online första gången. På HTTPS kan webbläsare med appstöd lägga den på hemskärmen. Länkarna till externa källor behöver nätanslutning.

1. Välj brott eller sök på namn, lagrum eller Brå-kod. Fyll i tid, plats och uppgifterna om gärningen. Lägg till fler misstankar vid behov.
2. Välj **Skapa delgivning**. Varje misstanke får en egen text på högst två meningar. Kontrollera markerade utkast under **Rekvisit och kontroller**.
3. Öppna **Person och förhör för rättighetsmanus** om du också vill öva på rättighetsinformationen. Ange fiktivt namn, åldersgrupp, förhörsläge, språk, tolkbehov och försvararuppgifter. I resultatet finns **Rättighetsmanus** och **Lagrum och källor**.

## Innehåll och rättsläge

Version **0.1.0** har **tio avgränsade brottsmallar**. De täcker normalgraden av misshandel, olaga hot, stöld och skadegörelse, ringa stöld, ringa narkotikabrott genom innehav respektive bruk, olovlig körning med personbil utan B-behörighet och två former av rattfylleri. Rattfyllerimallarna gäller alkohol enligt koncentrationsgräns och narkotiskt ämne i blod.

| Författning | Övningsmallar | Sökbara kodposter | Poster med minst en kopplad mall | Poster utan kopplad mall |
| --- | ---: | ---: | ---: | ---: |
| Brottsbalken | 5 | 720 | 85 | 635 |
| Narkotikastrafflagen | 2 | 4 | 2 | 2 |
| Trafikbrottslagen | 3 | 9 | 3 | 6 |
| Totalt | 10 | 733 | 90 | 643 |

Appens **Täckning** listar varje importerad kod. Filtrera på **Mall återstår** för de 643 posterna. Poster med en koppling kan ha ytterligare juridiska varianter som behöver egna mallar. Brås kodutgåva **14.1** publicerades den 1 juli 2026. Vuxenrättigheterna och de straffrättsliga mallarna har källkontrollerats för rättsläget den **2 december 2026**. Brottsmallarnas kontrollerade gärningsintervall är **1 augusti till 2 december 2026**. Rättighetsmodulens förhörsdatum är **2 december 2026**. Dessa datum visas i appen och begränsar när ett talmanus kan genereras.

| Underlag | Innehåll |
| --- | --- |
| [Brottsmallar](docs/brottsmallar.md) | Rekvisit, kontrollerade lydelser, prejudikat, undantag och avgränsningar per mall |
| [Rättigheter](docs/rattigheter.md) | RB, FUK, tillämpliga lydelser, förhörslägen, villkor och ungdomsregler |
| [Brås brottskoder](docs/brottskoder.md) | Import, kontroller, blandade koder och kvarstående kodfrågor |
| [Återstående lagrum](docs/aterstaende-lagrum.md) | Paragrafvis arbetslista för återstående juridiska varianter |
| [Tekniska kontroller](docs/verifiering.md) | Testfall, resultat och vad som behöver verifieras vidare |

Källkontrollerna är AI-assisterade. Oberoende juridisk granskning återstår. Åldersgrupperna 15–17 år, under 15 år och ej angiven får inget vuxenmanus. Senare förhör med redan anhållen eller häktad person och historiska lydelser utanför intervallet behöver separata moduler.

## Källkod

- `src/model.ts` definierar övningsfall, separata misstankar och deras tidsuppgifter.
- `src/templates.ts` kopplar rubricering, grad, brottsform, medverkansform och gärningssätt till formulärfält, rekvisit, källkontroll och taltext.
- `src/codes.ts` och `src/data/` kopplar katalogposter till noll eller flera mallar. Kodfrågor lagras per misstanke.
- `src/rights.ts` har rättighetsmoduler och källunderlag för vuxenflödet, med skriftligt övningsstöd i läge C.
- `src/generate.ts` bygger manus deterministiskt och håller status för sakuppgifter, kodning och rättslig kontroll separat.
- `src/main.ts` och `src/style.css` hanterar formulär, resultatvyer, kopiering och ljus/mörk visning. `src/refresh.ts` och `scripts/build-sw.mjs` hanterar uppdatering och offlinecache.

Vid nästa innehållsuppdatering bör varje prioriterad paragraf och gärningsform få egen dokumenterad lagkontroll, sedan rekvisitkoppling, mall, kodregler och riktade tester. Utgå från [arbetslistan](docs/aterstaende-lagrum.md) och de filtrerbara kodposterna. Ett test som passerar visar att programlogiken ger förväntat resultat för testfallet.

## Publicera på GitHub Pages

GitHub Actions-flödet **Publicera på GitHub Pages** bygger och publicerar den statiska appen när du startar det manuellt. I det nya repot väljer du **Settings → Pages → Source → GitHub Actions**. Välj sedan **Actions → Publicera på GitHub Pages → Run workflow**. GitHub visar adressen efter publicering. Körningen kräver att repots synlighet och kontoplan stödjer Pages. Se [GitHubs instruktioner för Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages).
