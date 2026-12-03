import './style.css';
import { codeEdition, codes, codingQuestions, searchCodes } from './codes.ts';
import { generateExercise, getCoverage, inspectSuspicion } from './generate.ts';
import type { CheckStatus } from './generate.ts';
import { contentVersion, lawCheckedOn, laws, modes, newExercise, newSuspicion } from './model.ts';
import type { Exercise, Suspicion } from './model.ts';
import { reloadApp } from './refresh.ts';
import { rightsCheckedOn, rightsModuleVersion } from './rights.ts';
import { templates } from './templates.ts';
import type { TemplateField } from './templates.ts';

const app = document.querySelector<HTMLElement>('#app')!;
const toast = document.querySelector<HTMLElement>('#toast')!;
const narrow = matchMedia('(max-width: 760px)');
const themeQuery = matchMedia('(prefers-color-scheme: dark)');

type Screen = 'form' | 'result' | 'coverage';
type Tab = 'notice' | 'checks' | 'rights' | 'sources';
let screen: Screen = 'form';
let returnScreen: Screen = 'form';
let tab: Tab = 'notice';
let exercise = newExercise();
const custodyFields = ['custodyTime', 'interviewTime', 'custodyOffence', 'custodyGrounds', 'custodyCircumstances'] as const;
const custodyByMode = new Map<string, Partial<typeof exercise.rights>>();
let result = generateExercise(exercise);
const openDisclosures = new Set<string>();
let updating = false;
let catalogQuery = '';
let catalogLaw = '';
let catalogFilter = 'all';
let catalogLimit = 40;
let toastTimer: ReturnType<typeof setTimeout>;
let offlineReady = false;
type Theme = 'light' | 'dark';
const themeKey = 'misstankeovning-theme';
const reloadKey = 'misstankeovning-reload';
let chosenTheme: Theme | undefined;
try {
  const stored = localStorage.getItem(themeKey);
  if (stored === 'light' || stored === 'dark') chosenTheme = stored;
} catch { /* Tema kan fortfarande ändras under besöket. */ }
const currentTheme = () => chosenTheme ?? (themeQuery.matches ? 'dark' : 'light');

const activeTemplate = (id: string) => templates.find(template => template.id === id);
const codeOf = (id: string) => codes.find(code => code.code === id);
const esc = (value: string | number = '') => String(value).replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[char]!);
const statusLabels: Record<CheckStatus, string> = {
  described: 'Beskrivet i övningsuppgifterna',
  missing: 'Uppgift saknas',
  contradiction: 'Motsägelse behöver hanteras',
  'legal-review': 'Kräver rättslig kontroll',
};
const dayInSweden = () => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Stockholm' }).format(new Date());
exercise.interviewDate = rightsCheckedOn;

type ReloadDraft = {
  exercise: Exercise;
  screen: Screen;
  returnScreen: Screen;
  tab: Tab;
  custody: [string, Partial<Exercise['rights']>][];
  openDisclosures: string[];
  catalog: { query: string; law: string; filter: string; limit: number };
};

function saveForReload() {
  rememberDisclosures();
  const draft: ReloadDraft = {
    exercise, screen, returnScreen, tab, custody: [...custodyByMode], openDisclosures: [...openDisclosures],
    catalog: { query: catalogQuery, law: catalogLaw, filter: catalogFilter, limit: catalogLimit },
  };
  sessionStorage.setItem(reloadKey, JSON.stringify(draft));
}

function restoreAfterReload() {
  try {
    const stored = sessionStorage.getItem(reloadKey);
    if (!stored) return false;
    sessionStorage.removeItem(reloadKey);
    const draft: ReloadDraft = JSON.parse(stored);
    if (!draft.exercise?.suspicions.length) return false;
    ({ exercise, screen, returnScreen, tab } = draft);
    ({ query: catalogQuery, law: catalogLaw, filter: catalogFilter, limit: catalogLimit } = draft.catalog);
    for (const [mode, fields] of draft.custody) custodyByMode.set(mode, fields);
    for (const key of draft.openDisclosures) openDisclosures.add(key);
    result = generateExercise(exercise);
    return true;
  } catch { return false; }
}

const icons: Record<string, string> = {
  logo: '<path d="M5 5.5h8l6 5.5v7.5h-7L5 22v-3.5H3V7.5a2 2 0 0 1 2-2Z"/><path d="M7 10h5m-5 4h8"/>',
  moon: '<path d="M20 15a8.6 8.6 0 0 1-11-11 8.6 8.6 0 1 0 11 11Z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>',
  refresh: '<path d="M20 11a8 8 0 1 0-2 6.3M20 5v6h-6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-8v.1"/>',
  book: '<path d="M3 5.5c4-1.5 7-.5 9 2 2-2.5 5-3.5 9-2v13c-4-1.5-7-.5-9 2-2-2.5-5-3.5-9-2Zm9 2v13"/>',
};

function icon(name: string) {
  return `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name] ?? ''}</svg>`;
}

function button(label: string, action: string, classes = '', extra = '') {
  return `<button type="button" class="button ${classes}" data-action="${action}" ${extra}>${label}</button>`;
}

function link(label: string, href: string) {
  return `<a href="${esc(href)}" target="_blank" rel="noopener noreferrer">${esc(label)}</a>`;
}

