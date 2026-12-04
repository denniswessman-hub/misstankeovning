# Återstående lagrum och brottsvarianter

**Rättsläge och källkontroll 2026-12-02.** Listan inventerar lagrum som behöver mall eller en prövning av variant, grad, konkurrens och tillämplighet. Den bygger på konsoliderad officiell lagtext. Granskningen på paragrafnivå etablerar arbetsomfattningen. Fullständig rekvisit- och praxisgranskning för varje stycke, gärningsform och brottskod återstår. Källkontrollen är AI-assisterad och juristgranskning saknas.

En rad i Brås kodlista kan täcka flera lagrum eller grader. Brottskoderna i [den importerade katalogen](../src/data/bra-14.1.json) kan därför förekomma även när motsvarande manusstöd saknas. Varianter utan egen importerad kod kräver fortfarande en juridisk mall. För Brås kodningsanvisningar gäller utgåva 14.1. [Brå, Klassificering av brott][bra]

## Mallar som går att använda i denna version

Samtliga mallar gäller avgränsade fullbordade gärningar som gärningsperson. Appen kontrollerar uppgifter i övningsfallet med angivna begränsningar och använder en separat verifierad period för gärningsdagen. Mer detaljer och prejudikat finns i [mallregistret](../src/templates.ts).

| Mallens id | Lagrum och avgränsning |
| --- | --- |
| `misshandel` | 3 kap. 5 § BrB, normalgraden vid fysiskt våld med påstådd kroppsskada eller smärta. |
| `olaga-hot` | 4 kap. 5 § första stycket BrB, normalgraden vid hot kommunicerat direkt till den hotade. |
| `stold` | 8 kap. 1 § BrB, normalgraden vid tillgrepp av lös egendom med avsikt att själv tillägna sig den. |
| `ringa-stold` | 8 kap. 1–2 §§ BrB, ringa stöld med samma avgränsning av gärningssätt. |
| `skadegorelse` | 12 kap. 1 § BrB, skadegörelse av normalgraden. |
| `narkotika-innehav` | 1 § första stycket 5 och 2 § NSL, ringa narkotikabrott genom olovligt innehav av cannabis, amfetamin eller kokain för eget bruk. |
| `narkotika-bruk` | Samma lagrum, ringa narkotikabrott genom olovligt eget bruk av de tre preparaten. |
| `olovlig-korning` | 3 § första stycket första meningen TBL, uppsåtligt förande av personbil upp till 3,5 ton utan släp där giltig behörighet B saknas. |
| `rattfylleri-alkohol` | 4 § första stycket TBL, normalgraden av alkoholrattfylleri utifrån blod eller evidensprov i utandningsluft. |
| `rattfylleri-narkotika` | 4 § andra stycket TBL, normalgraden med kontrollpunkt för behörig ordination. Mallens kontrollerade ämnen vid blodanalys är amfetamin, kokain och delta-9-THC. |

## Brottsbalken (1962:700)

Tabellen delar upp de berörda paragraferna per kapitel. Hänvisningar i kolumnen för särskilda regler omfattar bland annat straffbeläggning via 23 kap., definitioner, åtalsvillkor, konkurrens och undantag. Där en paragraf delvis täcks finns det återstående arbetet uttryckligen angivet.

