export type LawId = 'BrB' | 'NSL' | 'TBL'

export interface TemplateField {
  id: string
  label: string
  help: string
  kind: 'text' | 'textarea' | 'select' | 'number'
  required: boolean
  options?: { value: string; label: string }[]
  unit?: string
}

export interface Element {
  id: string
  label: string
  fieldIds: string[]
  kind: 'objective' | 'subjective'
  help: string
  anyOf?: boolean
}

export interface SourceCheck {
  label: string
  url: string
  provision: string
  checkedOn: string
  effectiveFrom: string
  scope: string
}

export interface ReviewItem {
  message: string
  fieldIds?: string[]
  status?: 'missing' | 'contradiction' | 'legal-review'
}

export interface OffenceTemplate {
  id: string
  title: string
  law: LawId
  citation: string
  grade: string
  minimumImprisonmentAtLeastSixMonths: boolean
  stage: string
  participation: string
  actForm: string
  keywords: string[]
  fields: TemplateField[]
  elements: Element[]
  sources: SourceCheck[]
  version: string
  validFrom: string
  validThrough: string
  scope: string
  describe: (fields: Record<string, string>) => string
  review?: (fields: Record<string, string>) => ReviewItem[]
}

const checkedOn = '2026-12-02'
const brb = 'https://data.riksdagen.se/dokument/sfs-1962-700.html'
const nsl = 'https://www.riksdagen.se/sv/dokument-och-lagar/dokument/svensk-forfattningssamling/narkotikastrafflag-196864_sfs-1968-64/'
const tbl = 'https://data.riksdagen.se/dokument/sfs-1951-649.html'
const drivingLicence = 'https://www.riksdagen.se/sv/dokument-och-lagar/dokument/svensk-forfattningssamling/korkortslag-1998488_sfs-1998-488/'

function source(label: string, url: string, provision: string, effectiveFrom: string, scope: string): SourceCheck {
  return { label, url, provision, checkedOn, effectiveFrom, scope }
}

const intentSource = source(
  'Brottsbalken', brb, '1 kap. 2 § första stycket', 'SFS 1994:458',
  'Huvudregeln om uppsåt. Fälten frågar efter påstådda omständigheter i övningsfallet.',
)
const defenceSource = source(
  'Brottsbalken', brb, '24 kap. 1, 4, 6, 7 och 9 §§', '6 § SFS 2025:1063. Övriga angivna paragrafer SFS 1994:458.',
  'Nödvärn, nöd, excess, samtycke och uppenbart ursäktlig straffrättsvillfarelse. Bedömningen kräver omständigheterna i det enskilda fallet.',
)
const temporalSource = source(
  'Lag om införande av brottsbalken', 'https://data.riksdagen.se/dokument/sfs-1964-163.html', '5 § första och andra styckena', 'SFS 1964:163',
  'Gärningsdagens lag, förbud mot retroaktiv straffskärpning och regeln om senare mildare lag. Mallens datumintervall är en produktgräns.',
)
const minimumPenaltySource = source(
  'Brottsbalken', brb, '26 kap. 1 § första stycket', 'SFS 2026:1318 från 2026-08-01',
  'Fängelse på viss tid har ett allmänt minimum på en månad. Den valda brottsvariantens egen straffskala avgör om miniminivån för 12 c § förundersökningskungörelsen nås.',
)

function field(id: string, label: string, help: string, required = true, kind: TemplateField['kind'] = 'text'): TemplateField {
  return { id, label, help, required, kind }
}

function choice(id: string, label: string, help: string, options: TemplateField['options'], required = true): TemplateField {
  return { ...field(id, label, help, required, 'select'), options }
}

function element(id: string, label: string, fieldIds: string[], help: string, kind: Element['kind'] = 'objective'): Element {
  return { id, label, fieldIds, help, kind }
}

const scopeIssue = choice('scopeIssue', 'Finns en fråga som behöver rättslig kontroll?',
  'Markera exempelvis en uppgift om samtycke, nöd, nödvärn, flera deltagare, annan brottsgrad eller en möjlig konkurrerande rubricering.',
  [{ value: 'review', label: 'Ja, en rättslig fråga behöver kontrolleras' }, { value: 'none', label: 'Ingen sådan fråga anges i övningsfallet' }], false)

const grade = field('gradeFacts', 'Omständigheter som påverkar graden',
  'Beskriv vad i övningsfallet som är relevant för den valda graden. Appen klassificerar inte automatiskt.', true, 'textarea')

function intent(help: string): TemplateField {
  return field('intent', 'Påstått uppsåt', help + ' Skriv som en bisats efter ”att du”.', true, 'textarea')
}

const intentElement = element('intent', 'Uppsåt', ['intent'], 'Uppgiften ska konkretisera vad personen påstås ha förstått, avsett eller insett en risk för och varit likgiltig inför.', 'subjective')

function fragment(fields: Record<string, string>, id: string, placeholder: string): string {
  return fields[id]?.trim().replace(/[.?!]+$/, '') || '[uppgift saknas om ' + placeholder + ']'
}

function intentSentence(fields: Record<string, string>): string {
  if (!fields.intent?.trim()) return '[uppgift saknas om påstått uppsåt]'
  if (unknown(fields.intent)) return 'Uppgiften om uppsåt anges som ' + fields.intent.trim() + '.'
  return 'I den delen är misstanken att du ' + fragment(fields, 'intent', 'uppsåt') + '.'
}

function makeTemplate(template: Omit<OffenceTemplate, 'version' | 'validFrom' | 'validThrough' | 'stage' | 'participation'>): OffenceTemplate {
  return {
    ...template,
    stage: 'Fullbordat',
    participation: 'Gärningsperson',
    version: '2026.12.02-1',
    validFrom: '2026-08-01',
    validThrough: checkedOn,
    fields: [...template.fields, scopeIssue],
    sources: [...template.sources, intentSource, defenceSource, temporalSource, minimumPenaltySource],
    review: (fields) => {
      const items = [...(template.review?.(fields) ?? [])]
      for (const { id, kind, required, label } of template.fields) {
        if (required && kind !== 'select' && unknown(fields[id])) items.push({
          status: 'missing',
          fieldIds: [id],
          message: label + ' behöver kompletteras för den här mallen. Den angivna osäkerheten bevaras i utkastet.',
        })
      }
      if (fields.scopeIssue !== 'review') return items
      return [...items, {
        status: 'legal-review',
        fieldIds: ['scopeIssue'],
        message: 'En omständighet i övningsfallet kan påverka rubriceringen eller ansvaret. Kontrollera den separat.',
      }]
    },
  }
}

