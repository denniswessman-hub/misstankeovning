import catalog from './data/bra-14.1.json' with { type: 'json' }

export type CodeLaw = 'BrB' | 'NSL' | 'TBL'

export interface CrimeCode {
  readonly code: string
  readonly officialTitle: string
  readonly law: CodeLaw
  readonly references: readonly string[]
  readonly rubrications: readonly string[]
  readonly page: number
  readonly variants: readonly string[]
  readonly mixedCode: boolean
  readonly keywords: readonly string[]
}

export const codeEdition = {
  version: '14.1',
  publishedOn: '2026-07-01',
  checkedOn: '2026-12-02',
  sourceUrl: 'https://bra.se/rapporter/arkiv/2026-07-01-klassificering-av-brott',
  pdfUrl: 'https://bra.se/download/18.3880af3519eb4b06fdc11aaf/1781597087959/2026_18_Klassificering%20av%20brott_v14_1.pdf',
} as const

const lawKeywords: Record<CodeLaw, readonly string[]> = {
  BrB: ['Brottsbalken', '1962:700'],
  NSL: ['Narkotikastrafflagen', '1968:64'],
  TBL: ['Trafikbrottslagen', 'trafikbrott', '1951:649'],
}

const variantKeywords: Readonly<Record<string, readonly string[]>> = {
  misshandel: ['slag', 'spark', 'våld'],
  'olaga-hot': ['hot', 'hota', 'hotmeddelande', 'sms'],
  stold: ['tillgrepp', 'stjäla', 'stulit'],
  'ringa-stold': ['snatteri', 'snattat'],
  skadegorelse: ['förstöra', 'sönder', 'klotter'],
  'narkotika-innehav': ['narkotika', 'preparat', 'droger', 'innehav'],
  'narkotika-bruk': ['narkotika', 'preparat', 'droger', 'eget bruk'],
  'olovlig-korning': ['körkort', 'behörighet', 'körkortslös'],
  'rattfylleri-alkohol': ['alkohol', 'promille', 'blod', 'utandning', 'alkorattfylla'],
  'rattfylleri-narkotika': ['drograttfylla', 'narkotika', 'blod'],
}

// Den låsta importen kontrollerar kategorier och håller kodnumren i strängform.
export const codes: readonly CrimeCode[] = catalog.map((entry) => {
  const law = entry.law as CodeLaw
  return {
    ...entry,
    law,
    keywords: [...lawKeywords[law], ...entry.variants.flatMap((id) => variantKeywords[id] ?? [])],
  }
})

function normalize(text: string): string {
  return text.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '')
    .replace(/[^\p{L}\d]+/gu, ' ').trim()
}

function normalizedQuery(query: string): string {
  return normalize(query.replace(/\b(\d{1,2})\s*:\s*(\d{1,2}[a-z]?)\b/gi, '$1 kap $2'))
}

function legalKeys(entry: CrimeCode): readonly string[] {
  return entry.references.flatMap((reference) => {
    const [identifier] = reference.split('§')
    const chapter = identifier.match(/^(\d+) kap\.\s*/)?.[1]
    const provisions = identifier.replace(/^\d+ kap\.\s*/, '')
    const prefix = chapter ? `brb ${chapter}:` : `${entry.law.toLowerCase()} `
    return [...provisions.matchAll(/(\d+)\s*([a-z]\b)?(?:\s*[–-]\s*(\d+)\s*([a-z]\b)?)?/gi)]
      .flatMap(([, start, firstSuffix = '', end, lastSuffix = '']) => {
        if (!end) return [prefix + start + firstSuffix]
        const values = [prefix + start + firstSuffix, prefix + end + lastSuffix]
        for (let section = Number(start) + 1; section < Number(end); section += 1) {
          values.push(prefix + section)
        }
        return values
      })
  })
}

function legalQuery(normalized: string): string | undefined {
  const chapter = normalized.match(/^(?:(?:brb|brottsbalken) )?(\d{1,2}) kap (\d{1,2})\s*([a-z])?(?: (?:brb|brottsbalken))?$/)
  if (chapter) return `brb ${chapter[1]}:${chapter[2]}${chapter[3] ?? ''}`
  const specialLaw = normalized.match(/^(?:(nsl|tbl) (\d{1,2})\s*([a-z])?|(\d{1,2})\s*([a-z])? (nsl|tbl))$/)
  if (specialLaw) {
    const [, leadingLaw, firstNumber, firstSuffix, lastNumber, lastSuffix, trailingLaw] = specialLaw
    return `${leadingLaw ?? trailingLaw} ${firstNumber ?? lastNumber}${firstSuffix ?? lastSuffix ?? ''}`
  }
}

