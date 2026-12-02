"""Importera Brås v14.1 från den oförändrade källfilen.

Kör med Python och pypdf: python scripts/import-bra.py [lokal PDF]
Utan PDF-argument hämtas den låsta utgåvan från Brå vid import, inte när appen körs.
"""
import argparse
import hashlib
import io
import json
from pathlib import Path
import re
from urllib.request import urlopen

from pypdf import PdfReader

ROOT = Path(__file__).resolve().parents[1]
PDF_URL = "https://bra.se/download/18.3880af3519eb4b06fdc11aaf/1781597087959/2026_18_Klassificering%20av%20brott_v14_1.pdf"
PDF_SHA256 = "225978aa4dc9db47d29261684154b13a0a75c3c4e5c77eebdbc5bc6c3cace20e"

# Varje rad pekar ut sidans tabellceller, med lagrumsgruppen från Brås
# tematiska tabell. Rubriceringarna är juridiska sökingångar till gruppen.
# Registrets officiella lydelser läses separat från s. 103–128.
GROUPS = [
    (10, "0309", "3 kap. 3 §", "Barnadråp"),
    (10, "0310-0313", "3 kap. 1, 2, 5–7 §§", "Mord | Dråp | Misshandel med dödlig utgång"),
    (10, "0325-0330 0335-0337 9389-9399", "3 kap. 1, 2 och 11 §§; 23 kap. 1–2 §§", "Mord | Dråp"),
    (12, "0355 0357 0365 0367 9301-9324 9357 9361 9365 9369 9373-9374 9377-9378 9381-9382 9385-9386", "3 kap. 5 §", "Misshandel | Ringa misshandel"),
    (12, "0375 0377 0385 0387 9325-9348 9359 9363 9367 9371 9375-9376 9379-9380 9383-9384 9387-9388", "3 kap. 6 §", "Grov misshandel | Synnerligen grov misshandel"),
    (14, "0315 0392", "3 kap. 7 §", "Vållande till annans död"),
    (14, "0391", "3 kap. 7 och 10 §§", "Vållande till annans död | Arbetsmiljöbrott"),
    (14, "0394 0399", "3 kap. 8 §", "Vållande till kroppsskada eller sjukdom"),
    (14, "0393", "3 kap. 8 och 10 §§", "Vållande till kroppsskada eller sjukdom | Arbetsmiljöbrott"),
    (14, "0396", "3 kap. 9 §", "Framkallande av fara för annan"),
    (14, "0395", "3 kap. 9 och 10 §§", "Framkallande av fara för annan | Arbetsmiljöbrott"),
    (16, "9405", "4 kap. 1 §", "Människorov"),
    (16, "9512-9551", "4 kap. 1 a §", "Människohandel"),
    (16, "0493-0496", "4 kap. 1 b §", "Människoexploatering | Grov människoexploatering"),
    (17, "9406-9415", "4 kap. 2 §", "Olaga frihetsberövande"),
    (17, "9495-9496", "4 kap. 3 §", "Barnfridsbrott | Grovt barnfridsbrott"),
    (18, "0488-0489 9416-9423", "4 kap. 4 §", "Olaga tvång | Grovt olaga tvång"),
    (19, "0422-0423 9401-9404", "4 kap. 4 a § första stycket", "Grov fridskränkning"),
    (19, "0412", "4 kap. 4 a § andra stycket", "Grov kvinnofridskränkning"),
    (19, "0440-0441 9424-9431", "4 kap. 4 b §", "Olaga förföljelse"),
    (21, "9504-9505", "4 kap. 4 c § första och andra styckena", "Äktenskapstvång"),
    (21, "9506-9507", "4 kap. 4 c § tredje stycket", "Barnäktenskapsbrott"),
    (21, "9508-9511", "4 kap. 4 d §", "Äktenskapsresebrott | Äktenskapsresebrott mot barn"),
    (21, "0435-0438", "4 kap. 4 e §", "Hedersförtryck"),
    (21, "9500-9501", "4 kap. 4 f §", "Oskuldskontroll"),
    (21, "9502-9503", "4 kap. 4 g §", "Intygande av sexuell oskuld"),
    (21, "0450-0453 0458-0459 9432-9447", "4 kap. 5 §", "Olaga hot | Grovt olaga hot"),
    (23, "9471", "4 kap. 6 § första och tredje styckena", "Hemfridsbrott | Grovt hemfridsbrott"),
    (23, "9472", "4 kap. 6 § andra och tredje styckena", "Olaga intrång | Grovt olaga intrång"),
    (23, "0432", "4 kap. 6 a §", "Kränkande fotografering"),
    (23, "0480-0483", "4 kap. 6 b §", "Olovlig identitetsanvändning"),
    (23, "0484-0485 9448-9455", "4 kap. 6 c och 6 d §§", "Olaga integritetsintrång | Grovt olaga integritetsintrång"),
    (24, "0414 0428-0429 9456-9463", "4 kap. 7 §", "Ofredande"),
    (25, "9475-9484", "4 kap. 7 a § första stycket", "Uppmaning till självmord"),
    (25, "9485-9494", "4 kap. 7 a § andra stycket", "Oaktsam uppmaning till självmord"),
    (26, "9552-9561", "4 kap. 7 b §", "Psykiskt våld"),
    (27, "9473", "4 kap. 9 §", "Intrång i förvar"),
    (27, "9474", "4 kap. 8 och 9 a §§", "Brytande av post- eller telehemlighet | Olovlig avlyssning"),
    (27, "9464-9468", "4 kap. 9 c §", "Dataintrång | Grovt dataintrång"),
    (30, "0506-0513", "5 kap. 1–4 §§", "Förtal | Grovt förtal | Förolämpning | Förtal av avliden"),
    (32, "6101-6108 9627-9658", "6 kap. 1 §", "Våldtäkt | Grov våldtäkt"),
    (33, "6109-6112 9659-9674", "6 kap. 1 a §", "Oaktsam våldtäkt"),
    (34, "6113-6128", "6 kap. 4 §", "Våldtäkt mot barn | Grov våldtäkt mot barn"),
    (35, "6129-6132 9675-9682", "6 kap. 2 §", "Sexuellt övergrepp | Grovt sexuellt övergrepp"),
    (35, "6133-6136 9683-9690", "6 kap. 3 §", "Oaktsamt sexuellt övergrepp"),
    (37, "6137-6144", "6 kap. 5 §", "Sexuellt utnyttjande av barn"),
    (37, "6145-6152", "6 kap. 6 §", "Sexuellt övergrepp mot barn | Grovt sexuellt övergrepp mot barn"),
    (37, "9623-9626", "6 kap. 7 §", "Samlag med avkomling | Samlag med syskon"),
    (38, "6153-6154", "6 kap. 8 §", "Utnyttjande av barn för sexuell posering | Grovt utnyttjande av barn för sexuell posering"),
    (38, "0610", "6 kap. 9 §", "Utnyttjande av barn genom köp av sexuell handling"),
    (38, "4024", "6 kap. 11 §", "Köp av sexuell handling"),
    (38, "0609", "6 kap. 12 §", "Koppleri | Grovt koppleri"),
    (38, "6155-6158", "6 kap. 10 § första stycket", "Sexuellt ofredande mot barn"),
    (38, "6159-6162 9691-9698", "6 kap. 10 § andra stycket", "Sexuellt ofredande"),
    (39, "0681-0682", "6 kap. 10 a §", "Kontakt för att träffa ett barn i sexuellt syfte"),
    (41, "0712", "7 kap. 1 och 3 §§", "Tvegifte | Olovligt ingående av äktenskap | Förvanskande av familjeställning"),
    (41, "0713", "7 kap. 2 §", "Otillbörlig påverkan vid adoption av barn"),
    (41, "0711", "7 kap. 4 §", "Egenmäktighet med barn"),
    (44, "0801-0806 9803", "8 kap. 1, 2, 4 och 7 §§", "Stöld | Ringa stöld | Grov stöld | Tillgrepp av fortskaffningsmedel | Grovt tillgrepp av fortskaffningsmedel"),
    (44, "0808 9829-9830 9833-9834", "8 kap. 1, 2 och 4 §§", "Stöld | Ringa stöld | Grov stöld"),
    (45, "0831-0839", "8 kap. 1, 2 och 4 §§", "Stöld | Ringa stöld | Grov stöld"),
    (46, "0841 9804 9814-9816 9823-9828", "8 kap. 1, 2 och 4 §§", "Stöld | Ringa stöld | Grov stöld"),
    (48, "0811-0823 0825 0827 0829-0830 0846-0854 0858-0861 0880 0883-0884 0886-0888 9817-9820", "8 kap. 1, 2 och 4 §§", "Stöld | Ringa stöld | Grov stöld"),
    (50, "0826 0857 0874 9801-9802 9831-9832", "8 kap. 4 a §", "Inbrottsstöld"),
    (51, "0855-0856 0862 0864-0868 0870-0873 0892-0893 0896-0897 9806-9813", "8 kap. 5 och 6 §§", "Rån | Grovt rån"),
    (53, "0875", "8 kap. 8–10 §§", "Egenmäktigt förfarande | Självtäkt | Olovlig energiavledning"),
    (55, "0942-0988 0992-0995 0997-0998", "9 kap. 1–3 §§", "Bedrägeri | Ringa bedrägeri | Grovt bedrägeri"),
    (55, "0989", "9 kap. 2 § andra stycket", "Ringa bedrägeri"),
    (55, "0990-0991", "9 kap. 3 a §", "Grovt fordringsbedrägeri"),
    (59, "0996", "9 kap. 3 c §", "Olovlig befattning med betalningsverktyg"),
    (59, "0915", "9 kap. 3 d, 8, 9 och 10 §§", "Företagskapning | Oredligt förfarande | Svindleri | Ockerpantning | Övriga brott i kapitlet"),
    (59, "0940", "9 kap. 4 §", "Utpressning | Grov utpressning"),
    (59, "0941", "9 kap. 5 §", "Ocker | Grovt ocker"),
    (59, "0930", "9 kap. 6 och 7 §§", "Häleri | Häleriförseelse"),
    (59, "0931", "9 kap. 6 §", "Häleri | Grovt häleri"),
    (59, "0999", "9 kap. 6 a §", "Utförselhäleri | Grovt utförselhäleri"),
    (61, "1001", "10 kap. 1–3 §§", "Förskingring | Ringa förskingring | Grov förskingring"),
    (61, "1002-1003", "10 kap. 4 §", "Olovligt förfogande"),
    (61, "1004", "10 kap. 8 §", "Fyndförseelse"),
    (61, "1007", "10 kap. 5 §", "Trolöshet mot huvudman | Grov trolöshet mot huvudman"),
    (61, "1012-1013", "10 kap. 5 a och 5 c §§", "Tagande av muta | Grovt tagande av muta"),
    (61, "1014-1015", "10 kap. 5 b och 5 c §§", "Givande av muta | Grovt givande av muta"),
    (61, "1011", "10 kap. 5 d och 5 e §§", "Handel med inflytande | Vårdslös finansiering av mutbrott"),
    (61, "1009", "10 kap. 7 §", "Olovligt brukande | Grovt olovligt brukande"),
    (61, "1010", "10 kap. 6 §", "Behörighetsmissbruk"),
    (63, "1111", "11 kap. 1 §", "Oredlighet mot borgenärer | Grov oredlighet mot borgenärer"),
    (63, "1115", "11 kap. 2 §", "Försvårande av konkurs eller exekutiv förrättning"),
    (63, "1112", "11 kap. 3 §", "Vårdslöshet mot borgenärer"),
    (63, "1113", "11 kap. 4 §", "Otillbörligt gynnande av borgenär"),
    (63, "1122 1125", "11 kap. 5 § första stycket", "Ringa bokföringsbrott"),
    (63, "1126-1129", "11 kap. 5 § första stycket", "Bokföringsbrott"),
    (63, "1130-1133", "11 kap. 5 § andra stycket", "Grovt bokföringsbrott"),
    (65, "1201 1205 1208-1212", "12 kap. 1–3 §§", "Skadegörelse | Ringa skadegörelse | Åverkan | Grov skadegörelse"),
    (65, "1204", "12 kap. 4 §", "Tagande av olovlig väg"),
    (67, "1301", "13 kap. 1 och 2 §§", "Mordbrand | Grov mordbrand"),
    (67, "1309 1312-1313", "13 kap. 3 §", "Allmänfarlig ödeläggelse | Grov allmänfarlig ödeläggelse"),
    (67, "1311", "13 kap. 5 c §", "Sabotage mot blåljusverksamhet | Grovt sabotage mot blåljusverksamhet"),
    (67, "1302-1303", "13 kap. 6 §", "Allmänfarlig vårdslöshet"),
    (67, "1314", "13 kap. 7 §", "Spridande av gift eller smitta"),
    (67, "1315", "13 kap. 8 §", "Förgöring"),
    (67, "1316", "13 kap. 9 §", "Vårdslöshet med gift eller smittämne"),
    (67, "1310", "13 kap. 4, 5, 5 a, 5 b och 10 §§", "Sabotage | Grovt sabotage | Kapning | Sjö- eller luftfartssabotage | Flygplatssabotage | Underlåtenhet att avvärja allmän fara"),
    (69, "1401-1402 1404-1406 1410", "14 kap. 1–4 och 10 §§", "Urkundsförfalskning | Förvanskning av urkund | Grov urkundsförfalskning | Undertryckande av urkund | Brukande av det förfalskade"),
    (69, "1407", "14 kap. 5 och 10 §§", "Signaturförfalskning | Brukande av det förfalskade"),
    (69, "1408", "14 kap. 6, 7, 10 och 11 §§", "Penningförfalskning | Olovlig befattning med falska pengar | Brukande av det förfalskade | Olaga spridande av efterbildning"),
    (69, "1409", "14 kap. 8–11 §§", "Märkesförfalskning | Förfalskning av fast märke | Brukande av det förfalskade | Olaga spridande av efterbildning"),
    (71, "1501", "15 kap. 1–3 §§", "Mened | Osann partsutsaga | Ovarsam utsaga"),
    (71, "1504", "15 kap. 11 §", "Brukande av osann urkund"),
    (71, "1503", "15 kap. 12 §", "Missbruk av urkund"),
    (71, "1505", "15 kap. 7 §", "Falsk beskyllning | Vårdslös beskyllning"),
    (71, "1506", "15 kap. 4 a–6 och 8–13 §§", "Osann utsaga | Ovarsam utsaga | Falskt eller obefogat åtal | Falsk eller obefogad angivelse | Bevisförvanskning | Underlåtenhet att avvärja rättsfel | Osann eller vårdslös försäkran | Osant intygande | Brukande av osann urkund | Missbruk av urkund | Förnekande av underskrift"),
    (73, "1602", "16 kap. 15 § första och andra styckena", "Falskt larm"),
    (73, "1603", "16 kap. 15 § tredje stycket", "Missbruk av larmanordning"),
    (73, "1612", "16 kap. 5 §", "Uppvigling"),
    (73, "1617", "16 kap. 5 a §", "Involverande av en underårig i brottslighet"),
    (73, "1613", "16 kap. 6 §", "Myteri"),
    (73, "1604", "16 kap. 8 §", "Hets mot folkgrupp | Ringa hets mot folkgrupp | Grov hets mot folkgrupp"),
    (73, "1605", "16 kap. 9 §", "Olaga diskriminering"),
    (73, "1614", "16 kap. 10 §", "Gravfridsbrott | Grovt gravfridsbrott"),
    (73, "1616", "16 kap. 10 a §", "Barnpornografibrott | Grovt barnpornografibrott"),
    (73, "1609", "16 kap. 13 §", "Djurplågeri | Grovt djurplågeri"),
    (73, "1615", "16 kap. 1–4, 10 c, 10 d, 11 och 12 §§", "Upplopp | Våldsamt upplopp | Ohörsamhet mot ordningsmakten | Störande av förrättning eller av allmän sammankomst | Olaga våldsskildring | Otillåten utlämning av teknisk upptagning | Otillåtet förfarande med pornografisk bild | Förledande av ungdom"),
    (73, "9001", "16 kap. 16 §", "Förargelseväckande beteende"),
    (75, "1701-1704", "17 kap. 1 och 5 §§", "Våld mot tjänsteman | Grovt våld mot tjänsteman"),
    (75, "1705", "17 kap. 1, 2 och 5 §§", "Hot mot tjänsteman | Grovt hot mot tjänsteman | Angrepp mot tjänsteman | Grovt angrepp mot tjänsteman"),
    (75, "1714-1715", "17 kap. 3 §", "Förolämpning mot tjänsteman"),
    (75, "1706", "17 kap. 4 och 5 §§", "Våldsamt motstånd"),
    (75, "1711", "17 kap. 8 §", "Otillbörligt verkande vid röstning | Tagande av otillbörlig förmån vid röstning"),
    (75, "1709", "17 kap. 10 §", "Övergrepp i rättssak | Grovt övergrepp i rättssak"),
    (75, "1712", "17 kap. 9, 11, 12, 12 a, 13 och 15 §§", "Brott mot rösthemlighet | Skyddande av brottsling | Rymning | Främjande av rymning eller flykt | Överträdelse av myndighets bud | Hindrande av förrättning | Föregivande av allmän ställning"),
    (77, "1802", "18 kap. 1 §", "Uppror"),
    (77, "1803", "18 kap. 3 §", "Väpnat hot mot laglig ordning"),
    (77, "1804", "18 kap. 4 §", "Olovlig kårverksamhet"),
    (77, "1805", "18 kap. 5 §", "Brott mot medborgerlig frihet"),
    (77, "1806", "18 kap. 6 §", "Svikande av försvarsplikt"),
    (79, "1902", "19 kap. 5 och 6 §§", "Spioneri | Grovt spioneri"),
    (79, "1908", "19 kap. 6 a och 6 b §§", "Utlandsspioneri | Grovt utlandsspioneri"),
    (79, "1903", "19 kap. 9 §", "Vårdslöshet med hemlig uppgift"),
    (79, "1909", "19 kap. 9 a §", "Röjande av hemlig uppgift i internationellt samarbete"),
    (79, "1904", "19 kap. 10 §", "Olovlig underrättelseverksamhet mot Sverige"),
    (79, "1905", "19 kap. 10 a §", "Olovlig underrättelseverksamhet mot främmande makt"),
    (79, "1906", "19 kap. 10 b §", "Olovlig underrättelseverksamhet mot person"),
    (79, "1907", "19 kap. 1–4, 7–8 och 11–13 §§", "Övriga brott mot Sveriges säkerhet"),
    (81, "2002", "20 kap. 1 §", "Tjänstefel | Grovt tjänstefel"),
    (81, "2005", "20 kap. 2 §", "Missbruk av offentlig ställning | Grovt missbruk av offentlig ställning"),
    (81, "2004", "20 kap. 3 §", "Brott mot tystnadsplikt | Grovt brott mot tystnadsplikt"),
    (83, "2204", "22 kap.", "Brott i 22 kap. BrB"),
    (86, "3101", "1 § första stycket", "Vårdslöshet i trafik"),
    (86, "3001", "1 § andra stycket", "Grov vårdslöshet i trafik"),
    (86, "3002", "3 § första stycket", "Olovlig körning | Grov olovlig körning"),
    (86, "3003", "3 § andra stycket", "Åsidosättande av föreskrift vid förande"),
    (86, "3004", "3 § tredje stycket", "Tillåtande av olovlig körning"),
    (86, "3005 3070", "4 och 4 a §§", "Rattfylleri | Grovt rattfylleri"),
    (86, "3007-3008", "5 §", "Smitning från trafikolycksplats"),
    (90, "5004", "1 § första stycket 2; 2, 3 och 3 a §§", "Narkotikabrott genom framställning | Ringa narkotikabrott | Grovt narkotikabrott | Synnerligen grovt narkotikabrott | Vårdslöshet med narkotika"),
    (90, "5005", "1 § första stycket 1, 3 och 4 samt andra och tredje styckena; 2, 3 och 3 a §§", "Narkotikabrott genom överlåtelse eller annan angiven befattning | Ringa narkotikabrott | Grovt narkotikabrott | Synnerligen grovt narkotikabrott | Vårdslöshet med narkotika"),
    (90, "5010", "1 § första stycket 5; 2–3 §§", "Narkotikabrott genom innehav | Ringa narkotikabrott | Grovt narkotikabrott | Synnerligen grovt narkotikabrott"),
    (90, "5011", "1 § första stycket 5; 2 §", "Narkotikabrott genom bruk | Ringa narkotikabrott"),
]