const misshandel = makeTemplate({
  id: 'misshandel',
  title: 'Misshandel',
  law: 'BrB',
  citation: '3 kap. 5 § brottsbalken',
  grade: 'Normalgraden',
  minimumImprisonmentAtLeastSixMonths: false,
  actForm: 'Våld med kroppsskada eller smärta',
  keywords: ['slag', 'spark', 'våld', 'kroppsskada', 'smärta', '3:5'],
  scope: 'Fullbordat fysiskt våld som påstås ha orsakat kroppsskada eller smärta. Övriga effektalternativ och grader har egna kommande mallar.',
  fields: [
    field('action', 'Våldshandling', 'Skriv efter ”du misstänks ha”. Exempelvis ”slagit Pat på överarmen med handen”.'),
    field('target', 'Person som handlingen riktades mot', 'Använd ett påhittat namn eller en beskrivning som skiljer personen från andra.'),
    field('effect', 'Påstådd följd av våldet', 'Ange konkret kroppsskada eller smärta och hur följden knyts till handlingen. Skriv exempelvis ”smärta i överarmen”.'),
    intent('Beskriv påståendet om uppsåt till handlingen och den påstådda effekten.'),
    grade,
  ],
  elements: [
    element('act', 'Handling riktad mot en annan person', ['action', 'target'], 'Avgränsar handlingen och vem den avser.'),
    element('effect', 'Kroppsskada eller smärta orsakad av handlingen', ['action', 'effect'], 'Konkretiserar den påstådda följden och orsakssambandet.'),
    intentElement,
  ],
  sources: [
    source('Brottsbalken', brb, '3 kap. 5–6 §§', '5 § SFS 1998:393. 6 § SFS 2026:1318 från 2026-08-01.', 'Kontrollerat våldets effektalternativ och angränsande grader.'),
    source('Högsta domstolen, B 1776-17', 'https://www.domstol.se/globalassets/filer/domstol/hogstadomstolen/avgoranden/2017/b-1776-17.pdf', 'Punkterna 4 och 6–10', 'Avgjort 2017', 'Gradbedömningen tar hänsyn till effekten och de närmare omständigheterna.'),
    source('Högsta domstolen, B 4888-17', 'https://www.domstol.se/globalassets/filer/domstol/hogstadomstolen/avgoranden/2018/b-4888-17.pdf', 'Punkterna 7–11', 'Avgjort 2018', 'Samtycke och social adekvans kan aktualiseras, exempelvis i idrott.'),
  ],
  describe: (fields) => [
    'Du misstänks ha ' + fragment(fields, 'action', 'våldshandlingen') + '.',
    'Handlingen ska ha riktats mot ' + fragment(fields, 'target', 'vem handlingen riktades mot') + ' och ska ha orsakat ' + fragment(fields, 'effect', 'kroppsskada eller smärta') + '.',
    intentSentence(fields),
  ].join(' '),
})

const olagaHot = makeTemplate({
  id: 'olaga-hot',
  title: 'Olaga hot',
  law: 'BrB',
  citation: '4 kap. 5 § första stycket brottsbalken',
  grade: 'Normalgraden',
  minimumImprisonmentAtLeastSixMonths: false,
  actForm: 'Hot som mottagaren fått direkt',
  keywords: ['hot', 'rädsla', 'meddelande', '4:5'],
  scope: 'Fullbordat hot kommunicerat direkt till den hotade. Vidareförmedlade hot och grovt olaga hot kräver egna bedömningar.',
  fields: [
    field('target', 'Vem tog emot hotet?', 'Ange ett påhittat namn eller en tydlig beskrivning.'),
    field('delivery', 'Hur fick personen del av hotet?', 'Skriv efter ”genom”. Exempelvis ”ett meddelande som Pat läste”.'),
    field('threat', 'Vad sades eller visades konkret?', 'Återge innebörden så exakt som underlaget medger.'),
    field('threatAct', 'Vilken brottslig gärning avsåg hotet?', 'Beskriv gärningen och vem eller vad den gällde. Skriv efter ”hotet gällde”.'),
    field('fearFacts', 'Omständigheter som gjorde hotet allvarligt', 'Skriv en hel mening om hur situationen framstod för mottagaren. Faktiskt upplevd rädsla behöver inte påstås.', true, 'textarea'),
    intent('Beskriv uppsåt till att mottagaren skulle få del av hotet, dess innebörd och de konkreta omständigheter som gjorde hotet allvarligt.'),
    grade,
  ],
  elements: [
    element('delivery', 'Hotet har kommit till den hotades kännedom', ['target', 'delivery'], 'Anger mottagaren och hur hotet nådde fram.'),
    element('threat', 'Hot om en brottslig gärning', ['threat', 'threatAct'], 'Anger både uttrycket och den påstådda brottsliga innebörden.'),
    element('fear', 'Ägnat att framkalla allvarlig rädsla', ['target', 'threatAct', 'fearFacts'], 'Bedöms i sitt faktiska sammanhang för mottagaren och den säkerhet som hotet gällde.'),
    intentElement,
  ],
  sources: [
    source('Brottsbalken', brb, '4 kap. 5 § första och andra styckena', 'SFS 2023:257 från 2023-07-01', 'Kontrollerat hot, skyddsintressen, ägnad att framkalla allvarlig rädsla och grovhetsgrunder.'),
    source('Högsta domstolen, Det filmade hotet', 'https://www.domstol.se/globalassets/filer/domstol/hogstadomstolen/avgoranden/2025/b-5190-24.pdf', 'B 5190-24, punkterna 6–10 och 13–19', '2025-05-22', 'Hotets innebörd och sammanhang, mottagarens kännedom och uppsåt. Fallet gällde ett vidareförmedlat hot och en tidigare straffskala.'),
  ],
  describe: (fields) => [
    'Du misstänks ha hotat ' + fragment(fields, 'target', 'mottagaren') + ' genom ' + fragment(fields, 'delivery', 'hur hotet kom fram') + '.',
    'Enligt misstanken framförde du följande: ' + fragment(fields, 'threat', 'hotets innehåll') + '.',
    'Hotet gällde enligt övningsuppgifterna ' + fragment(fields, 'threatAct', 'den brottsliga gärning som hotet gällde') + '.',
    'Omständigheten som enligt misstanken gjorde hotet allvarligt var följande: ' + fragment(fields, 'fearFacts', 'varför hotet kunde framkalla allvarlig rädsla') + '.',
    intentSentence(fields),
  ].join(' '),
})