| Kapitel | Paragrafer för brottsmallar som återstår | Särskilda regler och avgränsningar att koppla |
| --- | --- | --- |
| [3. Liv och hälsa][brb3] | 1–3 §§, ringa grad och effekterna sjukdom, vanmakt eller annat sådant tillstånd i 5 § samt 6–10 §§. | 11 § om förstadier och underlåtenhet och 12 § om åtalsvillkor för vållande. Åtskilj vållandebrott, arbetsmiljöbrott och ansvarsfrihet. 4 § har upphört. |
| [4. Frihet och frid][brb4] | 1, 1 a, 1 b, 2, 3, 4, 4 a–g §§, grov grad och vidareförmedlade hot i 5 § samt 6, 6 a–d, 7, 7 a, 7 b, 8, 9, 9 a och 9 c §§. | 9 b § har egen straffbeläggning för viss förberedelse. Kontrollera 10 § om förstadier och underlåtenhet och 11 § om åtal. För sammansatta brott krävs prövning av ingående gärningar, grad och roll. 1 c § och ändrad 10 § enligt [SFS 2026:1976][brb1976] börjar gälla 2027-01-01. |
| [5. Ärekränkning][brb5] | 1–4 §§, inklusive försvarlighet i 1 § och förtal av avliden i 4 §. | Åtalsvillkoren i 5 § ska kontrolleras för den valda varianten. |
| [6. Sexualbrott][brb6] | 1, 1 a, 2–10, 10 a, 11 och 12 §§. | Kontrollera åldersrekvisiten och oaktsamhetsregeln i 13 §, ansvarsundantagen i 14 § samt de uttömmande hänvisningarna för förstadier i 15 §. |
| [7. Familj][brb7] | 1–4 §§, exklusive upphävda 1 a §. | Kontrollera förstadier i 5 § och åtalsvillkor i 6 §. Enligt [SFS 2026:1604][brb1604] hänvisar 4 § till lagen (2026:1600) från 2027-01-01. |
| [8. Tillgreppsbrott][brb8] | 4, 4 a och 5–10 §§. För 1–2 §§ återstår bland annat stöldfallen där någon annan avsiktligen tillägnas egendomen enligt 23 kap. 7 §. | 11 § knyter vissa tillgrepp i skog eller mark till kapitlets tillgreppsbestämmelser och måste bedömas ihop med 12 kap. 2 a §. 12–13 §§ om förstadier, underlåtenhet och åtalsvillkor. 3 och 10 a §§ har upphävts. |
| [9. Bedrägeri och annan oredlighet][brb9] | 1–3, 3 a, 3 c, 3 d, 4–6, 6 a och 7–10 §§. | 11–12 §§ om förstadier och åtalsvillkor. Kontrollera 11 § särskilt för frågor om frivilligt tillbakaträdande och gärningar som bedöms som förberedelse till bedrägeri. 3 b och 7 a §§ har upphävts. |
| [10. Förskingring, annan trolöshet och mutbrott][brb10] | 1–5, 5 a–e och 6–8 §§. | Kontrollera 9–10 §§ om straffbara förstadier och åtalsvillkor. Skilj på besittning och tillgrepp samt på de olika mutbrotten. |
| [11. Borgenärsbrott][brb11] | 1–5 §§, med separata sakförhållanden för till exempel konkurs och bokföring. | 6 § om försök, 7 § om särskilt ansvar för den som träder i gäldenärens ställe och om borgenärs medverkan samt 8 § om åtalsvillkor. |
| [12. Skadegörelsebrott][brb12] | 2, 2 a, 3 och 4 §§. För 1 § återstår bland annat gränsfall för graderna och rätt till egendomen. | 5–6 §§ om förstadier, underlåtenhet och åtalsvillkor. Kontrollera åverkan mot 8 kap. 11 § och konkurrens med andra rubriceringar. |
| [13. Allmänfarliga brott][brb13] | 1–5, 5 a–c, 6–8, 9 och 10 §§. | Kontrollera frivilligt avvärjande enligt 11 § och förstadier och underlåtenhet enligt 12 §. 8 a § har upphävts. |
| [14. Förfalskningsbrott][brb14] | 1–11 §§, inklusive missbruk av det förfalskade och de särskilda graderna. | Kontrollera frivilligt avvärjande enligt 12 § och straffbara förstadier enligt 13 §. |
| [15. Osanna utsagor och närliggande brott][brb15] | 1–3, 4 a, 4 b och 5–13 §§. | 4 § om ansvarsundantag, 14 § om frivillig rättelse eller avvärjande och 15 § om straffbara förstadier. |
| [16. Allmän ordning][brb16] | 1–6, 5 a, 8–10, 10 a, 10 c, 10 d, 11–13, 15 och 16 §§. | 10 b § om undantag, 17 § om förstadier och underlåtenhet. 7, 14, 14 a och 18–19 §§ har upphört att gälla. |
| [17. Allmän verksamhet m.m.][brb17] | 1–4, 8–12, 12 a, 13 och 15 §§. | 5–6 §§ utvidgar tillämpligheten för vissa personkategorier. 16 § om straffbara förstadier. Rymningsregleringen enligt [SFS 2026:924][brb924] trädde i kraft 2026-07-02. 7, 14 och 17 §§ har upphävts. |
| [18. Högmålsbrott][brb18] | 1 och 3–6 §§. | 2 § om särskild straffbestämning, 7 § om förstadier och underlåtenhet samt 8 § om åtalsvillkor. |
| [19. Sveriges säkerhet][brb19] | 1–10, 6 a, 6 b, 9 a, 10 a, 10 b, 12 och 13 §§. | 11 § om särskild straffbestämning. 14–16 §§ om förstadier, underlåtenhet, särskilt medverkansansvar och åtalsvillkor. Kontrollera också de särskilda tillämpningsreglerna i 22 kap. 10 §. |
| [20. Tjänstefel m.m.][brb20] | 1–3 §§, inklusive missbruk av offentlig ställning och grova varianter. | 4–5 §§ om särskild rättsverkan respektive åtalsregel. 6–15 §§ har upphävts. Lydelsen av 1–2 §§ enligt SFS 2026:1420 trädde i kraft 2026-08-01. [Riksdagens beslut][brb1420] |
| [21. Brott av krigsmän][brb21] | 5–14 §§. | Kapitlets tillämplighet och personkrets i 1–4 §§ måste kontrolleras för scenariot. Kontrollera 15–16 §§ om bland annat förstadier, underlåtenhet, särskild medverkan och fiendebegrepp. 17–22 §§ har upphört att gälla. |
| [22. Landsförräderi m.m.][brb22] | 1–3, 5, 6 a och 6 b §§. | 4 § om ansvarsbegränsning, 7 § om förstadier och underlåtenhet samt 9–11 §§ om tillämplighet. 2 a, 6, 8 och 12–19 §§ har upphävts. 6 c § och tillhörande framtida 7 § har ett ikraftträdande som regeringen ska bestämma enligt den officiella texten. |