function field(label: string, name: string, value: string, options: { help?: string; type?: string; choices?: readonly { value: string; label: string }[]; group?: string; placeholder?: string } = {}) {
  const { help, type = 'text', choices, group = 'exercise', placeholder = '' } = options;
  const attrs = `data-group="${group}" data-name="${name}"`;
  const control = choices
    ? `<select ${attrs}>${choices.map(choice => `<option value="${esc(choice.value)}"${choice.value === value ? ' selected' : ''}>${esc(choice.label)}</option>`).join('')}</select>`
    : type === 'textarea'
      ? `<textarea ${attrs} placeholder="${esc(placeholder)}" rows="2" maxlength="1800">${esc(value)}</textarea>`
      : `<input type="${type}" ${attrs} value="${esc(value)}" placeholder="${esc(placeholder)}" ${type === 'text' ? 'maxlength="240"' : ''}>`;
  return `<label class="field"><span>${esc(label)}</span>${help ? `<small>${esc(help)}</small>` : ''}${control}</label>`;
}

function options(...items: [string, string][]) {
  return items.map(([value, label]) => ({ value, label }));
}

function featureField({ id, label, help, kind, options: choices, unit, required }: TemplateField, value = '') {
  const hint = unit && !label.includes(unit) ? `${help} Enhet: ${unit}.` : help;
  return field(label + (required ? '' : ' (om uppgiften finns)'), id, value, {
    help: hint, type: kind === 'number' ? 'text' : kind, group: 'template',
    choices: choices && [{ value: '', label: 'Välj uppgift' }, ...choices],
  });
}

function panel(id: string, label: string, html: string, extra = '') {
  return `<section class="panel" aria-labelledby="${id}"><header class="panel-header"><h2 id="${id}" tabindex="-1">${label}</h2>${extra}</header>${html}</section>`;
}

function advanced(key: string, title: string, html: string) {
  return `<details class="advanced-options" data-disclosure="${key}" ${openDisclosures.has(key) ? 'open' : ''}>
    <summary>${title}</summary><div class="advanced-inner">${html}</div></details>`;
}

function rememberDisclosures() {
  for (const details of app.querySelectorAll<HTMLDetailsElement>('details[data-disclosure]')) {
    const key = details.dataset.disclosure!;
    if (details.open) openDisclosures.add(key);
    else openDisclosures.delete(key);
  }
}

function header() {
  return `<header class="masthead">
    <div class="mast-inner">
      <button class="brand" type="button" data-action="home">
        <span class="brand-mark">${icon('logo')}</span><span>Misstankeövning</span>
      </button>
      <div class="mast-actions header-actions">
        <button class="mast-link" type="button" data-action="coverage" ${screen === 'coverage' ? 'aria-current="page"' : ''}>${icon('book')} <span>Täckning</span></button>
        <button class="mast-link refresh-button" type="button" data-action="refresh-page" ${updating ? 'disabled aria-busy="true"' : ''}>${icon('refresh')} <span>${updating ? 'Uppdaterar…' : 'Uppdatera'}</span></button>
        <button class="theme-button" type="button" data-action="theme"></button>
      </div>
    </div>
  </header>`;
}

function applyTheme() {
  const theme = currentTheme();
  const label = theme === 'dark' ? 'Byt till ljust tema' : 'Byt till mörkt tema';
  document.documentElement.dataset.theme = theme;
  const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (meta) meta.content = getComputedStyle(document.documentElement).getPropertyValue('--bar-start').trim();
  const control = app.querySelector<HTMLButtonElement>('.theme-button');
  if (control) {
    control.innerHTML = icon(theme === 'dark' ? 'sun' : 'moon');
    control.setAttribute('aria-label', label);
    control.title = label;
  }
}

function renderPersonal() {
  const rights = exercise.rights;
  const lang = rights.language ?? '';
  const ageChoices = options(['unspecified', 'Inte angivet'], ['adult', '18 år eller äldre'], ['15-17', '15–17 år'], ['under-15', 'Under 15 år']);
  const modeChoices = modes.map(mode => `<label class="mode ${rights.mode === mode.value ? 'chosen' : ''}">
    <input type="radio" name="interview-mode" data-group="rights" data-name="mode" value="${mode.value}" ${rights.mode === mode.value ? 'checked' : ''}>
    <span><strong>${mode.label}</strong><small>${mode.help}</small></span>
  </label>`).join('');
  const ageNote = rights.age === 'adult' || rights.age === 'unspecified' ? '' : '<p class="notice">Den här åldersgruppen kräver ett separat ungdomsflöde. Se källstödet i resultatet.</p>';
  const inCustody = rights.mode !== 'ordinary';
  return advanced('person', 'Person och förhör för rättighetsmanus', `
    <div class="grid">
      ${field('Påhittat namn', 'name', exercise.name, { placeholder: 'Exempel: Kim Exempel' })}
      ${field('Åldersgrupp', 'age', rights.age, { group: 'rights', choices: ageChoices })}
    </div>
    ${ageNote}
    <fieldset class="mode-group"><legend>Förhörsläge</legend><div class="mode-options">${modeChoices}</div></fieldset>
    ${inCustody ? '<p class="notice">Öva även informationen som ska lämnas i samband med frihetsberövandet. Ange grunden som övningsfallet ger.</p>' : ''}
    <div class="grid">
      ${field('Förhörsdatum', 'interviewDate', exercise.interviewDate, { type: 'date', help: `Rättighetsmodulens kontrollerade datum är ${rightsCheckedOn}.` })}
      ${inCustody ? field('Förhörstid', 'interviewTime', rights.interviewTime ?? '', { group: 'rights', type: 'datetime-local' }) : ''}
      ${inCustody ? field(rights.mode === 'arrested' ? 'Tid för gripandet' : 'Tid för verkställighet', 'custodyTime', rights.custodyTime ?? '', { group: 'rights', type: 'datetime-local' }) : ''}
      ${inCustody ? field('Brott som ligger till grund för frihetsberövandet', 'custodyOffence', rights.custodyOffence ?? '', { group: 'rights' }) : ''}
      ${field('Språk som personen förstår', 'language', lang, { group: 'rights', placeholder: 'Exempel: svenska' })}
      ${field('Tolkbehov', 'interpreter', rights.interpreter ?? 'unresolved', { group: 'rights', choices: options(['unresolved', 'Inte klarlagt'], ['not-needed', 'Tolk behövs inte'], ['needed', 'Tolk behövs']) })}
      ${field('Försvarare i övningsfallet', 'counsel', rights.counsel ?? 'not-recorded', { group: 'rights', choices: options(['not-recorded', 'Inte angivet'], ['undecided', 'Personen är osäker'], ['requested', 'Personen ber om försvarare'], ['present', 'Försvarare är närvarande'], ['declines', 'Personen säger att den avstår']) })}
      ${exercise.suspicions.some(item => item.templateId === 'manual') ? field('Information om strafflindring vid manuell misstanke', 'leniencyEligibility', rights.leniencyEligibility ?? 'unresolved', { group: 'rights', help: '12 c § FUK gäller vid ett föreskrivet minimistraff på minst sex månaders fängelse eller en straffbar osjälvständig form av ett sådant brott.', choices: options(['unresolved', 'Behöver kontrolleras'], ['not-indicated', 'Ingen misstanke omfattas efter kontroll'], ['verified', 'Minst en misstanke omfattas efter kontroll']) }) : ''}
    </div>
    ${inCustody ? `<div class="grid after-grid">
      ${field('Angiven grund för frihetsberövandet', 'custodyGrounds', rights.custodyGrounds ?? '', { group: 'rights', type: 'textarea' })}
      ${field('Omständigheter som stöder frihetsberövandet', 'custodyCircumstances', rights.custodyCircumstances ?? '', { group: 'rights', type: 'textarea' })}
    </div>` : ''}
  `);
}