const codeIndex = codes.map((entry) => ({
  entry,
  title: normalize(entry.officialTitle),
  legalKeys: legalKeys(entry),
  haystack: normalize([entry.code, entry.law, entry.officialTitle, ...entry.references,
    ...entry.rubrications, ...entry.keywords].join(' ')),
}))

export function searchCodes(query: string): readonly CrimeCode[] {
  const normalized = normalizedQuery(query)
  if (!normalized) return codes
  const exact = codes.find((entry) => entry.code === normalized)
  if (exact) return [exact]
  const legalKey = legalQuery(normalized)
  if (legalKey) return codeIndex.filter(({ legalKeys }) => legalKeys.includes(legalKey)).map(({ entry }) => entry)
  const terms = normalized.split(' ')
  return codeIndex
    .filter(({ haystack }) => terms.every((term) => (
      haystack.includes(term) && (!/^\d+$/.test(term) || haystack.split(' ').some((word) => word.startsWith(term)))
    )))
    .sort((a, b) => Number(b.title.startsWith(normalized)) - Number(a.title.startsWith(normalized)))
    .map(({ entry }) => entry)
}

export function codesForVariant(variantId: string): readonly CrimeCode[] {
  return codes.filter((entry) => entry.variants.includes(variantId))
}

export interface CodingQuestion {
  readonly id: string
  readonly label: string
  readonly help: string
  readonly options: readonly { value: string; label: string }[]
}

export type CodingAnswers = Readonly<Record<string, string>>

type CodeResolution =
  | { status: 'selected'; candidates: readonly CrimeCode[]; missing: readonly CodingQuestion[]; selected: CrimeCode }
  | { status: 'unresolved'; candidates: readonly CrimeCode[]; missing: readonly CodingQuestion[]; message?: string }

const adults = [
  { value: 'woman', label: 'Kvinna 18 år eller äldre' },
  { value: 'man', label: 'Man 18 år eller äldre' },
]
const childAgeBands = ['0–6', '7–14', '15–17']
const assaultVictims = childAgeBands.flatMap((age, index) => [
  { value: 'girl' + index, label: 'Flicka ' + age + ' år' },
  { value: 'boy' + index, label: 'Pojke ' + age + ' år' },
])
const threatVictims = [
  { value: 'girl', label: 'Flicka under 18 år' },
  { value: 'boy', label: 'Pojke under 18 år' },
]

const relationUnknown = { value: 'strangers', label: 'Obekanta' }
const childRelation: CodingQuestion = {
  id: 'childRelation',
  label: 'Relation enligt Brås kategorier',
  help: 'Ange om den utsatta och gärningspersonen är eller har varit bekanta.',
  options: [{ value: 'known', label: 'Bekanta' }, relationUnknown],
}
const adultRelation: CodingQuestion = {
  id: 'adultRelation',
  label: 'Relation enligt Brås kategorier',
  help: 'Kategorierna omfattar både tidigare och pågående relationer.',
  options: [
    { value: 'partner', label: 'Närstående genom parrelation' },
    { value: 'family', label: 'Närstående genom släktskap eller familj' },
    { value: 'known', label: 'Bekanta genom annan relation' },
    relationUnknown,
  ],
}
const scene: CodingQuestion = {
  id: 'scene',
  label: 'Inomhus eller utomhus enligt Brå',
  help: 'Brå räknar exempelvis bussar, tåg och publika reseterminaler som utomhus. Bostäder och butiker räknas som inomhus.',
  options: [{ value: 'inomhus', label: 'Inomhus' }, { value: 'utomhus', label: 'Utomhus' }],
}
const channel: CodingQuestion = {
  id: 'channel',
  label: 'Var hotet internetrelaterat enligt Brå?',
  help: 'Brå räknar även sms, chattar och sociala medier som internetrelaterade.',
  options: [
    { value: 'internet', label: 'Ja, exempelvis sms eller chatt' },
    { value: 'offline', label: 'Nej' },
  ],
}

function victimQuestion(variantId: string): CodingQuestion {
  return {
    id: 'victim',
    label: 'Utsatt person enligt Brås kategorier',
    help: 'Detta gäller den utsatta personen. Åldern på den misstänkte anges separat.',
    options: [...(variantId === 'misshandel' ? assaultVictims : threatVictims), ...adults],
  }
}