# Bara de särskilda tillämpningar som är genomgångna i mallmodulen.
# De gemensamma tillgreppskoderna visas som sökträffar även när mallen har snävare omfattning.
TEMPLATE_LINKS = {
    "misshandel": "0355 0357 0365 0367 9301-9324 9357 9361 9365 9369 9373-9374 9377-9378 9381-9382 9385-9386",
    "olaga-hot": "0450-0453 9432-9447",
    "stold": "0846-0854 0858-0861 0880 0883-0884 0887-0888",
    "ringa-stold": "0846-0854 0858-0861 0880 0883-0884 0887-0888",
    "skadegorelse": "1201 1205 1208-1212",
    "narkotika-innehav": "5010",
    "narkotika-bruk": "5011",
    "olovlig-korning": "3002",
    "rattfylleri-alkohol": "3005",
    "rattfylleri-narkotika": "3005 3070",
}


def codes_from_spec(spec):
    for atom in spec.split():
        if "-" in atom:
            start, end = map(int, atom.split("-"))
            yield from (f"{value:04d}" for value in range(start, end + 1))
        else:
            assert re.fullmatch(r"\d{4}", atom), atom
            yield atom


def number_register(pdf):
    titles = {}
    row = re.compile(r"^\s+(\d{4})[ \t]{2,}(\S.*)$")
    continued = re.compile(r"^[ \t]{12,}(\S.*\D.*)$")
    for physical_page in range(104, 130):
        current = None
        for line in pdf.pages[physical_page].extract_text(extraction_mode="layout").splitlines():
            if match := row.match(line):
                current, title = match.groups()
                # Nummerregistret s. 104 trycker 0994 för denna rad.
                # Den tematiska tabellen s. 16 anger 0494 och 0994 hör till bedrägeri.
                if physical_page == 105 and current == "0994" and title.startswith("Människoexploatering"):
                    current = "0494"
                assert current not in titles, current
                titles[current] = title
            elif current and (match := continued.match(line)):
                titles[current] += " " + match[1]
    return titles