function shortTemplateTitle(template: (typeof templates)[number]) {
  const siblings = templates.filter(item => item.title === template.title);
  return siblings.length > 1 ? `${template.title} · ${template.actForm}` : template.title;
}

function renderSuggestions(query: string) {
  if (!query.trim()) return '';
  const terms = query.toLocaleLowerCase('sv-SE').trim().split(/\s+/);
  const matchedTemplates = templates.filter(template => {
    const haystack = [template.title, template.citation, template.actForm, ...template.keywords].join(' ').toLocaleLowerCase('sv-SE');
    return terms.every(term => haystack.includes(term));
  });
  const matches = searchCodes(query);
  if (!matches.length && !matchedTemplates.length) return '<p class="sub-label">Inga träffar. Prova kod, brottsnamn eller lagrum.</p>';
  return `
    ${matchedTemplates.length ? `<p class="sub-label">Övningsmallar</p><div class="quick-picks">
      ${matchedTemplates.map(template => button(esc(shortTemplateTitle(template)), 'choose-template', 'chip', `data-template="${template.id}"`)).join('')}
    </div>` : ''}
    ${matches.length ? `<p class="sub-label">${matches.length} kodträffar${matches.length > 16 ? ' · visar de första 16' : ''}</p>
      <ul class="search-matches">${matches.slice(0, 16).map(entry => `<li><button type="button" data-action="choose-code" data-code="${entry.code}">
        <span class="code-number">${esc(entry.code)}</span><span><strong>${esc(entry.officialTitle)}</strong>
        <small>${entry.variants.some(activeTemplate) ? 'Övningsmall kan väljas' : 'Katalogpost · manusmall återstår'}</small></span>
      </button></li>`).join('')}</ul>` : ''}
  `;
}

function renderTime(suspicion: Suspicion) {
  const time = suspicion.time;
  return `<h3>Tid och plats</h3><div class="grid">
    ${time.kind !== 'unknown' ? field(time.kind === 'interval' ? 'Startdatum' : 'Gärningsdatum', 'startDate', time.startDate, { group: 'time', type: 'date' }) : ''}
    ${time.kind !== 'unknown' ? field(time.kind === 'interval' ? 'Starttid (om känd)' : 'Klockslag (om känt)', 'startTime', time.startTime, { group: 'time', type: 'time' }) : ''}
    ${field('Ort', 'town', suspicion.town, { group: 'suspicion', placeholder: 'Exempel: Gävle' })}
    ${field('Plats', 'location', suspicion.location, { group: 'suspicion', placeholder: 'Exempel: gångvägen vid Stationsparken' })}
  </div>${advanced(`time-${suspicion.id}`, `Ungefärlig tid, intervall eller okänd tid${time.kind === 'exact' ? '' : ` · ${({ about: 'Cirka', interval: 'Intervall', unknown: 'Okänd' })[time.kind]}`}`, `
    <div class="grid">
      ${field('Gärningstidens precision', 'kind', time.kind, { group: 'time', choices: options(['exact', 'Datum eller datum och klockslag'], ['about', 'Cirka'], ['interval', 'Tidsintervall'], ['unknown', 'Okänd tidpunkt']) })}
      ${time.kind === 'unknown' ? '<p class="notice compact">Den tillämpliga lydelsen behöver kontrolleras separat.</p>' : ''}
      ${time.kind === 'interval' ? field('Slutdatum (tomt om samma dag)', 'endDate', time.endDate, { group: 'time', type: 'date' }) : ''}
      ${time.kind === 'interval' ? field('Sluttid (om känd)', 'endTime', time.endTime, { group: 'time', type: 'time' }) : ''}
      ${time.kind === 'interval' ? `<div class="checkboxes">${[['approxStart', 'Cirka vid start'], ['approxEnd', 'Cirka vid slut']].map(([key, label]) => `<label><input type="checkbox" data-group="time" data-name="${key}" ${time[key as 'approxStart' | 'approxEnd'] ? 'checked' : ''}>${label}</label>`).join('')}</div>` : ''}
    </div>`)} `;
}