const theftCategories = [
  ['0853', 'Butik, varuhus eller kommersiell utställningslokal'],
  ['0846', 'Skola, bibliotek, undervisningslokal, förskola eller fritidshem'],
  ['0847', 'Idrotts-, bad- eller sportanläggning'],
  ['0848', 'Läkar- eller tandläkarpraktik eller sjukhus'],
  ['0849', 'Biograf, teater, nöjes-, samlings- eller ungdomslokal'],
  ['0850', 'Hamnområde'],
  ['0851', 'Campingplats eller strandbad'],
  ['0852', 'Hotell, pensionat eller liknande'],
  ['0854', 'Kontor'],
  ['0858', 'Bostad, där hög ålder eller nedsatt motståndskraft utnyttjades'],
  ['0859', 'Bostad, övriga fall enligt Brå'],
  ['0860', 'Källare eller vind'],
  ['0861', 'Militärförläggning eller militärt förråd'],
  ['0883', 'Fabrik, lager eller verkstad'],
  ['0884', 'Byggplats eller tillfällig bod på byggplats'],
  ['0887', 'Kulturföremål från kyrka, museum, hembygdsgård, konsthall, bibliotek eller arkiv'],
  ['0888', 'Kafé, konditori, restaurang eller liknande'],
  ['0880', 'Annan stöld utan inbrott enligt Brå'],
].map(([value, label]) => ({ value, label }))
const theftReview: CodingQuestion = {
  id: 'theftReview',
  label: 'Är en enkel platskategori tillämplig?',
  help: 'Kontrollera först inbrott, tillgrepp av fordon, stöld från fordon, drivmedel, skjutvapen, fickstöld, väskryckning och annan mer specifik kategori i Brås tabeller (s. 42–50). Välj bara en platskategori när den passar kodningen.',
  options: [
    { value: 'clear', label: 'Ja, enkel platskategori utan inbrott efter kontroll' },
    { value: 'special', label: 'Annan kategori eller konkurrerande koder' },
  ],
}
const propertyContext: CodingQuestion = {
  id: 'propertyContext',
  label: 'Kodkategori för stöld utan inbrott',
  help: 'Kategorin bestäms av övningsfallets omständigheter. Se företrädesreglerna i Brås tabeller.',
  options: theftCategories,
}

const damageCategory: CodingQuestion = {
  id: 'damageCategory',
  label: 'Vad skadades och på vilket sätt?',
  help: 'Vid brand, kontrollera även omständigheter kring fara för liv, hälsa eller omfattande förstörelse innan en skadegörelsekod väljs.',
  options: [
    { value: '1201', label: 'Motorfordon utan brand' },
    { value: '1211', label: 'Brand på motorfordon, bedömd som skadegörelse' },
    { value: '1210', label: 'Annan brand, bedömd som skadegörelse' },
    { value: '1205', label: 'Skadegörelse mot stat, kommun eller region, utan klotter' },
    { value: '1208', label: 'Klotter mot kollektivtrafik' },
    { value: '1209', label: 'Övrigt klotter' },
    { value: '1212', label: 'Annan skadegörelse utan klotter' },
  ],
}
const damageCompetition: CodingQuestion = {
  id: 'damageCompetition',
  label: 'Uppkom skadan i samband med tillgrepp?',
  help: 'Vid försök till biltillgrepp eller stöld ur motorfordon kan en separat skadegörelsekod användas för skada på en annan del av fordonet än där intrånget skedde.',
  options: [
    { value: 'none', label: 'Nej, fristående skada' },
    { value: 'otherVehiclePart', label: 'Ja, skadan på motorfordonet satt på en annan del än vid intrånget' },
    { value: 'samePart', label: 'Ja, annat samband med tillgrepp eller tillgreppsförsök' },
  ],
}
const possessionCompetition: CodingQuestion = {
  id: 'possessionCompetition',
  label: 'Påverkas kodvalet av överlåtelse, framställning eller smuggling?',
  help: 'Bedöm om en sådan gärning vid samma tillfälle ska kodas framför innehavet. Samtidigt bruk behöver bedömas separat med stöd i egna uppgifter.',
  options: [
    { value: 'none', label: 'Nej, innehavet kan kodas för sig' },
    { value: 'other', label: 'Ja, annat förfarande behöver bedömas' },
  ],
}
const substances = {
  alcohol: { value: 'alcohol', label: 'Enbart alkohol' },
  narcotics: { value: 'narcotics', label: 'Enbart narkotika' },
  both: { value: 'both', label: 'Både alkohol och narkotika' },
}
function substanceQuestion(variantId: string): CodingQuestion {
  return {
    id: 'substance',
    label: 'Vad omfattar misstanken om rattfylleri?',
    help: 'Brå skiljer enbart narkotika från alkohol med eller utan narkotika. Varje misstanke om bruk förutsätter egna uppgifter.',
    options: [variantId === 'rattfylleri-alkohol' ? substances.alcohol : substances.narcotics, substances.both],
  }
}