function theft(ringa: boolean): OffenceTemplate {
  return makeTemplate({
    id: ringa ? 'ringa-stold' : 'stold',
    title: ringa ? 'Ringa stöld' : 'Stöld',
    law: 'BrB',
    citation: ringa ? '8 kap. 1 och 2 §§ brottsbalken' : '8 kap. 1 § brottsbalken',
    grade: ringa ? 'Ringa' : 'Normalgraden',
    minimumImprisonmentAtLeastSixMonths: false,
    actForm: 'Tillgrepp av lös egendom',
    keywords: ['tillgrepp', 'butik', 'butikstöld', 'snatteri', '8:1', '8:2'],
    scope: 'Fullbordat tillgrepp av lös egendom med avsikt att själv tillägna sig den. Grad väljs med hänsyn till värde och övriga omständigheter.',
    fields: [
      field('action', 'Hur fullbordades tillgreppet?', 'Skriv i en hel mening hur egendomen togs. I butik kan det exempelvis spela roll var betalning skulle ske.'),
      field('property', 'Tillgripen egendom', 'Beskriv vilken vara eller annan lös egendom som togs.'),
      field('owner', 'Vem tillhörde egendomen?', 'Ange påhittad ägare eller annan verksamhet som egendomen tillhörde.'),
      field('noPermission', 'Omständigheter som visar att tagandet var olovligt', 'Skriv en hel mening om den påstådda avsaknaden av lov eller annan rätt att ta egendomen.'),
      field('loss', 'Vilken skada innebar tillgreppet?', 'Ange konkret vad ägaren eller rättsinnehavaren gick miste om. Skriv efter ”tillgreppet innebar”.'),
      field('value', 'Egendomens värde, om känt', 'Skriv värdet med enhet och eventuell osäkerhet. Värdet avgör inte graden ensamt.', false),
      intent('Ange de påstådda omständigheterna för tagandet och avsikten att själv tillägna sig egendomen.'),
      grade,
    ],
    elements: [
      element('taking', 'Fullbordat olovligt tagande', ['action', 'noPermission'], 'Visar hur tagandet påstås ha genomförts och varför det var olovligt.'),
      element('property', 'Egendom som tillhör någon annan', ['property', 'owner'], 'Identifierar egendomen och vem den tillhörde.'),
      element('damage', 'Skada genom tillgreppet', ['loss'], 'Avgränsar vad rättsinnehavaren påstås ha gått miste om.'),
      element('intent', 'Uppsåt och tillägnelseuppsåt', ['intent'], 'Konkretiserar vad uppsåtet täckte och att avsikten enligt övningsfallet var att själv tillägna sig egendomen.', 'subjective'),
    ],
    sources: [
      source('Brottsbalken', brb, '8 kap. 1–2, 4, 4 a, 5 och 8 §§ samt 23 kap. 7 §', '8 kap. 2 § SFS 2017:442. 8 kap. 4 § SFS 2026:1318 från 2026-08-01. 23 kap. 7 § SFS 2026:94 från 2026-07-01.', 'Kontrollerat tillgrepp, skada, tillägnelseuppsåt och gränser mot övriga tillgreppsbrott. Tillägnande åt annan kräver egen mall.'),
      source('Högsta domstolen, Ringa stöld-gränsen II', 'https://rattspraxis.etjanst.domstol.se/sok/publicering/e1e20923-a835-4d4c-a15c-7d9042ee85c2?domstolskod=HDO', 'NJA 2025 s. 1024, mål B 712-25', '2025-10-30', 'Värdegränsen för ordinära butikstillgrepp sattes till 1 500 kronor. Övriga omständigheter ska också beaktas.'),
    ],
    describe: (fields) => [
      'Du misstänks ha tagit ' + fragment(fields, 'property', 'egendomen') + ', som tillhörde ' + fragment(fields, 'owner', 'vem egendomen tillhörde') + '.',
      'Så här ska tillgreppet ha gått till: ' + fragment(fields, 'action', 'hur tillgreppet gick till') + '.',
      'Om rätten att ta egendomen anges följande: ' + fragment(fields, 'noPermission', 'varför tagandet var olovligt') + '.',
      'Enligt misstanken innebar tillgreppet ' + fragment(fields, 'loss', 'påstådd skada') + '.',
      fields.value?.trim() ? 'Det angivna värdet är ' + fragment(fields, 'value', 'värdet') + '.' : '',
      intentSentence(fields),
    ].filter(Boolean).join(' '),
  })
}

