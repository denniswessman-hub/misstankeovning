# Brottskoder och faktisk täckning

Kontrollerat 2026-12-02. Brås ingång till den senaste utgåvan länkade vid kontrollen till *Klassificering av brott*, version **14.1**, rapport 2026:18, publicerad 2026-07-01, URN urn:nbn:se:bra-1345. Kodutgåvan beskriver statistisk klassificering. Gärningsdagens lagversion och mallens kontrollperiod hanteras separat. [Brås ingång till brottskoder](https://bra.se/statistik/om-brottsstatistiken/brottskoder) · [Publikationssida](https://bra.se/rapporter/arkiv/2026-07-01-klassificering-av-brott) · [Brås rapport 2026:18](https://bra.se/download/18.3880af3519eb4b06fdc11aaf/1781597087959/2026_18_Klassificering%20av%20brott_v14_1.pdf)

## Vad som har kontrollerats

- Kod och officiell lydelse hämtas ur nummerregistret på s. 103–128. Appen visar också den tematiska tabellens sida och separata sökingångar till lagrum och rubriceringar. När en tabellgrupp omfattar flera bestämmelser visar appen gruppens lagrum. Varje övningsmall måste därutöver ha en egen lagkontroll.
- Brottsbalken läses från tabellerna under 3–20 och 22 kap., s. 9–83. Kod 9001 är generell. Appen inkluderar endast den uttryckliga kopplingen till förargelseväckande beteende, 16 kap. 16 § BrB, enligt kommentaren på s. 73. Inga kopplingar till andra författningar på 9001 ingår.
- Trafikbrottslagen läses från det särskilda avsnittet på s. 86–87. Kod 3112 och de övriga författningarnas trafikposter är uteslutna. Hänvisningen till 4013 för vissa andra transportmedel skapar ingen koppling till trafikbrottslagen. Kod 3101 för vårdslöshet i trafik ingår trots att den gäller ett bötesbrott.
- Narkotikastrafflagen läses från första tabellavsnittet på s. 90–91, koderna 5004, 5005, 5010 och 5011. Koder för kontroll av narkotika, dopning och smuggling hör till andra författningar. Brås gemensamma tabellrubrik innehåller även 3 b § NSL. En entydig kodkoppling för varje variant enligt 3 b § återstår att kontrollera.
- På s. 104 trycker Brå kod 0994 vid en rad om människoexploatering. Appen följer motsvarande tematiska rad på s. 16 och använder 0494. Kod 0994 behålls för bedrägeri enligt tabellen på s. 55 och raden på s. 108.
- Appen visar de nya kodposterna för psykiskt våld, 9552–9561, och missbruk av offentlig ställning, 2005, som katalogposter. Straffbestämmelserna i 4 kap. 7 b § respektive 20 kap. 2 § BrB började gälla 2026-07-01 och 2026-08-01. [SFS 2026:852](https://www.svenskforfattningssamling.se/sites/default/files/sfs/2026-06/SFS2026-852.pdf) · [SFS 2026:1420](https://www.svenskforfattningssamling.se/sites/default/files/sfs/2026-06/SFS2026-1420.pdf)

Källa till kodtabellernas innehåll är Brottsförebyggande rådet. Rapporten anger på copyrightsidan att Brå ska anges vid användande av tabeller. Den lokala datamängden använder kod, officiell tabellbenämning och tabellhänvisning. Brås förklarande rapporttext och illustrationer distribueras inte med appen. [Brås rapport 2026:18](https://bra.se/download/18.3880af3519eb4b06fdc11aaf/1781597087959/2026_18_Klassificering%20av%20brott_v14_1.pdf)

## Täckning per författning

| Författning | Sökbara kodposter | Kopplade till minst en avgränsad övningsvariant | Katalogposter utan mallkoppling |
| --- | ---: | ---: | ---: |
| Brottsbalken | 720 | 85 | 635 |
| Narkotikastrafflagen | 4 | 2 | 2 |
| Trafikbrottslagen | 9 | 3 | 6 |
| Totalt | 733 | 90 | 643 |

[Den versionslåsta katalogen](../src/data/bra-14.1.json) anger på varje rad kod, officiell lydelse, källsida, författning, lagrum, juridiska sökingångar och eventuella mall-ID:n. Rader med tomt `variants` utgör den exakta kodrestlistan i denna utgåva. I appen går det att granska status per kod. En kopplad post kan också innehålla grader och former som återstår. Exempelvis omfattar 3002 såväl olovlig körning som grov olovlig körning. Den aktiva mallen avser ett avgränsat fall av olovlig körning.

För en maskinläsbar lista över återstående koder utan mallkoppling, kör från projektmappen.

```sh
node --input-type=module -e "import fs from 'node:fs'; const rows = JSON.parse(fs.readFileSync('src/data/bra-14.1.json','utf8')); console.table(rows.filter(row => row.variants.length === 0).map(({code, officialTitle, law, references}) => ({code, officialTitle, law, references: references.join(' / ')})))"
```

## Kodval i de färdiga mallarnas arbetsflöde

| Mall | Vad användaren behöver skilja på vid kodning |
| --- | --- |
| Misshandel, normalgraden | Den utsattas kodkategori, relation och Brås definition av inomhus eller utomhus. Valen läggs bara till i statistisk kodning. |
| Olaga hot, normalgraden | Den utsattas kodkategori och om hotet var internetrelaterat. För vuxna tillkommer typ av relation. Gruppkoderna 0458 och 0459 är sökbara och saknar mallkoppling i denna version. |
| Stöld och ringa stöld | Appen har stöd för 18 enkla kontexter utan inbrott efter användarens kontroll av företrädesregler. Bland dem finns 0853 för butik och 0880 för annan stöld utan inbrott. Övriga tillgreppskategorier kräver fortsatt kodkontroll även om en mall kan beskriva en del av gärningen. Se s. 42–50. |
| Skadegörelse, normalgraden | Egendom, brand eller klotter och samband med tillgrepp. Appen visar kodstöd för fristående fall och det avgränsade undantaget för skada på en annan fordonsdel vid stöld eller tillgreppsförsök. Vid brand behöver även annan rubricering kontrolleras. Se s. 43 och 65. |
| Ringa narkotikabrott genom innehav | Användaren kontrollerar företrädet vid överlåtelse, smuggling och framställning före val av 5010. Samtidigt bruk behöver egna uppgifter. Se s. 90–91. |
| Ringa narkotikabrott genom bruk | Vald gärningsform ger 5011. Innehav läggs till genom en separat misstanke om det finns sådana uppgifter i övningsfallet. Se s. 90–91. |
| Olovlig körning, avgränsat grundfall | Vald rättslig variant av 3 § första stycket TBL har kod 3002. |
| Rattfylleri, alkohol eller narkotika | 3005 avser alkohol ensam eller alkohol och narkotika. 3070 avser enbart narkotika. Brås anvisning tar även upp kodning av narkotikabruk. Bedöm den frågan utifrån de självständiga uppgifterna i övningsfallet. Se s. 86–87. |

Kodfrågorna följer Brås kodningsomständigheter. Val som behövs för kodningen hämtas från uttryckliga svar i övningsfallet. Kodstatus hålls åtskild från kontroll av formulärunderlaget och brottsbeskrivningen.

## Fortsättning

- Implementera formulär, rekvisit, källkontroll och manus för de 635 BrB-katalogposterna utan mallkoppling och återstående varianter under de 85 kopplade posterna. För varje lagrum behöver även straffbara former, grader och medverkanssituationer kontrolleras. BrB 21 kap. 5–14 §§ om brott av krigsmän ligger utanför de tematiska kodtabellerna. För 2204 behöver lagrum, förutsättningar i krig och varianter enligt 22 kap. inventeras separat. 22 kap. 6 c § har villkorat ikraftträdande och har ingen övningsmall. [Brottsbalken](https://www.riksdagen.se/sv/dokument-och-lagar/dokument/svensk-forfattningssamling/brottsbalk-1962700_sfs-1962-700/)
- Implementera NSL 1 § första stycket 1–4, annan befattning i 5, försäljningsfallet i andra stycket samt främjande i tredje stycket. Lägg till återstående grader, 3 a §, 3 b § och tillämpliga former enligt 4–5 §§. 5004 och 5005 saknar mallkoppling. [Narkotikastrafflagen](https://www.riksdagen.se/sv/dokument-och-lagar/dokument/svensk-forfattningssamling/narkotikastrafflag-196864_sfs-1968-64/)
- Implementera TBL 1 § båda graderna, 3 § resterande varianter inklusive grov olovlig körning, åsidosatt föreskrift och tillåtande, 4 § tredje stycket, 4 a § och 5 §. Koder utan mallkoppling är 3101, 3001, 3003, 3004, 3007 och 3008. För de tre kopplade koderna återstår de fall som ligger utanför de aktiva mallarnas avgränsningar. [Trafikbrottslagen](https://www.riksdagen.se/sv/dokument-och-lagar/dokument/svensk-forfattningssamling/lag-1951649-om-straff-for-vissa-trafikbrott_sfs-1951-649/)
- Arbeta igenom lagtexten fristående från kodregistret för att hitta varianter utan egen kodpost. Denna version stödjer dagens kodutgåva och innehåller ingen historisk kodtabell.

## Återskapa importen

Importen utvecklades med Python och `pypdf==6.21.4`. Installera pypdf i en projektmiljö vid behov och kör sedan följande.

```sh
python -m pip install pypdf==6.21.4
python scripts/import-bra.py
```

Skriptet hämtar den offentliga PDF-filen vid import eller läser en fil som anges som argument. SHA-256 för källfilen är `225978aa4dc9db47d29261684154b13a0a75c3c4e5c77eebdbc5bc6c3cace20e`. Varje kod måste finnas på den angivna sidan och matcha nummerregistret. Nya kodutgåvor förutsätter en jämförelse av tabeller och påverkade kodregler före uppdatering. Teknisk kontroll av import, sökning och kodfrågor utfördes 2026-12-02. En oberoende juridisk granskning av produktens innehåll återstår.