export function codingQuestions(variantId: string, answers: CodingAnswers = {}): readonly CodingQuestion[] {
  switch (variantId) {
    case 'misshandel':
      if (adults.some(({ value }) => value === answers.victim)) return [victimQuestion(variantId), adultRelation, scene]
      if (assaultVictims.some(({ value }) => value === answers.victim)) return [victimQuestion(variantId), childRelation, scene]
      return [victimQuestion(variantId), scene]
    case 'olaga-hot':
      return adults.some(({ value }) => value === answers.victim)
        ? [victimQuestion(variantId), adultRelation, channel]
        : [victimQuestion(variantId), channel]
    case 'stold':
    case 'ringa-stold':
      return answers.theftReview === 'clear' ? [theftReview, propertyContext] : [theftReview]
    case 'skadegorelse':
      return [damageCompetition, damageCategory]
    case 'narkotika-innehav':
      return [possessionCompetition]
    case 'rattfylleri-alkohol':
    case 'rattfylleri-narkotika':
      return [substanceQuestion(variantId)]
    default:
      return []
  }
}

function relationKey(title: string, adult: boolean): string {
  if (title.includes('obekanta')) return 'strangers'
  if (adult && title.includes('parrelation')) return 'partner'
  if (adult && title.includes('släktskap/familj')) return 'family'
  if (title.includes('bekanta')) return 'known'
  return ''
}

function matchVictimAndContext(variantId: string, entry: CrimeCode, answers: CodingAnswers): boolean {
  const title = entry.officialTitle.toLowerCase()
  const victim = victimQuestion(variantId).options.find(({ label }) => title.includes(label.toLowerCase()))
  if (answers.victim && answers.victim !== victim?.value) return false
  if (variantId === 'misshandel' && answers.scene && !title.includes(answers.scene)) return false
  if (variantId === 'olaga-hot' && answers.channel) {
    const medium = title.includes('ej internetrelaterat') ? 'offline' : 'internet'
    if (answers.channel !== medium) return false
  }
  if (answers.adultRelation && answers.adultRelation !== relationKey(title, true)) return false
  if (answers.childRelation && answers.childRelation !== relationKey(title, false)) return false
  return true
}

export function resolveCode(variantId: string, answers: CodingAnswers): CodeResolution {
  const questions = codingQuestions(variantId, answers)
  const missing = questions.filter(({ id, options }) => !options.some(({ value }) => value === answers[id]))
  const validAnswers = Object.fromEntries(questions
    .filter(({ id }) => !missing.some((question) => question.id === id))
    .map(({ id }) => [id, answers[id]]))
  let candidates = codesForVariant(variantId)
  let message: string | undefined
  switch (variantId) {
    case 'misshandel':
    case 'olaga-hot':
      candidates = candidates.filter((entry) => matchVictimAndContext(variantId, entry, validAnswers))
      break
    case 'stold':
    case 'ringa-stold':
      if (validAnswers.theftReview === 'special') {
        candidates = []
        message = 'Kontrollera den särskilda kodkategorin och företrädesreglerna i Brås tabeller.'
      }
      if (validAnswers.propertyContext) candidates = candidates.filter(({ code }) => code === validAnswers.propertyContext)
      break
    case 'skadegorelse':
      if (validAnswers.damageCategory) candidates = candidates.filter(({ code }) => code === validAnswers.damageCategory)
      if (validAnswers.damageCompetition === 'samePart') {
        candidates = []
        message = 'Sambandet med tillgreppet behöver kontrolleras enligt Brå s. 43 och 65.'
      } else if (validAnswers.damageCompetition === 'otherVehiclePart') {
        candidates = candidates.filter(({ code }) => code === '1201')
        if (!candidates.length) message = 'Skadetypen stämmer inte med den angivna kodningsomständigheten för motorfordon.'
      }
      break
    case 'narkotika-innehav':
      if (validAnswers.possessionCompetition === 'other') {
        message = 'Brås företrädesregler för kodning av samma gärning behöver bedömas.'
      }
      break
    case 'rattfylleri-alkohol':
    case 'rattfylleri-narkotika':
      if (validAnswers.substance) {
        const code = validAnswers.substance === 'narcotics' ? '3070' : '3005'
        candidates = candidates.filter((entry) => entry.code === code)
      }
  }
  if (missing.length === 0 && !message && candidates.length === 1) {
    return { status: 'selected', candidates, missing, selected: candidates[0] }
  }
  return { status: 'unresolved', candidates, missing, message }
}