För samtliga kapitel återstår en systematisk koppling av [1 kap. 2 och 6 §§][brb1] och [2 kap.][brb2] där subjektiv täckning, åldern vid gärningen eller svensk domsrätt påverkar övningsfallet. [23 kap. 1–7 §§][brb23] ska kopplas per uttryckligen straffbar brottsform och per medverkansform. Där behöver bland annat särskild straffbeläggning, frivilligt tillbakaträdande, villkor för underlåtenhetsansvar och begränsningar vid medverkan modelleras. [24 kap. 1–9 §§][brb24] behöver kontrolleras per scenario när ansvarsfrihet aktualiseras. BrB:s tredje avdelning innehåller regler om bland annat straff, påföljder och förverkande. Den används som följd- eller rättighetskälla när en mall kräver det.

Versionsgränser för fortsatt utbyggnad innefattar 23 kap. 2–5 och 7 §§ enligt [SFS 2026:94][brb94] från 2026-07-01, psykiskt våld och ändringar för vissa sammansatta brott enligt [SFS 2026:852][brb852] från samma dag samt straffskaleändringar i flera kapitel enligt [SFS 2026:1318][brb1318] från 2026-08-01.

## Narkotikastrafflagen (1968:64)

| Lagrum | Återstående arbete |
| --- | --- |
| 1 § första stycket 1–4 | Överlåtelse, framställning, förvärv i överlåtelsesyfte samt respektive särskild befattning med narkotika som inte är avsedd för eget bruk. |
| 1 § första stycket 5, 2 § | Annan befattning, normalgrad, andra preparat och beredningar samt avgränsningar vid ordination, blandade preparat och konkurrens mellan bruk och innehav. Grad kräver helhetsbedömning. |
| 1 § andra och tredje styckena | Försäljning och befattning i försäljningssyfte, respektive åtgärder ägnade att främja narkotikahandel. Behöver egna fält och en koppling till 12 c § FUK utifrån tillämplig straffskala. |
| 3 § | Grovt och synnerligen grovt narkotikabrott. Kombinera bara en grad och gärningsform om lag och praxis ger stöd. |
| 3 a § | Vårdslöshet med narkotika, med kontroll av vilka gärningssätt som omfattas och undantaget för ringa gärning. |
| 3 b § | Olovlig befattning med narkotikaprekursorer, båda grupperna av gärningssätt och graderna. Katalogen har ännu ingen post med explicit hänvisning till 3 b §. |
| 4–5 §§ | Straffbara förstadier per grad och gärningssätt, undantaget för bruk, särskild reglering av försöksansvar för prekursorer och medverkansundantagen. |
| 6–9 §§ | 6–7 §§ reglerar förverkande och beslag. För brottsmallar krävs kontroll av de tidsberoende definitionerna och förteckningarna enligt 8–9 §§. 5 a § har upphävts. Smuggling enligt annan författning ligger utanför denna lagförteckning. |

Konsoliderad lydelse ändrad till och med SFS 2024:797. Bland annat 1 och 3–5 §§ i lydelse enligt SFS 2023:258. [Narkotikastrafflagen hos Sveriges riksdag][nsl]

