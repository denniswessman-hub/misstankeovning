# Teknisk verifiering

Alla fyra kontroller i tabellen passerade den 2 december 2026.

| Kontroll | Omfattning |
| --- | --- |
| `pnpm check` | Strikt TypeScript för kod, innehållsmodell och tester |
| `pnpm test` | Åtta testfall för förhörslägen, separata tider, saknat uppsåt, kodstatus, flera misstankar, tidsintervall, rättslägesgränser, åldersspärrar, 12 c § FUK, narkotikavarianter, enheter och katalogrelationer |
| `pnpm build` | Produktionspaket med relativa sökvägar, webbmanifest, ikoner och versionsstyrd offlinecache |
| `pnpm test:browser` | Chromium på 375 CSS-pixlar. Testar kodsökning, formulär, åldersval, förhörslägen, explicit återbruk av tid och plats, kopiering, manusredigering, återgenerering, källvyn, tema, ny övning och offlineomladdning. |

Kör webbläsartestet efter ett produktionsbygge med `pnpm preview` i en separat terminal. På Windows använder testet installerade Microsoft Edge. På andra plattformar kan Chromium installeras med `pnpm exec playwright install chromium`. Använd miljövariabeln `TEST_APP_URL` för annan testadress.

Webbläsartestet kontrollerar att övningsflödet fungerar utan anrop till andra ursprung och att ett tidigare öppnat produktionsbygge kan laddas om utan nätanslutning. Fysisk iPhone, fysisk Android, installation på en hemskärm och en publicerad GitHub Pages-adress ingår inte i testet.

Juristgranskning och vidare källkontroll följs upp i [Brottsmallar](brottsmallar.md), [Rättigheter](rattigheter.md) och [Återstående lagrum](aterstaende-lagrum.md).