function renderCoding(suspicion: Suspicion) {
  const template = activeTemplate(suspicion.templateId);
  const entry = codeOf(suspicion.codeHint);
  const code = inspectSuspicion(suspicion).code;
  const selected = code.status === 'selected' ? code.selected : undefined;
  const questions = template ? codingQuestions(template.id, suspicion.coding) : [];
  return `<details class="coding" data-disclosure="coding-${suspicion.id}" ${openDisclosures.has(`coding-${suspicion.id}`) ? 'open' : ''}>
    <summary>Brås brottskod <span>${selected ? esc(selected.code) : 'Kod ej fastställd'}</span></summary>
    <div class="coding-inner">
      <p>Kodvalet följer Brås klassificering. Gärningsbeskrivningen bedöms separat.</p>
      ${entry ? `<dl class="facts"><dt>Sökpost</dt><dd>${esc(entry.code)} · ${esc(entry.officialTitle)}</dd>
        <dt>Juridisk koppling</dt><dd>${entry.rubrications.length ? esc(entry.rubrications.join(' · ')) : 'Behöver kontrolleras'}</dd>
        <dt>Lagrum</dt><dd>${entry.references.length ? esc(entry.references.join(' · ')) : 'Behöver kontrolleras'}</dd></dl>` : ''}
      ${entry && selected && entry.code !== selected.code ? '<p class="notice compact">Svarens kodning skiljer sig från sökposten. Kontrollera övningsuppgifterna.</p>' : ''}
      ${code.status === 'unresolved' && code.message ? `<p class="notice compact">${esc(code.message)}</p>` : ''}
      ${questions.length ? `<div class="grid">${questions.map(question => field(question.label, question.id, suspicion.coding[question.id] ?? '', {
        group: 'coding', help: question.help, choices: [{ value: '', label: 'Inte angivet' }, ...question.options],
      })).join('')}</div>` : ''}
      ${selected ? `<p class="resolved"><strong>${esc(selected.code)} · ${esc(selected.officialTitle)}</strong></p>` :
        code.candidates.length ? `<p class="candidates"><strong>Möjliga koder</strong><br>${code.candidates.map(item => `${esc(item.code)} · ${esc(item.officialTitle)}`).join('<br>')}</p>` : ''}
    </div>
  </details>`;
}

function renderSuspicion(suspicion: Suspicion, index: number) {
  const template = activeTemplate(suspicion.templateId);
  const entry = codeOf(suspicion.codeHint);
  const hasSelection = template || entry || suspicion.templateId === 'manual';
  const choices = entry?.variants.map(activeTemplate).filter(item => item !== undefined) ?? [];
  const remove = exercise.suspicions.length > 1 ? button('Ta bort', 'remove-suspicion', 'quiet') : '';
  return `<div data-suspicion="${suspicion.id}">${panel('sus-' + suspicion.id, exercise.suspicions.length === 1 ? 'Brottsmisstanke' : `Brottsmisstanke ${index + 1}`, `
    ${!hasSelection ? `
      ${field('Välj brott', 'templateId', '', { group: 'picker', choices: options(['', 'Välj brott'],
        ...templates.map((item): [string, string] => [item.id, shortTemplateTitle(item)]), ['manual', 'Annat brott · manuellt utkast']) })}
      ${advanced(`search-${suspicion.id}`, 'Sök på brottskod eller lagrum', `
        ${field('Kod, brott eller lagrum', 'query', '', { group: 'search', placeholder: 'Exempel: misshandel, 3 kap. 5 §, 0303' })}
        <div class="suggestions" aria-live="polite"></div>`)}
    ` : `
      <div class="selection">
        <strong>${esc(template ? shortTemplateTitle(template) : entry?.officialTitle ?? 'Gärningsbeskrivning för kontroll')}</strong>
        ${button('Byt brott', 'change-suspicion', 'quiet')}
        <small>${esc(template?.citation ?? entry?.references.join(' · ') ?? '')}</small>
      </div>
      ${!template && choices.length ? `<p class="sub-label">Välj juridisk variant utifrån övningsfallet</p><div class="quick-picks">
        ${choices.map(choice => button(esc(shortTemplateTitle(choice)), 'choose-template', 'chip', `data-template="${choice.id}"`)).join('')}
      </div>` : ''}
      ${renderTime(suspicion)}
      ${exercise.suspicions.length > 1 ? `<div class="reuse">${field('Hämta tid och plats från annan misstanke', 'reuse', '', {
        group: 'reuse', choices: options(['', 'Välj misstanke'], ...exercise.suspicions.flatMap((item, position): [string, string][] => item.id === suspicion.id ? [] : [[item.id, `Misstanke ${position + 1}`]])),
      })}</div>` : ''}
      <h3>Påstådd gärning</h3>
      ${template ? `<div class="grid template-fields">
        ${template.fields.map(item => featureField(item, suspicion.fields[item.id])).join('')}
      </div>${advanced(`variant-${suspicion.id}`, 'Vad brottsmallen täcker', `
        <p>${esc(template.scope)}</p><dl class="variant">
          <div><dt>Grad</dt><dd>${esc(template.grade)}</dd></div><div><dt>Brottsform</dt><dd>${esc(template.stage)}</dd></div>
          <div><dt>Gärningsform</dt><dd>${esc(template.actForm)}</dd></div><div><dt>Medverkan</dt><dd>${esc(template.participation)}</dd></div>
        </dl>`)}` : `
        <p class="notice">Rubricering, lagrum och rekvisit för den här varianten behöver kontrolleras innan ett komplett manus kan skapas.</p>
        <div class="grid">${field('Preliminär rubricering', 'manualTitle', suspicion.manualTitle, { group: 'suspicion' })}
        ${field('Påstådd gärning i egna ord', 'manualAct', suspicion.manualAct, { group: 'suspicion', type: 'textarea', help: 'Beskriv vad personen påstås ha gjort, mot vem eller vad och på vilket sätt.' })}</div>
      `}
      ${renderCoding(suspicion)}
    `}
  `, remove)}</div>`;
}