const skadegorelse = makeTemplate({
  id: 'skadegorelse',
  title: 'Skadegörelse',
  law: 'BrB',
  citation: '12 kap. 1 § brottsbalken',
  grade: 'Normalgraden',
  minimumImprisonmentAtLeastSixMonths: false,
  actForm: 'Fysisk skada eller förstörelse',
  keywords: ['förstörelse', 'skada', 'klotter', '12:1'],
  scope: 'Fullbordad skada på eller förstörelse av konkret egendom till men för någon annans rätt. Andra grader och försöksfall har egna kommande mallar.',
  fields: [
    field('action', 'Vad personen misstänks ha gjort', 'Skriv efter ”du misstänks ha”. Både handlingen och den konkreta skadan behövs.'),
    field('property', 'Egendom som skadades', 'Ange vilken egendom handlingen gällde.'),
    field('damage', 'Påstådd fysisk följd', 'Ange vad som påstås ha gått sönder eller förändrats. Skriv efter ”det ska ha orsakat”.'),
    field('rightsHolder', 'Vem hade en rätt till egendomen?', 'Använd ett påhittat namn. Beskriv rättigheten separat i nästa fält.'),
    field('detriment', 'Hur påverkades den andras rätt?', 'Ange rätten och vad skadan konkret innebar för den. Skriv en hel mening.'),
    intent('Beskriv vad uppsåtet ska ha täckt om handlingen, skadan och den andras rätt till egendomen.'),
    grade,
  ],
  elements: [
    element('damage', 'Skada eller förstörelse av egendom', ['action', 'property', 'damage'], 'Anger vilken egendom som ska ha skadats och handlingens påstådda följd.'),
    element('detriment', 'Men för någon annans rätt', ['rightsHolder', 'detriment'], 'Konkretiserar vems rätt som påverkades och på vilket sätt.'),
    intentElement,
  ],
  sources: [
    source('Brottsbalken', brb, '12 kap. 1–3 och 5 §§', '1–2 §§ SFS 2017:442. 3 § SFS 2026:1318 från 2026-08-01.', 'Kontrollerat sakskada eller förstörelse, men för annans rätt, övriga grader och särskilt försöksansvar.'),
    source('Högsta domstolen, B 19-13', 'https://www.domstol.se/hogsta-domstolen/avgoranden2/2015/36406/', 'NJA 2015 s. 199', '2015-04-02', 'Olovlig avverkning på annans fastighet bedömdes som skadegörelse av normalgraden. Avgörandet behandlar även hur skadan värderades.'),
  ],
  describe: (fields) => [
    'Du misstänks ha ' + fragment(fields, 'action', 'handlingen') + '.',
    'Det gällde ' + fragment(fields, 'property', 'egendomen') + ' och ska ha orsakat ' + fragment(fields, 'damage', 'den fysiska följden') + '.',
    'Det ska ha påverkat en rätt som ' + fragment(fields, 'rightsHolder', 'rättsinnehavaren') + ' hade till egendomen. Omständigheten beskrivs så här: ' + fragment(fields, 'detriment', 'hur den andras rätt påverkades') + '.',
    intentSentence(fields),
  ].join(' '),
})

const classificationList = source(
  'Läkemedelsverkets narkotikaförteckningar',
  'https://www.lakemedelsverket.se/sv/lagar-och-regler/foreskrifter/2011-10-konsoliderad/',
  'LVFS 2011:10, förteckning I och II',
  'Konsoliderad t.o.m. HSLF-FS 2026:39 från 2026-11-25',
  'Kontrollerade poster för cannabis, amfetamin, kokain och delta-9-THC i föreskriften. Frågor om annat preparat eller beredning behöver egen kontroll.',
)
const substances = ['cannabis', 'amfetamin', 'kokain']
const activeBloodSubstances = ['amfetamin', 'kokain', 'delta-9-thc', 'delta-9-tetrahydrocannabinol', 'dronabinol']

function normalize(value?: string): string {
  return value?.trim().toLocaleLowerCase('sv-SE') ?? ''
}

function unknown(value?: string): boolean {
  return ['okänt', 'okänd', 'okänt/okänd', 'vet ej', 'uppgift saknas'].includes(normalize(value))
}

const permission = choice('permission', 'Vilken uppgift finns om tillåten hantering eller ordination?',
  'Olovligheten måste framgå av övningsfallet. Uppgifter om recept, rätt till innehav eller medicinskt bruk kräver kontroll.',
  [
    { value: 'without', label: 'Övningsfallet anger att hanteringen eller bruket var olovligt' },
    { value: 'permitted', label: 'Övningsfallet anger att hanteringen eller bruket var tillåtet' },
    { value: 'unknown', label: 'Okänt eller omtvistat' },
  ])
const permissionFacts = field('permissionFacts', 'Omständigheter om tillstånd eller ordination',
  'Ange vilka uppgifter som finns om tillstånd, recept eller annan grund. Skriv en hel mening.')

function reviewPermission(fields: Record<string, string>, permissibleMessage: string): ReviewItem[] {
  if (fields.permission === 'permitted') {
    return [{ status: 'contradiction', fieldIds: ['permission'], message: permissibleMessage }]
  }
  if (fields.permission === 'unknown') {
    return [{ status: 'legal-review', fieldIds: ['permission'], message: 'Den angivna uppgiften om tillåtlighet behöver kontrolleras för den här mallen.' }]
  }
  return []
}