## Trafikbrottslagen (1951:649)

| Lagrum | Återstående arbete |
| --- | --- |
| 1 § första och andra styckena | Vårdslöshet i trafik och grov vårdslöshet i trafik. Modellera separat vägtrafikant, spårvagn och förande utanför väg i den utsträckning respektive stycke omfattar dem. |
| 2 § | Onödigt och väsentligt hindrande eller störande av trafiken på väg. Kontrollera subsidiariteten till 1 §. Katalogen har ännu ingen post med explicit hänvisning till 2 §. |
| 3 § första stycket | Grov olovlig körning och de fall som går utanför den avgränsade personbilsmallen, inklusive andra behörigheter, giltighet, övningskörning och utländska körkort. |
| 3 § andra–fjärde styckena | Uppsåtligt eller oaktsamt villkorsbrott, otillåtet anställande eller användande av förare och tillåtande av olovlig körning. Kontrollera vilka fordonskategorier som följer av fjärde stycket och hur reglerna blir tillämpliga. |
| 4 § första–femte styckena | De två befintliga analysbaserade mallarna har begränsningar. Kliniskt rattfylleri enligt tredje stycket kräver egen mall för alkohol respektive andra påverkansmedel. Fjärde och femte styckenas undantag och ordinationsundantaget i andra stycket måste hanteras när deras villkor är aktuella. |
| 4 a § | Grovt rattfylleri för de rättsligt tillämpliga varianterna av 4 § första–tredje styckena. Kontrollera alkoholkoncentration, påverkansgrad och trafiksäkerhetsfara var för sig och vid samlad bedömning. |
| 5 § | Smitning från trafikolycka, normal och grov grad, de alternativa undandragandena och tredje styckets utvidgade tillämplighet. |
| 6–9 §§ | 6 § har upphävts. 7–9 §§ gäller förverkande, hantering av fordon och ersättning. |

Konsoliderad lydelse ändrad till och med SFS 2024:715. Centrala lydelser för befintliga mallar är 3 § enligt SFS 2009:122, 4 § enligt SFS 2019:346 och 4 a § enligt SFS 1999:217. Utred rättslig grund för eventuell medverkan separat och skilj TBL:s 3 § tredje stycket från allmänt medverkansansvar. [Trafikbrottslagen hos Sveriges riksdag][tbl]

## Fortsättningspunkt

Börja med närliggande utbyggnad av 3 kap. 5–6 §§, 4 kap. 5 och 7 §§, 8 kap. 4 och 4 a §§ och 12 kap. 2–3 §§ BrB, försäljningsvarianterna i 1 § NSL samt 1 §, 4 § tredje stycket och 4 a och 5 §§ TBL. Lägg per variant till gärningsform, grad, subjektiv täckning, exakta lag- och praxisversioner, kontroll av konkurrens och undantag, fältkoppling, manus, kodningsvillkor och testfall. Kvarstående särskilda frågor i befintliga mallar omfattar bland annat nödvärn vid misshandel, olaga hot jämfört med olaga tvång eller ofredande, stöld jämfört med egenmäktigt förfarande och inbrottsstöld, grad och konkurrens vid skadegörelse, narkotikabrott med samma respektive olika preparat, formell körkortsbehörighet samt klinisk påverkan och tolkning av blodanalys.