function renderForm() {
  return `${exercise.suspicions.map(renderSuspicion).join('')}
    ${renderPersonal()}
    <div class="flow-actions">
      ${button(icon('plus') + ' Lägg till misstanke', 'add-suspicion', 'secondary')}
      ${button('Skapa delgivning', 'generate', 'primary', exercise.suspicions.some(item => item.templateId) ? '' : 'disabled')}
    </div>`;
}

function renderIssues(messages: string[] = result.issues) {
  const issues = [...new Set(messages)];
  return issues.length ? `<div class="notice"><strong>Komplettera övningsfallet</strong><ul class="issues">${issues.map(issue => `<li>${esc(issue)}</li>`).join('')}</ul></div>` : '';
}

function renderChecks() {
  return `${renderIssues(result.suspicionIssues)}${result.suspicions.map((item, index) => {
    const hint = codeOf(exercise.suspicions[index].codeHint);
    const code = item.code.status === 'selected' ? item.code.selected : undefined;
    return `<article class="check-card"><header><span>Misstanke ${index + 1}</span><h3>${esc(item.title)}</h3>
    <p>${esc(item.citation || 'Lagrum behöver kontrolleras')}</p></header>
    <div class="code-summary"><strong>${code ? `Kod ${esc(code.code)}` : 'Kod ej fastställd'}</strong>
      ${code ? `<span>${esc(code.officialTitle)}</span>` : ''}
      ${hint && hint.code !== code?.code ? `<span>Sökpost ${esc(hint.code)} · ${esc(hint.officialTitle)}</span>` : ''}
      ${!code && item.code.candidates.length ? `<span>Möjliga koder: ${item.code.candidates.map(entry => esc(entry.code)).join(', ')}</span>` : ''}
    </div>
    <ul class="check-list">${item.checks.map(row => `<li><div class="check-head"><strong>${esc(row.label)}</strong><span class="check-status ${row.status}">${statusLabels[row.status]}</span></div>
      <p>${esc(row.help)}</p>
      ${row.values.some(value => value.value) ? `<dl class="facts">${row.values.filter(value => value.value).map(value => `<dt>${esc(value.label)}</dt><dd>${esc(value.value)}</dd>`).join('')}</dl>` : ''}
    </li>`).join('')}</ul></article>`;
  }).join('')}`;
}

function renderSources() {
  return `<dl class="facts source-facts">
    <dt>Innehållsversion</dt><dd>${contentVersion}</dd>
    <dt>Kontrollerat rättsläge</dt><dd>${lawCheckedOn}</dd>
    <dt>Brås kodutgåva</dt><dd>${link(`Version ${codeEdition.version} (${codeEdition.publishedOn})`, codeEdition.sourceUrl)} · kontrollerad ${esc(codeEdition.checkedOn)}</dd>
    <dt>Granskningsstatus</dt><dd>Källkontrollerat med AI för angivna övningsvarianter. Oberoende juridisk granskning återstår.</dd>
  </dl>
  <h3>Förhör och rättigheter</h3><p class="muted">Rättighetsmodul ${rightsModuleVersion} · kontrollerad för ${rightsCheckedOn}</p><ul class="sources">${result.rights.sources.map(source => `<li>
    ${link(source.title, source.url)}<span>${esc(Array.isArray(source.sections) ? source.sections.join(' · ') : source.sections)} · ${esc(source.checkedOn)}</span>
  </li>`).join('')}</ul>
  ${result.suspicions.map((item, index) => {
    const entry = codeOf(exercise.suspicions[index].codeHint);
    if (!item.template) return `<h3>Misstanke ${index + 1}</h3><p class="muted">Manusmall och rättslig variant behöver kontrolleras.</p>
      ${entry ? `<p>${link(`Brås kodbok · kod ${entry.code}`, codeEdition.pdfUrl + '#page=' + (entry.page + 2))}</p>` : ''}`;
    const template = item.template;
    return `<h3>Misstanke ${index + 1} · ${esc(item.title)}</h3>
      <p class="muted">${esc(template.citation)} · Mallversion ${esc(template.version)} · Gärningsdagar ${esc(template.validFrom)}–${esc(template.validThrough)}</p>
      ${item.code.status === 'selected' ? `<p>${link(`Brås kodbok · kod ${item.code.selected.code}`, codeEdition.pdfUrl + '#page=' + (item.code.selected.page + 2))}</p>` : ''}
      <ul class="sources">${template.sources.map(source => `<li>${link(source.label, source.url)}
        <span>${esc(source.provision)} · ${esc(source.checkedOn)} · Lydelse/ikraftträdande ${esc(source.effectiveFrom)}</span><p>${esc(source.scope)}</p></li>`).join('')}</ul>`;
  }).join('')}`;
}

function renderNotices() {
  return `${renderIssues(result.suspicionIssues)}
    ${result.suspicions.map((item, index) => {
    const pending = item.checks.filter(row => row.status !== 'described');
    const draft = pending.length > 0 || result.suspicionIssues.length > 0;
    const title = result.suspicions.length > 1 ? `${index + 1}. ${item.title}` : item.title;
    return `<article class="notice-card" aria-labelledby="notice-${index}">
      <header class="notice-card-header"><div><h3 id="notice-${index}">${esc(title)}</h3>${item.citation ? `<p>${esc(item.citation)}</p>` : ''}</div>
        ${draft ? '<span class="tag">Utkast</span>' : ''}</header>
      <p class="notice-text">${esc(item.spoken)}</p>
      ${pending.length ? `<p class="muted notice-pending">Att kontrollera: ${esc(pending.map(row => row.label.toLocaleLowerCase('sv-SE')).join(', '))}.</p>` : ''}
      <div class="result-actions notice-actions">
        ${draft ? button('Visa rekvisit och kontroller', 'tab', 'secondary', 'data-tab="checks"') :
        button(icon('copy') + ' Kopiera delgivning', 'copy-suspicion', 'primary', `data-index="${index}" aria-label="Kopiera delgivning${result.suspicions.length > 1 ? ` för misstanke ${index + 1}` : ''}"`)}
      </div>
    </article>`;
  }).join('')}`;
}