function narkotikabrott(innehav: boolean): OffenceTemplate {
  return makeTemplate({
    id: innehav ? 'narkotika-innehav' : 'narkotika-bruk',
    title: 'Ringa narkotikabrott',
    law: 'NSL',
    citation: '1 § första stycket 5 och 2 § narkotikastrafflagen',
    grade: 'Ringa',
    minimumImprisonmentAtLeastSixMonths: false,
    actForm: innehav ? 'Innehav' : 'Eget bruk',
    keywords: innehav ? ['innehav', 'narkotika', 'preparat', 'cannabis', 'amfetamin', 'kokain'] : ['bruk', 'eget bruk', 'narkotika', 'preparat', 'cannabis', 'amfetamin', 'kokain'],
    scope: innehav
      ? 'Fullbordat innehav av cannabis, amfetamin eller kokain för eget bruk. Försäljningssyfte, särskilda beredningar och andra grader kräver egen kontroll.'
      : 'Fullbordat eget bruk av cannabis, amfetamin eller kokain. Intaget måste framgå av övningsfallet. Andra grader och särskilda beredningar kräver egen kontroll.',
    fields: [
      field('substance', 'Preparat', 'Skriv vilket preparat som påstås, exempelvis cannabis, amfetamin eller kokain. Andra preparat flaggas för kontroll.'),
      field('action', innehav ? 'Konkreta omständigheter kring innehavet' : 'Hur det egna bruket påstås ha gått till',
        innehav
          ? 'Skriv en hel mening om hur personen påstås ha disponerat preparatet och om det avsåg eget bruk.'
          : 'Skriv en hel mening om hur och när personen uppges ha intagit preparatet. Ett positivt prov anger inte i sig gärningstid eller gärningsplats.',
        true, 'textarea'),
      field('amount', 'Mängd, om känd', 'Ange mängd med enhet och eventuell osäkerhet. Du kan ange ”okänd”.', false),
      permission,
      permissionFacts,
      intent(innehav ? 'Ange uppgifterna om medvetet innehav och vad personen uppges ha känt till om preparatet.' : 'Ange uppgifterna om avsiktligt intag och vad personen uppges ha känt till om preparatet.'),
      grade,
    ],
    elements: [
      element(innehav ? 'possession' : 'use', innehav ? 'Faktiskt innehav' : 'Eget bruk', ['action'], innehav ? 'Beskriver den påstådda rådigheten över preparatet.' : 'Beskriver det påstådda intaget.'),
      element('substance', 'Preparat som är narkotika', ['substance'], 'Preparatet behöver kunna identifieras och klassificeringen kontrolleras.'),
      element('permission', 'Olovligt innehav eller bruk', ['permission', 'permissionFacts'], 'Kontrollerar att övningsfallet innehåller en uppgift om olovlighet och om tillstånd eller ordination.'),
      intentElement,
    ],
    sources: [
      source('Narkotikastrafflagen', nsl, '1 § första stycket 5 och andra stycket samt 2, 4, 5 och 8 §§', '1, 4–5 §§ SFS 2023:258 från 2023-07-01. 2 § SFS 2016:488. 8 § SFS 1999:43.', 'Kontrollerat olovligt innehav och bruk, ringa grad, försäljning, straffbara förstadier, medverkansbegränsning och narkotikadefinition.'),
      source('Lag om kontroll av narkotika', 'https://www.riksdagen.se/sv/dokument-och-lagar/dokument/svensk-forfattningssamling/lag-1992860-om-kontroll-av-narkotika_sfs-1992-860/', '2 och 6–7 §§', 'Kontrollerad lydelse den 2 december 2026', 'Tillåtna ändamål och rätt till bland annat innehav av lagligen förordnat narkotiskt läkemedel.'),
      source('Förordning om kontroll av narkotika', 'https://www.riksdagen.se/sv/dokument-och-lagar/dokument/svensk-forfattningssamling/forordning-19921554-om-kontroll-av-narkotika_sfs-1992-1554/', '2–3 §§ och bilaga 1', 'Kontrollerad lydelse den 2 december 2026', 'Kontrollerat cannabisdefinitionen och industrihampaundantaget samt Läkemedelsverkets förteckningsuppdrag.'),
      classificationList,
      source('Högsta domstolen, Det delvis förbrukade narkotikainnehavet', 'https://www.domstol.se/hogsta-domstolen/avgoranden2/2017/35512/', 'NJA 2017 s. 415', '2017-05-19', 'Bruk av narkotika ur ett straffbart eget innehav kan omfattas av innehavsbrottet.'),
      source('Högsta domstolen, Den andra sortens narkotika', 'https://www.domstol.se/globalassets/filer/domstol/hogstadomstolen/avgoranden/2021/b-978-20.pdf', 'NJA 2021 s. 3, punkterna 8–15', '2021-02-22', 'Bruk av ett preparat konsumeras inte av straffbart innehav av ett annat preparat enligt det kontrollerade avgörandet.'),
    ],
    describe: (fields) => [
      'Du misstänks ha ' + (innehav ? 'innehaft ' : 'brukat ') + fragment(fields, 'substance', 'preparatet') + '.',
      'Enligt misstanken gick det till så här: ' + fragment(fields, 'action', innehav ? 'vad innehavet bestod i' : 'vad det egna bruket bestod i') + '.',
      fields.amount?.trim() ? 'Den uppgivna mängden är ' + fragment(fields, 'amount', 'mängden') + '.' : '',
      fields.permission === 'without' ? 'Enligt misstanken skedde det olovligen.' : '',
      'Om tillstånd eller ordination anges följande: ' + fragment(fields, 'permissionFacts', 'tillstånd eller ordination') + '.',
      intentSentence(fields),
    ].filter(Boolean).join(' '),
    review: (fields) => {
      const items = reviewPermission(fields, 'Tillåten hantering eller ordinerat bruk har angetts. Det behöver stämmas av mot påståendet om olovlighet.')
      if (normalize(fields.substance) && !unknown(fields.substance) && !substances.includes(normalize(fields.substance))) {
        items.push({
          status: 'legal-review',
          fieldIds: ['substance'],
          message: 'Preparatet behöver identifieras och narkotikaklassificeringen kontrolleras. Den här mallen omfattar cannabis, amfetamin och kokain.',
        })
      }
      return items
    },
  })
}

const drivingField = field('driving', 'Hur personen uppges ha fört fordonet', 'Skriv en hel mening om vad personen uppges ha gjort som förare. Ange det som skiljer färden från andra färder.')