def catalog(pdf):
    register = number_register(pdf)
    table_pages = {
        page: pdf.pages[page + 1].extract_text(extraction_mode="layout")
        for page, *_ in GROUPS
    }
    template_codes = {variant: set(codes_from_spec(spec)) for variant, spec in TEMPLATE_LINKS.items()}
    result = {}
    for page, spec, refs, labels in GROUPS:
        law = {86: "TBL", 90: "NSL"}.get(page, "BrB")
        for code in codes_from_spec(spec):
            assert code in register and code not in result, code
            assert re.search(rf"\b{code}\b", table_pages[page]), (page, code)
            result[code] = {
                "code": code,
                "officialTitle": " ".join(register[code].replace("\u00ad", "").replace("¬", "").split()),
                "law": law,
                "references": [f"{ref} {law}" for ref in refs.split("; ")],
                "rubrications": labels.split(" | "),
                "page": page,
                "variants": [variant for variant, codes in template_codes.items() if code in codes],
                "mixedCode": code == "9001",
            }
    for page, page_text in table_pages.items():
        if page == 86:
            page_text = page_text.split("\n Trafikförordning (1998:1276)", 1)[0]
        if page == 90:
            page_text = page_text.split("\n Lag (1992:860) om kontroll av narkotika, 13 §", 1)[0]
        table_codes = set(re.findall(r"(?<= {3})\d{4}(?=\s|$)", page_text)) & register.keys()
        unmapped = table_codes - result.keys()
        assert not unmapped, (page, sorted(unmapped))
    return sorted(result.values(), key=lambda row: row["code"])


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("pdf", type=Path, nargs="?")
    args = parser.parse_args()
    if args.pdf:
        data = args.pdf.read_bytes()
    else:
        with urlopen(PDF_URL, timeout=30) as response:
            data = response.read()
    if hashlib.sha256(data).hexdigest() != PDF_SHA256:
        raise SystemExit("Fel PDF-utgåva. Kontrollera Brås källfil och uppdatera importreglerna uttryckligen.")
    pdf = PdfReader(io.BytesIO(data))
    result = catalog(pdf)
    target = ROOT / "src/data/bra-14.1.json"
    target.write_text(json.dumps(result, ensure_ascii=False, indent=2) + "\n", encoding="utf-8", newline="\n")
    print(f"Importerade {len(result)} koder till {target.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