function renderRights() {
  const guides = result.rights.facilitator;
  if (result.blocked) return `${renderIssues()}${button('Ändra förhörsuppgifter', 'edit-rights', 'secondary')}`;
  return `
    ${renderIssues()}
    <div class="spoken">
      ${result.sections.filter(section => section.lines.length).map(section => `<h3>${esc(section.title)}</h3>
      ${section.lines.map(line => `<p>${esc(line)}</p>`).join('')}`).join('')}
    </div>
    <div class="result-actions notice-actions">
      ${button(icon('copy') + ' Kopiera hela rättighetsmanuset', 'copy-all', 'secondary')}
      ${button('Ändra förhörsuppgifter', 'edit-rights', 'quiet')}
    </div>
    ${result.rights.writtenInformation.length ? advanced('written', 'Skriftlig rättighetsinformation', `
      ${result.rights.writtenInformation.map(line => `<p>${esc(line)}</p>`).join('')}
      <div>${button('Kopiera skriftlig information', 'copy-written', 'secondary')}</div>`) : ''}
    ${guides.length ? advanced('guides', 'Till övningsledaren', `<ul>${guides.map(line => `<li>${esc(line)}</li>`).join('')}</ul>`) : ''}
  `;
}

function renderResult() {
  const views: [Tab, string, () => string][] = [
    ['notice', 'Delgivning', renderNotices], ['checks', 'Rekvisit och kontroller', renderChecks],
    ['rights', 'Rättighetsmanus', renderRights], ['sources', 'Lagrum och källor', renderSources],
  ];
  return panel('result', 'Ditt övningsresultat', `
    <nav class="tabs" aria-label="Resultatvyer">${views.map(([id, label]) => button(label, 'tab', tab === id ? 'selected-tab' : '', `data-tab="${id}" aria-pressed="${tab === id}"`)).join('')}</nav>
    <div class="result-body">${(views.find(([id]) => id === tab)?.[2] ?? renderNotices)()}</div>
    <div class="flow-actions result-actions">
      ${button('Ändra uppgifter', 'edit', 'secondary')}${button('Nytt övningsfall', 'new', 'secondary')}
    </div>
  `);
}

function renderCatalogRows() {
  const entries = searchCodes(catalogQuery).filter(entry => {
    const has = entry.variants.some(activeTemplate);
    return (!catalogLaw || catalogLaw === entry.law) && (catalogFilter === 'all' || (catalogFilter === 'with' ? has : !has));
  });
  return `<p class="sub-label">${entries.length} kodposter${entries.length > catalogLimit ? ` · visar ${catalogLimit}` : ''}</p>
    <ul class="catalog-list">${entries.slice(0, catalogLimit).map(entry => {
      const variants = entry.variants.map(activeTemplate).filter(item => item !== undefined);
      return `<li><div class="catalog-heading"><span class="code-number">${esc(entry.code)}</span><div>
        <strong>${esc(entry.officialTitle)}</strong><small>${esc(laws[entry.law].name)} · ${link('Brås kodbok', codeEdition.pdfUrl + '#page=' + (entry.page + 2))}</small></div></div>
        <dl class="facts"><dt>Juridisk rubricering</dt><dd>${esc(entry.rubrications.join(' · ') || 'Koppling behöver kontrolleras')}</dd>
        <dt>Lagrum</dt><dd>${esc(entry.references.join(' · ') || 'Koppling behöver kontrolleras')}</dd>
        <dt>Formulär, rekvisit, manus</dt><dd>${esc(variants.map(shortTemplateTitle).join(' · ') || 'Manuellt utkast · färdig mall återstår')}</dd>
        <dt>Granskning</dt><dd>${variants.length ? 'Källkontrollerad delvariant · juridisk granskning återstår' : 'Sökbar kodpost · juridiska varianter återstår'}</dd></dl>
      </li>`;
    }).join('')}</ul>
    ${entries.length > catalogLimit ? button('Visa fler kodposter', 'more-codes', 'secondary') : ''}
    ${entries.length === 0 ? '<p>Inga kodposter matchar filtren.</p>' : ''}`;
}

function renderCoverage() {
  return panel('coverage', 'Täckning i denna version', `
    <div class="coverage-stats">${getCoverage().map(law => `<div><strong>${law.templates}</strong><span>${esc(law.name)}</span><small>${law.withTemplate} av ${law.codes} kodposter har minst en övningsmall</small></div>`).join('')}</div>
    <p class="muted">En kodpost kan omfatta flera juridiska varianter. En kopplad mall täcker den variant som anges i formuläret.</p>
    <h3>Brås brottskoder · version ${esc(codeEdition.version)}</h3>
    <div class="grid">
      ${field('Sök kod, ord eller lagrum', 'query', catalogQuery, { group: 'catalog' })}
      ${field('Författning', 'law', catalogLaw, { group: 'catalog', choices: options(['', 'Alla tre författningar'], ['BrB', 'Brottsbalken'], ['NSL', 'Narkotikastrafflagen'], ['TBL', 'Trafikbrottslagen']) })}
      ${field('Manusmall', 'filter', catalogFilter, { group: 'catalog', choices: options(['all', 'Alla kodposter'], ['with', 'Minst en kopplad mall'], ['without', 'Mall återstår']) })}
    </div>
    <div id="catalog-rows">${renderCatalogRows()}</div>
  `, button('Till övningen', 'back-coverage', 'quiet'));
}