const olovligKorning = makeTemplate({
  id: 'olovlig-korning',
  title: 'Olovlig körning',
  law: 'TBL',
  citation: '3 § första stycket första meningen trafikbrottslagen',
  grade: 'Normalgraden',
  minimumImprisonmentAtLeastSixMonths: false,
  actForm: 'Personbil utan giltig behörighet B',
  keywords: ['körkort', 'körde', 'behörighet', 'personbil', '3 §'],
  scope: 'Personbil om högst 3,5 ton utan släp, där giltig behörighet B påstås saknas. Övningskörning, villkorsbrott, andra fordonsklasser och grov grad hanteras särskilt.',
  fields: [
    field('vehicle', 'Personbil att identifiera', 'Ange en påhittad beskrivning av personbilen. Mallen gäller högst 3,5 ton och körning utan släp.'),
    drivingField,
    choice('licence', 'Vilken behörighet påstås föraren ha haft vid körningen?',
      'Välj uppgiften i övningsfallet. Giltigt utländskt körkort, övningskörning eller återkallat körkort kan behöva bedömas separat.',
      [
        { value: 'missing', label: 'Giltig behörighet B saknades' },
        { value: 'valid', label: 'Giltig behörighet B fanns' },
        { value: 'revoked', label: 'Tidigare körkort var återkallat' },
        { value: 'special', label: 'Övningskörning, utländskt körkort eller annan särskild omständighet' },
        { value: 'unknown', label: 'Okänt eller omtvistat' },
      ]),
    field('licenceFacts', 'Konkreta uppgifter om behörighet', 'Skriv en hel mening om grunden för påståendet om aktuell körkortsbehörighet.'),
    intent('Beskriv de påstådda omständigheterna om uppsåt till körningen, fordonets egenskaper och den bristande behörigheten.'),
  ],
  elements: [
    element('driving', 'Förande av körkortspliktigt fordon', ['vehicle', 'driving'], 'Beskriver fordonet och förandet. Mallens fordonsklass är personbil upp till 3,5 ton utan släp.'),
    element('licence', 'Saknad rätt att föra fordonet vid färden', ['licence', 'licenceFacts'], 'Förarbehörigheten gäller det konkreta fordonet och tillfället.'),
    intentElement,
  ],
  sources: [
    source('Trafikbrottslagen', tbl, '3 § första och andra styckena', 'SFS 2009:122 från 2009-10-01', 'Kontrollerat uppsåtligt förande utan behörighet, grovhetsomständigheter och avgränsning mot villkorsbrott.'),
    source('Körkortslagen', drivingLicence, '2 kap. 1, 4 och 5 §§, 4 kap. och 6 kap. 1–3 §§', 'Kontrollerad lydelse den 2 december 2026', 'Kontrollerat körkortsplikt för personbil och B-behörighet samt att övningskörning och utländska körkort kan påverka rätten.'),
    source('Högsta domstolen, Olovlig körning och uppsåt', 'https://rattspraxis.etjanst.domstol.se/sok/publicering/4955e527-1c4f-466c-97f7-65fa4f2f4a15', 'NJA 2019 s. 721', 'Avgjort 2019', 'Uppsåt ska täcka förandet, fordonets körkortsplikt och att föraren saknade rätt att föra det.'),
    source('Högsta domstolen, Giltigt körkort', 'https://www.domstol.se/globalassets/filer/domstol/hogstadomstolen/avgoranden/2024/b-1103-23.pdf', 'Mål B 1103-23', '2024-04-03', 'Ett formellt gällande körkort vid körningen kunde inte bortses från, även om det förvärvats under felaktiga förutsättningar i det prövade fallet.'),
  ],
  describe: (fields) => [
    'Du misstänks ha fört en personbil, närmare beskriven så här: ' + fragment(fields, 'vehicle', 'personbilen') + '.',
    'Körningen ska ha gått till så här: ' + fragment(fields, 'driving', 'förandet') + '.',
    fields.licence === 'missing' ? 'Enligt misstanken saknade du giltig behörighet B vid färden.' : '',
    'Om din behörighet anges följande: ' + fragment(fields, 'licenceFacts', 'uppgifter om behörighet vid körningen') + '.',
    intentSentence(fields),
  ].filter(Boolean).join(' '),
  review: (fields) => {
    if (fields.licence === 'valid') {
      return [{ status: 'contradiction', fieldIds: ['licence'], message: 'Giltig behörighet B har angetts. Det går emot mallens påstående om bristande behörighet.' }]
    }
    if (fields.licence === 'revoked') {
      return [{ status: 'legal-review', fieldIds: ['licence'], message: 'Ett återkallat körkort kan påverka behörighet och brottsgrad. Bedöm omständigheterna innan mallen för normalgraden används.' }]
    }
    if (fields.licence === 'special' || fields.licence === 'unknown') {
      return [{ status: 'legal-review', fieldIds: ['licence'], message: 'Rätten att föra fordonet vid den aktuella körningen behöver kontrolleras.' }]
    }
    return []
  },
})

const drivingVehicle = field('vehicle', 'Fordonstyp och fordon', 'Skriv typen och en påhittad beskrivning. Mallen gäller vanliga motordrivna fordon eller spårvagn, exempelvis ”en grå personbil”.')
const trafficSources = [
  source('Trafikbrottslagen', tbl, '4 § och 4 a §', '4 § SFS 2019:346 från 2019-07-01. 4 a § SFS 1999:217.', 'Kontrollerat förande, alkoholkoncentration, narkotiskt ämne i blod, ordinationsundantaget, klinisk påverkan och särskilda undantag samt grovhetsgrunderna.'),
  source('Högsta domstolen, B 1504-22', 'https://rattspraxis.etjanst.domstol.se/sok/publicering/337a36c7-7f2c-4389-9853-229789a3fafc', 'NJA 2024 s. 174, punkterna 11–14', '2024-03-22', 'Kontrollerat medvetenhet om förandet vid uppsåtsprövningen.'),
]

const screening = field('screening', 'Screening eller sållningsprov, om känt',
  'Skriv provtyp, tid och resultat. Uppgiften förs inte över till analysfälten och används inte som en alkoholmätning eller blodanalys.', false)
const bloodSampleTime = field('bloodSampleTime', 'Tid för blodprov, om känd', 'Ange provtiden separat från gärningstiden.', false)

const alcoholMeasurements = [
  {
    fieldId: 'bloodAlcohol',
    timeId: 'bloodSampleTime',
    label: 'Blodprov',
    sample: 'blodprovet',
    unit: 'promille',
    lowerLimit: 0.2,
    grossIndicator: 1.0,
  },
  {
    fieldId: 'breathAlcohol',
    timeId: 'breathSampleTime',
    label: 'Evidensprov i utandningsluft',
    sample: 'evidensprovet i utandningsluften',
    unit: 'mg/l',
    lowerLimit: 0.1,
    grossIndicator: 0.5,
  },
] as const