[bra]: https://bra.se/rapporter/arkiv/2026-07-01-klassificering-av-brott
[brb1]: https://www.riksdagen.se/sv/dokument-och-lagar/dokument/svensk-forfattningssamling/brottsbalk-1962700_sfs-1962-700/#K1
[brb2]: https://www.riksdagen.se/sv/dokument-och-lagar/dokument/svensk-forfattningssamling/brottsbalk-1962700_sfs-1962-700/#K2
[brb3]: https://www.riksdagen.se/sv/dokument-och-lagar/dokument/svensk-forfattningssamling/brottsbalk-1962700_sfs-1962-700/#K3
[brb4]: https://www.riksdagen.se/sv/dokument-och-lagar/dokument/svensk-forfattningssamling/brottsbalk-1962700_sfs-1962-700/#K4
[brb5]: https://www.riksdagen.se/sv/dokument-och-lagar/dokument/svensk-forfattningssamling/brottsbalk-1962700_sfs-1962-700/#K5
[brb6]: https://www.riksdagen.se/sv/dokument-och-lagar/dokument/svensk-forfattningssamling/brottsbalk-1962700_sfs-1962-700/#K6
[brb7]: https://www.riksdagen.se/sv/dokument-och-lagar/dokument/svensk-forfattningssamling/brottsbalk-1962700_sfs-1962-700/#K7
[brb8]: https://www.riksdagen.se/sv/dokument-och-lagar/dokument/svensk-forfattningssamling/brottsbalk-1962700_sfs-1962-700/#K8
[brb9]: https://www.riksdagen.se/sv/dokument-och-lagar/dokument/svensk-forfattningssamling/brottsbalk-1962700_sfs-1962-700/#K9
[brb10]: https://www.riksdagen.se/sv/dokument-och-lagar/dokument/svensk-forfattningssamling/brottsbalk-1962700_sfs-1962-700/#K10
[brb11]: https://www.riksdagen.se/sv/dokument-och-lagar/dokument/svensk-forfattningssamling/brottsbalk-1962700_sfs-1962-700/#K11
[brb12]: https://www.riksdagen.se/sv/dokument-och-lagar/dokument/svensk-forfattningssamling/brottsbalk-1962700_sfs-1962-700/#K12
[brb13]: https://www.riksdagen.se/sv/dokument-och-lagar/dokument/svensk-forfattningssamling/brottsbalk-1962700_sfs-1962-700/#K13
[brb14]: https://www.riksdagen.se/sv/dokument-och-lagar/dokument/svensk-forfattningssamling/brottsbalk-1962700_sfs-1962-700/#K14
[brb15]: https://www.riksdagen.se/sv/dokument-och-lagar/dokument/svensk-forfattningssamling/brottsbalk-1962700_sfs-1962-700/#K15
[brb16]: https://www.riksdagen.se/sv/dokument-och-lagar/dokument/svensk-forfattningssamling/brottsbalk-1962700_sfs-1962-700/#K16
[brb17]: https://www.riksdagen.se/sv/dokument-och-lagar/dokument/svensk-forfattningssamling/brottsbalk-1962700_sfs-1962-700/#K17
[brb18]: https://www.riksdagen.se/sv/dokument-och-lagar/dokument/svensk-forfattningssamling/brottsbalk-1962700_sfs-1962-700/#K18
[brb19]: https://www.riksdagen.se/sv/dokument-och-lagar/dokument/svensk-forfattningssamling/brottsbalk-1962700_sfs-1962-700/#K19
[brb20]: https://www.riksdagen.se/sv/dokument-och-lagar/dokument/svensk-forfattningssamling/brottsbalk-1962700_sfs-1962-700/#K20
[brb21]: https://www.riksdagen.se/sv/dokument-och-lagar/dokument/svensk-forfattningssamling/brottsbalk-1962700_sfs-1962-700/#K21
[brb22]: https://www.riksdagen.se/sv/dokument-och-lagar/dokument/svensk-forfattningssamling/brottsbalk-1962700_sfs-1962-700/#K22
[brb23]: https://www.riksdagen.se/sv/dokument-och-lagar/dokument/svensk-forfattningssamling/brottsbalk-1962700_sfs-1962-700/#K23
[brb24]: https://www.riksdagen.se/sv/dokument-och-lagar/dokument/svensk-forfattningssamling/brottsbalk-1962700_sfs-1962-700/#K24
[brb94]: https://svenskforfattningssamling.se/doc/202694.html
[brb852]: https://svenskforfattningssamling.se/doc/2026852.html
[brb924]: https://svenskforfattningssamling.se/sites/default/files/sfs/2026-06/SFS2026-924.pdf
[brb1318]: https://svenskforfattningssamling.se/sites/default/files/sfs/2026-06/SFS2026-1318.pdf
[brb1420]: https://www.riksdagen.se/sv/dokument-och-lagar/dokument/betankande/ett-utokat-straffrattsligt-tjanstemannaansvar_hd01juu40/
[brb1604]: https://svenskforfattningssamling.se/sites/default/files/sfs/2026-08/SFS2026-1604.pdf
[brb1976]: https://www.svenskforfattningssamling.se/doc/20261976.html
[nsl]: https://www.riksdagen.se/sv/dokument-och-lagar/dokument/svensk-forfattningssamling/narkotikastrafflag-196864_sfs-1968-64/
[tbl]: https://www.riksdagen.se/sv/dokument-och-lagar/dokument/svensk-forfattningssamling/lag-1951649-om-straff-for-vissa-trafikbrott_sfs-1951-649/