function refresh(moveFocus = false) {
  rememberDisclosures();
  const headings: Record<Screen, [string, string]> = {
    form: ['Bygg ett övningsfall', 'Välj ett brott och fyll i gärningen. Du får en delgivning på högst två meningar per misstanke.'],
    result: ['Din delgivning', 'Läs upp texten för övningspersonen eller kontrollera vad som behöver kompletteras.'],
    coverage: ['Brott och övningsmallar', 'Se vilka brottskoder som är sökbara och vilka varianter som har manusstöd.'],
  };
  const [title, intro] = headings[screen];
  const stale = dayInSweden() > lawCheckedOn;
  app.innerHTML = `${header()}<main id="main" class="shell">
    <div class="hero case-intro">
      <h1 tabindex="-1">${title}</h1><p>${intro}</p>
      ${screen === 'form' ? `<p class="exercise-badge">${icon('info')} Använd påhittade uppgifter</p>` : ''}
      <p class="hero-date">Rättsläge ${lawCheckedOn}${stale ? ' · Fryst övningsversion. En nyare lydelse kan gälla.' : ''}</p>
    </div>
    <div class="layout single-flow"><div class="main-flow">${screen === 'form' ? renderForm() : screen === 'result' ? renderResult() : renderCoverage()}</div></div>
    <details class="install-help"><summary>Lägg till på hemskärmen</summary><p>Öppna den publicerade appen i Safari på iPhone eller i en webbläsare med appstöd på Android. Välj Lägg till på hemskärmen i delningsmenyn på iPhone eller Installera app i webbläsarens meny på Android.</p></details>
    <footer><span>Misstankeövning v${contentVersion} · Rättsläge ${lawCheckedOn}</span><span id="offline-state">${offlineReady ? 'Appfiler hämtade för offlinebruk' : !navigator.onLine ? 'Ingen nätanslutning' : 'Övningsfallet stannar på enheten'}</span></footer>
  </main>`;
  applyTheme();
  if (moveFocus) {
    document.querySelector('h1')?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }
}

function announce(message: string) {
  clearTimeout(toastTimer);
  toast.textContent = message;
  toast.hidden = false;
  toastTimer = setTimeout(() => { toast.hidden = true; }, 3000);
}

async function copyText(value: string) {
  try {
    await navigator.clipboard.writeText(value);
    announce('Kopierat');
  } catch {
    const box = document.createElement('textarea');
    box.value = value;
    box.setAttribute('aria-label', 'Text att kopiera');
    box.className = 'copy-fallback';
    document.querySelector('.result-body')?.append(box);
    box.focus();
    box.select();
    if (document.execCommand('copy')) {
      box.remove();
      announce('Kopierat');
    } else {
      announce('Texten är markerad. Kopiera med enhetens kopieringsfunktion.');
    }
  }
}

function getSuspicion(node: HTMLElement) {
  return exercise.suspicions.find(item => item.id === node.closest<HTMLElement>('[data-suspicion]')?.dataset.suspicion);
}

function show(next: Screen) {
  screen = next;
  refresh(true);
}

function repaintField(control: HTMLElement) {
  const suspicionId = getSuspicion(control)?.id;
  const { group, name } = control.dataset;
  refresh();
  const scope = suspicionId ? document.querySelector(`[data-suspicion="${suspicionId}"]`) : app;
  const focused = Array.from(scope?.querySelectorAll<HTMLElement>('[data-group]') ?? []).find(item =>
    item.dataset.group === group && item.dataset.name === name &&
    (!(item instanceof HTMLInputElement) || item.type !== 'radio' || item.checked));
  focused?.focus({ preventScroll: true });
}

function useCatalogFilters() {
  const container = document.getElementById('catalog-rows');
  if (container) container.innerHTML = renderCatalogRows();
}

function setSelection(suspicion: Suspicion, templateId: string, codeHint: string) {
  suspicion.templateId = templateId;
  suspicion.codeHint = codeHint;
  suspicion.fields = {};
  suspicion.coding = {};
  suspicion.manualTitle = '';
  suspicion.manualAct = '';
  refresh();
  const scope = document.querySelector(`[data-suspicion="${suspicion.id}"]`);
  const target = scope?.querySelector<HTMLElement>(templateId ? '.panel-header h2' : '[data-group="picker"]');
  target?.focus({ preventScroll: true });
  target?.scrollIntoView({ block: 'center', behavior: narrow.matches ? 'instant' : 'smooth' });
}

async function updatePage(control: HTMLButtonElement) {
  if (updating) return;
  updating = true;
  control.disabled = true;
  control.setAttribute('aria-busy', 'true');
  control.querySelector('span')!.textContent = 'Uppdaterar…';
  try {
    await reloadApp(saveForReload);
  } catch {
    updating = false;
    const active = app.querySelector<HTMLButtonElement>('.refresh-button');
    if (active) {
      active.disabled = false;
      active.removeAttribute('aria-busy');
      active.querySelector('span')!.textContent = 'Uppdatera';
    }
    announce('Uppdateringen kunde inte göras med uppgifterna kvar.');
  }
}