function decimal(value: string): number | undefined {
  const cleaned = value.trim().replace(',', '.')
  if (!/^\d+(?:\.\d+)?$/.test(cleaned)) return undefined
  const result = Number(cleaned)
  return Number.isFinite(result) ? result : undefined
}

function reviewAlcohol(fields: Record<string, string>): ReviewItem[] {
  const items: ReviewItem[] = []
  const results: { value: number; lowerLimit: number }[] = []
  const fieldIds = alcoholMeasurements.map(({ fieldId }) => fieldId)
  for (const { fieldId, timeId, label, unit, lowerLimit, grossIndicator } of alcoholMeasurements) {
    const raw = fields[fieldId]?.trim()
    if (!raw || unknown(raw)) {
      if (fields[timeId]?.trim()) items.push({
        status: 'missing',
        fieldIds: [fieldId, timeId],
        message: 'Det finns en provtid men resultatet från provet är okänt eller saknas.',
      })
      continue
    }
    const value = decimal(raw)
    if (value === undefined) {
      items.push({
        status: 'legal-review',
        fieldIds: [fieldId],
        message: label + ' behöver ett tydligt numeriskt värde i ' + unit + '. En osäker formulering bevaras i utkastet för kontroll.',
      })
      continue
    }
    results.push({ value, lowerLimit })
    if (value >= grossIndicator) items.push({
      status: 'legal-review',
      fieldIds: [fieldId],
      message: label + ' når en av omständigheterna i 4 a §. Brottsgraden kräver en helhetsbedömning.',
    })
  }
  if (results.length === 0 && !items.some((item) => item.status === 'legal-review')) items.push({
    status: 'missing',
    fieldIds,
    message: 'Ange ett blodprov i promille eller ett evidensprov i mg/l. Ett sållningsprov ersätter inget av dem.',
  })
  if (results.length > 0 && results.every(({ value, lowerLimit }) => value < lowerLimit)) items.push({
    status: 'contradiction',
    fieldIds,
    message: 'De angivna mätvärdena når inget av gränsvärdena i 4 § första stycket. Kontrollera vald gärningsform och underlaget.',
  })
  return items
}

const rattfylleriAlkohol = makeTemplate({
  id: 'rattfylleri-alkohol',
  title: 'Rattfylleri',
  law: 'TBL',
  citation: '4 § första stycket trafikbrottslagen',
  grade: 'Normalgraden',
  minimumImprisonmentAtLeastSixMonths: false,
  actForm: 'Alkohol, gränsvärde',
  keywords: ['alkohol', 'promille', 'blodprov', 'utandningsprov', 'evidensprov', '4 §'],
  scope: 'Alkoholvarianten med koncentrationsgräns. Fordon avsedda att föras av gående och godkända undersökningsfall omfattas inte av mallen. Klinisk påverkan och grov grad kräver egna bedömningar.',
  fields: [
    drivingVehicle,
    drivingField,
    field('intake', 'Alkoholintag före färden', 'Skriv efter ”du uppges ha”. Ange vad som påstås om intag och tid utan att uppskatta mängd.'),
    { ...field('bloodAlcohol', 'Blodalkohol', 'Ange ett tal i promille, exempelvis 0,28. Ange ”okänt” om provresultatet uttryckligen är okänt.', false), unit: 'promille' },
    bloodSampleTime,
    { ...field('breathAlcohol', 'Alkohol i utandningsluft', 'Ange resultatsiffran från evidensprovet i mg/l, exempelvis 0,12. Sållningsprov hör till eget fält.', false), unit: 'mg/l' },
    field('breathSampleTime', 'Tid för evidensprov, om känd', 'Ange tid för provet separat från gärningstiden.', false),
    field('concentrationTiming', 'Uppgift om koncentrationen under eller efter färden', 'Skriv en hel mening om hur provresultatet i övningsfallet kopplas till färden. Ange eventuell osäkerhet.'),
    screening,
    intent('Ange de påstådda omständigheterna om medvetet förande och alkoholintag.'),
    grade,
  ],
  elements: [
    element('driving', 'Förande av motordrivet fordon eller spårvagn', ['vehicle', 'driving'], 'Beskriver vilket fordon och vilken färd misstanken avser.'),
    element('intake', 'Alkoholintag före färden', ['intake'], 'Anger kopplingen mellan intag och färd. En uppgift om intag efter färden kräver särskild kontroll.'),
    {
      ...element('concentration', 'Alkoholkoncentration under eller efter färden', ['bloodAlcohol', 'breathAlcohol'], 'Ett av gränsvärdena behöver nås. Blod gäller promille och utandningsluft gäller mg/l. Screening ska anges separat.'),
      anyOf: true,
    },
    element('concentrationTiming', 'Koppling mellan koncentrationen och färden', ['concentrationTiming'], 'Anger hur uppgiften är kopplad till tiden under eller efter färden.'),
    intentElement,
  ],
  sources: trafficSources,
  describe: (fields) => {
    const results = alcoholMeasurements
      .filter(({ fieldId }) => fields[fieldId]?.trim())
      .map(({ fieldId, timeId, sample, unit }) => {
        const time = fields[timeId]?.trim() ? ' vid provtiden ' + fragment(fields, timeId, 'provtid') : ''
        const value = fragment(fields, fieldId, 'provresultat')
        if (unknown(value)) return 'Resultatet från ' + sample + time + ' anges som ' + value + '.'
        return 'Enligt övningsuppgifterna visade ' + sample + time + ' ' + value + (decimal(value) === undefined ? '' : ' ' + unit) + '.'
      })
    return [
      'Du misstänks ha fört ' + fragment(fields, 'vehicle', 'fordonet') + '. Körningen ska ha gått till så här: ' + fragment(fields, 'driving', 'förandet') + '.',
      'Före färden uppges du ha ' + fragment(fields, 'intake', 'alkoholintaget') + '.',
      results.length > 0 ? results.join(' ') : '[uppgift saknas om blodalkohol eller evidensprov i utandningsluft]',
      'Om kopplingen till färden anges följande: ' + fragment(fields, 'concentrationTiming', 'koncentrationen under eller efter färden') + '.',
      intentSentence(fields),
    ].join(' ')
  },
  review: reviewAlcohol,
})

const rattfylleriNarkotika = makeTemplate({
  id: 'rattfylleri-narkotika',
  title: 'Rattfylleri',
  law: 'TBL',
  citation: '4 § andra stycket trafikbrottslagen',
  grade: 'Normalgraden',
  minimumImprisonmentAtLeastSixMonths: false,
  actForm: 'Narkotiskt ämne i blodet',
  keywords: ['drograttfylleri', 'narkotika', 'blodanalys', 'THC', '4 §'],
  scope: 'Narkotikavarianten med ett narkotiskt ämne kvar i blodet under eller efter färden. Mallens kontrollerade analysämnen är amfetamin, kokain och delta-9-THC. Ordinerat intag och klinisk påverkan kräver annan bedömning.',
  fields: [
    drivingVehicle,
    drivingField,
    field('intake', 'Påstått narkotikaintag före färden', 'Skriv efter ”du uppges ha”. Ange det påstådda preparatet och omständigheter om intaget.'),
    field('bloodSubstance', 'Narkotiskt ämne som påvisats i blodet', 'Skriv ämnets namn såsom det framgår av analysen. Mallen kontrollerar amfetamin, kokain och delta-9-THC.'),
    field('bloodReport', 'Blodanalysens uppgift', 'Skriv en hel mening om provsvaret och hur det knyts till tidpunkten under eller efter färden. Ange eventuell mängd med enhet.'),
    bloodSampleTime,
    screening,
    choice('permission', 'Uppgift om intag enligt ordination', 'Välj vad övningsfallet säger om eventuell behörig ordination för just det påstådda intaget.', [
      { value: 'without', label: 'Intaget uppges ha skett utan eller utanför behörig ordination' },
      { value: 'permitted', label: 'Intaget uppges ha följt en behörig ordination' },
      { value: 'unknown', label: 'Okänt eller omtvistat' },
    ]),
    permissionFacts,
    intent('Ange de påstådda omständigheterna om medvetet förande och uppsåt till att narkotika intogs.'),
    grade,
  ],
  elements: [
    element('driving', 'Förande av motordrivet fordon eller spårvagn', ['vehicle', 'driving'], 'Avgränsar färden och fordonet.'),
    element('intake', 'Intag av narkotika före färden', ['intake'], 'Anger det påstådda intaget och dess samband med färden.'),
    element('blood', 'Narkotiskt ämne i blodet under eller efter färden', ['bloodSubstance', 'bloodReport'], 'Ange den narkotiska substansen och blodanalysens uppgift. Sållningsprov och enbart en icke-narkotisk metabolit fyller ett annat syfte.'),
    element('permission', 'Intaget följde enligt övningsfallet ingen behörig ordination', ['permission', 'permissionFacts'], 'Ordinationsundantaget i andra stycket behöver bedömas för det påstådda intaget.'),
    intentElement,
  ],
  sources: [
    ...trafficSources,
    source('Narkotikastrafflagen', nsl, '8 §', 'SFS 1999:43', 'Kontrollerat hänvisningen till narkotikadefinitionen.'),
    classificationList,
    source('Regeringens proposition Drograttfylleri och sjöfylleri', 'https://www.riksdagen.se/sv/dokument-och-lagar/dokument/proposition/drograttfylleri-och-sjofylleri_gm0343/html/', 'Prop. 1998/99:43, avsnitt 5.2 och författningskommentaren till 4 §', '1998/99', 'Kontrollerat kravet på ett narkotiskt ämne i blod och att föraren ska ha uppsåt till narkotikaintaget.'),
  ],
  describe: (fields) => [
    'Du misstänks ha fört ' + fragment(fields, 'vehicle', 'fordonet') + '. Körningen ska ha gått till så här: ' + fragment(fields, 'driving', 'förandet') + '.',
    'Före färden uppges du ha ' + fragment(fields, 'intake', 'narkotikaintaget') + '.',
    'Det ämne som uppges ha påvisats i blodet är ' + fragment(fields, 'bloodSubstance', 'ämnet i blodet') + '.',
    'Om blodanalysen anges följande: ' + fragment(fields, 'bloodReport', 'blodanalysen') + '.',
    fields.bloodSampleTime?.trim() ? 'Uppgiven tid för blodprovet är ' + fragment(fields, 'bloodSampleTime', 'provtiden') + '.' : '',
    fields.permission === 'without' ? 'Enligt övningsuppgifterna skedde intaget utan eller utanför behörig ordination.' : '',
    'Om ordinationen anges följande: ' + fragment(fields, 'permissionFacts', 'ordination') + '.',
    intentSentence(fields),
  ].filter(Boolean).join(' '),
  review: (fields) => {
    const items = reviewPermission(fields, 'Intag enligt behörig ordination har angetts. Det omfattas av ordinationsundantaget i 4 § andra stycket.')
    if (normalize(fields.bloodSubstance) && !unknown(fields.bloodSubstance) && !activeBloodSubstances.includes(normalize(fields.bloodSubstance))) {
      items.push({
        status: 'legal-review',
        fieldIds: ['bloodSubstance'],
        message: 'Kontrollera att blodanalysen påvisar ett ämne som är narkotika. Preparatnamn, metaboliter och screening behöver hållas isär.',
      })
    }
    return items
  },
})

export const templates: OffenceTemplate[] = [
  misshandel,
  olagaHot,
  theft(false),
  theft(true),
  skadegorelse,
  narkotikabrott(true),
  narkotikabrott(false),
  olovligKorning,
  rattfylleriAlkohol,
  rattfylleriNarkotika,
]

export const templateById = Object.fromEntries(templates.map((template) => [template.id, template]))

export function describeTemplate(template: OffenceTemplate, fields: Record<string, string>): string {
  return template.describe(fields)
}