app.addEventListener('click', event => {
  const node = (event.target as HTMLElement).closest<HTMLElement>('[data-action]');
  if (!node) return;
  const suspicion = getSuspicion(node);
  switch (node.dataset.action) {
    case 'theme':
      chosenTheme = currentTheme() === 'dark' ? 'light' : 'dark';
      try { localStorage.setItem(themeKey, chosenTheme); } catch { /* Valet gäller under besöket. */ }
      applyTheme();
      break;
    case 'refresh-page':
      if (node instanceof HTMLButtonElement) void updatePage(node);
      break;
    case 'home':
    case 'edit':
      if (screen !== 'form') show('form');
      break;
    case 'edit-rights': {
      openDisclosures.add('person');
      show('form');
      const summary = app.querySelector<HTMLElement>('[data-disclosure="person"] summary');
      summary?.focus();
      break;
    }
    case 'coverage':
      if (screen !== 'coverage') { returnScreen = screen; show('coverage'); }
      break;
    case 'back-coverage':
      show(returnScreen);
      break;
    case 'generate':
      result = generateExercise(exercise);
      tab = 'notice';
      show('result');
      break;
    case 'new':
      exercise = newExercise();
      exercise.interviewDate = rightsCheckedOn;
      custodyByMode.clear();
      show('form');
      openDisclosures.clear();
      for (const details of app.querySelectorAll<HTMLDetailsElement>('details[data-disclosure]')) details.open = false;
      announce('Nytt övningsfall');
      break;
    case 'tab':
      tab = node.dataset.tab as Tab;
      refresh();
      app.querySelector<HTMLElement>(`.tabs [data-tab="${tab}"]`)?.focus();
      break;
    case 'copy-all':
      void copyText((result.incomplete || result.codeUnclear ? result.status + '\n\n' : '') + result.fullText);
      break;
    case 'copy-written':
      void copyText(result.rights.writtenInformation.join('\n\n'));
      break;
    case 'copy-suspicion': {
      const item = result.suspicions[Number(node.dataset.index)];
      if (item) void copyText(item.spoken);
      break;
    }
    case 'more-codes':
      catalogLimit += 40;
      useCatalogFilters();
      break;
    case 'add-suspicion': {
      const added = newSuspicion();
      exercise.suspicions.push(added);
      refresh();
      app.querySelector<HTMLElement>(`[data-suspicion="${added.id}"] [data-group="picker"]`)?.focus();
      break;
    }
    case 'remove-suspicion':
      if (suspicion && exercise.suspicions.length > 1) {
        exercise.suspicions = exercise.suspicions.filter(item => item !== suspicion);
        refresh();
        app.querySelector<HTMLElement>('[data-action="add-suspicion"]')?.focus();
      }
      break;
    case 'change-suspicion':
      if (suspicion) setSelection(suspicion, '', '');
      break;
    case 'choose-template':
      if (suspicion && node.dataset.template) setSelection(suspicion, node.dataset.template, suspicion.codeHint);
      break;
    case 'choose-code': {
      const entry = codeOf(node.dataset.code ?? '');
      if (suspicion && entry) setSelection(suspicion, 'manual', entry.code);
      break;
    }
  }
});

app.addEventListener('input', event => {
  const control = event.target as HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;
  const { group, name } = control.dataset;
  const value = control.value;
  const suspicion = getSuspicion(control);
  if (!name) return;
  switch (group) {
    case 'exercise':
      if (name === 'name' || name === 'interviewDate') exercise[name] = value;
      break;
    case 'rights':
      if (name === 'mode' && value !== exercise.rights.mode) {
        custodyByMode.set(exercise.rights.mode, Object.fromEntries(custodyFields.map(key => [key, exercise.rights[key]])));
        for (const key of custodyFields) exercise.rights[key] = custodyByMode.get(value)?.[key];
      }
      Object.assign(exercise.rights, { [name]: value });
      break;
    case 'time':
      if (suspicion) Object.assign(suspicion.time, { [name]: control instanceof HTMLInputElement && control.type === 'checkbox' ? control.checked : value });
      break;
    case 'suspicion':
      if (suspicion && (name === 'town' || name === 'location' || name === 'manualTitle' || name === 'manualAct')) suspicion[name] = value;
      break;
    case 'template':
      if (suspicion) suspicion.fields[name] = value;
      break;
    case 'coding':
      if (suspicion) suspicion.coding[name] = value;
      break;
    case 'search': {
      const suggestions = control.closest('[data-suspicion]')?.querySelector('.suggestions');
      if (suggestions) suggestions.innerHTML = renderSuggestions(value);
      break;
    }
    case 'catalog':
      if (name === 'query') catalogQuery = value;
      if (name === 'law') catalogLaw = value;
      if (name === 'filter') catalogFilter = value;
      catalogLimit = 40;
      useCatalogFilters();
      break;
  }
});

app.addEventListener('change', event => {
  const control = event.target as HTMLInputElement | HTMLSelectElement;
  const { group, name } = control.dataset;
  if (group === 'picker' && control.value) {
    const suspicion = getSuspicion(control);
    if (suspicion) setSelection(suspicion, control.value, '');
  } else if (group === 'reuse' && control.value) {
    const source = exercise.suspicions.find(item => item.id === control.value);
    const target = getSuspicion(control);
    if (source && target) {
      target.time = { ...source.time };
      target.location = source.location;
      target.town = source.town;
      repaintField(control);
      announce('Tid och plats kopierade till misstanken');
    }
  } else if (group === 'coding' || (group === 'rights' && (name === 'mode' || name === 'age')) || (group === 'time' && name === 'kind')) {
    repaintField(control);
  }
});

themeQuery.addEventListener('change', () => { if (!chosenTheme) applyTheme(); });
const restored = restoreAfterReload();
refresh();
if (restored) announce('Sidan uppdaterad. Övningsfallet finns kvar.');

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  const sw = new URL('./sw.js', document.baseURI);
  navigator.serviceWorker.register(sw).then(async () => {
    await navigator.serviceWorker.ready;
    offlineReady = true;
    const label = document.getElementById('offline-state');
    if (label) label.textContent = 'Appfiler hämtade för offlinebruk';
  }).catch(() => {
    const label = document.getElementById('offline-state');
    if (label) label.textContent = 'Offlinecache kunde inte startas';
  });
}
