import './style.css';
import { codeEdition, codes, codingQuestions, searchCodes } from './codes.ts';
import { generateExercise, getCoverage, inspectSuspicion } from './generate.ts';
import type { CheckStatus } from './generate.ts';
import { contentVersion, lawCheckedOn, laws, modes, newExercise, newSuspicion } from './model.ts';
import type { Suspicion } from './model.ts';
import { rightsCheckedOn, rightsModuleVersion } from './rights.ts';
import { templates } from './templates.ts';
import type { TemplateField } from './templates.ts';

const app = document.querySelector<HTMLElement>('#app')!;
const toast = document.querySelector<HTMLElement>('#toast')!;
const narrow = matchMedia('(max-width: 760px)');
const themeQuery = matchMedia('(prefers-color-scheme: dark)');

type Screen = 'form' | 'review' | 'result' | 'coverage';
type Tab = 'manus' | 'checks' | 'sources';
let screen: Screen = 'form';
let returnScreen: Screen = 'form';
let tab: Tab = 'manus';
let exercise = newExercise();
const custodyFields = ['custodyTime', 'interviewTime', 'custodyOffence', 'custodyGrounds', 'custodyCircumstances'] as const;
const custodyByMode = new Map<string, Partial<typeof exercise.rights>>();
let result = generateExercise(exercise);
let manualManus: string | null = null;
let editing = false;
let catalogQuery = '';
let catalogLaw = '';
let catalogFilter = 'all';
let catalogLimit = 40;
let toastTimer: ReturnType<typeof setTimeout>;
let offlineReady = false;
let theme = themeQuery.matches ? 'dark' : 'light';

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

const icons: Record<string, string> = {
  logo: '<path d="M5 5.5h8l6 5.5v7.5h-7L5 22v-3.5H3V7.5a2 2 0 0 1 2-2Z"/><path d="M7 10h5m-5 4h8"/>',
  moon: '<path d="M20 15a8.6 8.6 0 0 1-11-11 8.6 8.6 0 1 0 11 11Z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  form: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 8h8m-8 4h8m-8 4h5"/>',
  search: '<circle cx="10.5" cy="10.5" r="5.5"/><path d="m15 15 4 4"/>',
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

function header() {
  const themeLabel = theme === 'dark' ? 'Byt till ljust tema' : 'Byt till mörkt tema';
  return `<header class="masthead">
    <div class="mast-inner">
      <button class="brand" type="button" data-action="home">
        <span class="brand-mark">${icon('logo')}</span><span>Misstankeövning<small>Övningsapp för polisstudenter</small></span>
      </button>
      <div class="mast-actions">
        <button class="mast-link" type="button" data-action="coverage" ${screen === 'coverage' ? 'aria-current="page"' : ''}>${icon('book')} <span>Täckning</span></button>
        <button class="theme-button" type="button" data-action="theme" aria-label="${themeLabel}" title="${themeLabel}">${icon(theme === 'dark' ? 'sun' : 'moon')}</button>
      </div>
    </div>
  </header>`;
}

function steps() {
  const labels = [['form', 'Övningsuppgifter'], ['review', 'Granska'], ['result', 'Manus']] as const;
  const current = labels.findIndex(([id]) => id === screen);
  return `<ol class="steps" aria-label="Övningsflöde">${labels.map(([id, label], index) =>
    `<li ${id === screen ? 'aria-current="step"' : ''} class="${index < current ? 'passed' : ''}"><span class="step-index">${index + 1}</span>${index < current ? `<button type="button" data-action="${id === 'form' ? 'edit' : 'review'}">${label}</button>` : `<span>${label}</span>`}</li>`
  ).join('')}</ol>`;
}

function sidePanel() {

  return `<aside class="sidebar">
    <div class="side-focus">
      <span class="side-symbol">${icon('form')}</span>
      <h2>Från uppgift<br>till talmanus</h2>
      <p>Välj brott och fyll i vad övningsfallet påstår. Granska sedan misstanken och rättigheterna innan du läser högt.</p>
      <div class="side-meta">
        <div><span>Rättsläge kontrollerat</span><strong>${lawCheckedOn}</strong></div>
        <div><span>Brås kodutgåva</span><strong>${esc(codeEdition.version)}</strong></div>
        <div><span>Innehållsversion</span><strong>${contentVersion}</strong></div>
      </div>
    </div>
    <div class="privacy"><span class="privacy-dot"></span><span><strong>Lokal övning</strong><small>Uppgifterna sparas inte när sidan laddas om.</small></span></div>
  </aside>`;
}

function renderPersonal() {
  const rights = exercise.rights;
  const lang = rights.language ?? '';
  const ageChoices = options(['unspecified', 'Inte angivet'], ['adult', '18 år eller äldre'], ['15-17', '15–17 år'], ['under-15', 'Under 15 år']);
  const modeChoices = modes.map(mode => `<label class="mode ${rights.mode === mode.value ? 'chosen' : ''}">
    <input type="radio" name="interview-mode" data-group="rights" data-name="mode" value="${mode.value}" ${rights.mode === mode.value ? 'checked' : ''}>
    <span><strong>${mode.label}</strong><small>${mode.help}</small></span>
  </label>`).join('');
  const ageNote = rights.age === 'adult' ? '' : `<p class="notice">${rights.age === 'unspecified' ? 'Ange åldersgrupp för att få ett rättighetsmanus.' : 'Den här åldersgruppen kräver ett separat ungdomsflöde. Källstödet finns kvar i granskningen.'}</p>`;
  const inCustody = rights.mode !== 'ordinary';
  return panel('person', 'Person och förhör', `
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

function quickPick() {
  return `<div class="quick-picks">${templates.map(template => button(esc(shortTemplateTitle(template)), 'choose-template', 'chip', `data-template="${template.id}"`)).join('')}</div>`;
}

function shortTemplateTitle(template: (typeof templates)[number]) {
  const siblings = templates.filter(item => item.title === template.title);
  return siblings.length > 1 ? `${template.title} · ${template.actForm}` : template.title;
}

function renderSuggestions(query: string) {
  if (!query.trim()) return `<p class="sub-label">Tillgängliga övningsmallar</p>${quickPick()}`;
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
    ${field('Gärningstidens precision', 'kind', time.kind, { group: 'time', choices: options(['exact', 'Datum eller datum och klockslag'], ['about', 'Cirka'], ['interval', 'Tidsintervall'], ['unknown', 'Okänd tidpunkt']) })}
    ${time.kind === 'unknown' ? '<p class="notice compact">Gärningstiden anges som okänd i utkastet. Den tillämpliga lydelsen behöver kontrolleras separat.</p>' : ''}
    ${time.kind !== 'unknown' ? field(time.kind === 'interval' ? 'Startdatum' : 'Gärningsdatum', 'startDate', time.startDate, { group: 'time', type: 'date' }) : ''}
    ${time.kind !== 'unknown' ? field(time.kind === 'interval' ? 'Starttid (om känd)' : 'Klockslag (om känt)', 'startTime', time.startTime, { group: 'time', type: 'time' }) : ''}
    ${time.kind === 'interval' ? field('Slutdatum (tomt om samma dag)', 'endDate', time.endDate, { group: 'time', type: 'date' }) : ''}
    ${time.kind === 'interval' ? field('Sluttid (om känd)', 'endTime', time.endTime, { group: 'time', type: 'time' }) : ''}
    ${time.kind === 'interval' ? `<div class="checkboxes">${[['approxStart', 'Cirka vid start'], ['approxEnd', 'Cirka vid slut']].map(([key, label]) => `<label><input type="checkbox" data-group="time" data-name="${key}" ${time[key as 'approxStart' | 'approxEnd'] ? 'checked' : ''}>${label}</label>`).join('')}</div>` : ''}
    ${field('Ort', 'town', suspicion.town, { group: 'suspicion', placeholder: 'Exempel: Gävle' })}
    ${field('Plats', 'location', suspicion.location, { group: 'suspicion', placeholder: 'Exempel: gångvägen vid Stationsparken' })}
  </div>`;
}

function renderCoding(suspicion: Suspicion) {
  const template = activeTemplate(suspicion.templateId);
  const entry = codeOf(suspicion.codeHint);
  const code = inspectSuspicion(suspicion).code;
  const selected = code.status === 'selected' ? code.selected : undefined;
  const questions = template ? codingQuestions(template.id, suspicion.coding) : [];
  return `<details class="coding" ${entry || questions.length ? 'open' : ''}>
    <summary>Kodningsuppgifter <span>${selected ? esc(selected.code) : 'Kod ej fastställd'}</span></summary>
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
  return `<div data-suspicion="${suspicion.id}">${panel('sus-' + suspicion.id, `Misstanke ${index + 1}`, `
    ${!hasSelection ? `
      ${field('Sök kod, brott eller lagrum', 'query', '', { group: 'search', placeholder: 'Exempel: misshandel, 3 kap. 5 §, 0303' })}
      <div class="suggestions" aria-live="polite">${renderSuggestions('')}</div>
      ${button('Annat brott · manuellt utkast', 'choose-manual', 'quiet manual-pick')}
    ` : `
      <div class="selection"><span>${template ? 'Vald övningsmall' : 'Manuellt utkast'}</span>
        ${button('Byt brott', 'change-suspicion', 'quiet')}
        <strong>${esc(template ? shortTemplateTitle(template) : entry?.officialTitle ?? 'Gärningsbeskrivning för kontroll')}</strong>
        <small>${esc(template?.citation ?? entry?.references.join(' · ') ?? '')}</small>
      </div>
      ${!template && choices.length ? `<p class="sub-label">Välj juridisk variant utifrån övningsfallet</p><div class="quick-picks">
        ${choices.map(choice => button(esc(shortTemplateTitle(choice)), 'choose-template', 'chip', `data-template="${choice.id}"`)).join('')}
      </div>` : ''}
      ${template ? `<dl class="variant">
        <div><dt>Grad</dt><dd>${esc(template.grade)}</dd></div><div><dt>Brottsform</dt><dd>${esc(template.stage)}</dd></div>
        <div><dt>Gärningsform</dt><dd>${esc(template.actForm)}</dd></div><div><dt>Medverkan</dt><dd>${esc(template.participation)}</dd></div>
      </dl>` : ''}
      ${renderTime(suspicion)}
      ${exercise.suspicions.length > 1 ? `<div class="reuse">${field('Hämta tid och plats från annan misstanke', 'reuse', '', {
        group: 'reuse', choices: options(['', 'Välj misstanke'], ...exercise.suspicions.flatMap((item, position): [string, string][] => item.id === suspicion.id ? [] : [[item.id, `Misstanke ${position + 1}`]])),
      })}</div>` : ''}
      <h3>Påstådd gärning</h3>
      ${template ? `<p class="muted field-intro">${esc(template.scope)}</p><div class="grid template-fields">
        ${template.fields.map(item => featureField(item, suspicion.fields[item.id])).join('')}
      </div>` : `
        <p class="notice">Rubricering, lagrum och rekvisit för den här varianten behöver kontrolleras innan ett komplett manus kan skapas.</p>
        <div class="grid">${field('Preliminär rubricering', 'manualTitle', suspicion.manualTitle, { group: 'suspicion' })}
        ${field('Påstådd gärning i egna ord', 'manualAct', suspicion.manualAct, { group: 'suspicion', type: 'textarea', help: 'Beskriv vad personen påstås ha gjort, mot vem eller vad och på vilket sätt.' })}</div>
      `}
      ${renderCoding(suspicion)}
    `}
  `, remove)}</div>`;
}

function renderForm() {
  return `${renderPersonal()}
    ${exercise.suspicions.map(renderSuspicion).join('')}
    <div class="flow-actions">
      ${button(icon('plus') + ' Lägg till misstanke', 'add-suspicion', 'secondary')}
      ${button('Granska övningsfallet', 'review', 'primary')}
    </div>`;
}

function renderIssues() {
  const issues = [...new Set(result.issues)];
  return issues.length ? `<div class="notice"><strong>Komplettera övningsfallet</strong><ul class="issues">${issues.map(issue => `<li>${esc(issue)}</li>`).join('')}</ul></div>` : '';
}

function renderChecks() {
  return `${renderIssues()}${result.suspicions.map((item, index) => {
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

function renderReview() {
  return panel('review', 'Granska underlaget', `
    <div class="review-heading"><div><strong>${esc(exercise.name || 'Påhittat namn saknas')}</strong><p>${modes.find(item => item.value === exercise.rights.mode)?.label ?? ''}</p></div>
      <span class="tag">${esc(result.status)}</span>
    </div>
    <p class="muted">Kontrollera tid, plats och påståenden för varje misstanke innan du genererar.</p>
    ${renderChecks()}
    <details class="coding"><summary>Rätts- och källstöd</summary><div class="coding-inner">${renderSources()}</div></details>
    <div class="flow-actions">
      ${button('Ändra uppgifter', 'edit', 'secondary')}
      ${button('Generera', 'generate', 'primary')}
    </div>
  `);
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

function manuscript() {
  const guides = result.rights.facilitator;
  if (result.blocked) return `${renderIssues()}<p>Fortsätt under Rekvisit och kompletteringar eller Lagrum och källor.</p>
    <details class="coding"><summary>Misstanken som arbetsutkast</summary><div class="coding-inner manual-text">${esc(result.suspicionText)}</div></details>`;
  return `
    ${result.incomplete ? '<p class="notice">Utkast för komplettering. Hakparenteser och anmärkningar markerar uppgifter som behöver kontrolleras.</p>' : ''}
    ${result.codeUnclear ? '<p class="notice compact">Minst en brottskod är ännu ej fastställd. Se kodstatus per misstanke under Rekvisit och kompletteringar.</p>' : ''}
    ${editing ? `<label class="field"><span>Redigera talmanuset</span><textarea class="manus-edit" data-group="manus" data-name="text" rows="14">${esc(manualManus ?? result.fullText)}</textarea></label>`
      : manualManus !== null ? `<div class="spoken manual-text">${esc(manualManus)}</div>` : `
      <div class="spoken"><span class="speech-label">Läs högt</span>
      ${result.sections.filter(section => section.lines.length).map(section => `<h3>${esc(section.title)}</h3>
      ${section.lines.map(line => `<p>${esc(line)}</p>`).join('')}`).join('')}</div>`}
    ${result.rights.writtenInformation.length ? `<details class="coding"><summary>Skriftlig rättighetsinformation för övningsfallet</summary><div class="coding-inner">
      ${result.rights.writtenInformation.map(line => `<p>${esc(line)}</p>`).join('')}
      <div>${button('Kopiera skriftlig information', 'copy-written', 'secondary')}</div>
    </div></details>` : ''}
    ${guides.length ? `<div class="facilitator"><h3>Till övningsledaren</h3><ul>${guides.map(line => `<li>${esc(line)}</li>`).join('')}</ul></div>` : ''}
  `;
}

function renderResult() {
  const labels: [Tab, string][] = [['manus', 'Manus'], ['checks', 'Rekvisit och kompletteringar'], ['sources', 'Lagrum och källor']];
  return panel('result', 'Ditt övningsresultat', `
    <div class="tabs" aria-label="Resultatvyer">${labels.map(([id, label]) => button(label, 'tab', tab === id ? 'selected-tab' : '', `data-tab="${id}" aria-pressed="${tab === id}"`)).join('')}</div>
    ${manualManus !== null ? '<p class="notice manual-flag">Manuellt ändrat. Generatorns kontroll gäller den ursprungliga texten.</p>' : ''}
    <div class="result-body">${tab === 'checks' ? renderChecks() : tab === 'sources' ? renderSources() : manuscript()}</div>
    <div class="flow-actions result-actions">
      ${!result.blocked ? button(icon('copy') + ' Kopiera manus', 'copy-all', 'primary') : ''}
      ${!result.blocked ? button('Kopiera endast misstanken', 'copy-suspicion', 'secondary') : ''}
      ${!result.blocked ? button(editing ? 'Visa redigerat manus' : 'Redigera manus', 'edit-manus', 'secondary') : ''}
      ${manualManus !== null ? button('Återgenerera från formuläret', 'generate', 'secondary') : ''}
      ${button('Ändra uppgifter', 'edit', 'secondary')}${button('Nytt övningsfall', 'new', 'secondary')}
    </div>
    ${!result.blocked ? '<p class="muted copy-help">Kopiera endast misstanken hämtar misstanketexten från formuläret.</p>' : ''}
  `, `<span class="tag">${esc(result.status)}</span>`);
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
  document.documentElement.dataset.theme = theme;
  const headings: Record<Screen, [string, string]> = {
    form: ['Bygg ett övningsfall', 'Fyll i vem förhöret gäller och vad varje misstanke bygger på.'],
    review: ['Granska övningsfallet', 'Gå igenom vad som är beskrivet och vad som behöver kompletteras.'],
    result: ['Öva på underrättelsen', 'Läs talmanuset och använd källstödet när du granskar övningen.'],
    coverage: ['Brott och övningsmallar', 'Se vilka brottskoder som är sökbara och vilka varianter som har manusstöd.'],
  };
  const [title, intro] = headings[screen];
  const stale = dayInSweden() > lawCheckedOn;
  app.innerHTML = `${header()}<main id="main" class="shell">
    <div class="hero"><span class="exercise-badge">${icon('info')} Övningsfall – använd påhittade uppgifter</span>
      <h1 tabindex="-1">${title}</h1><p>${intro}</p>
      <p class="hero-date">Rättsläge ${lawCheckedOn}${stale ? ' · Fryst övningsversion. En nyare lydelse kan gälla.' : ''}</p>
    </div>
    ${screen !== 'coverage' ? steps() : ''}
    <div class="layout"><div class="main-flow">${screen === 'form' ? renderForm() : screen === 'review' ? renderReview() : screen === 'result' ? renderResult() : renderCoverage()}</div>${sidePanel()}</div>
    <details class="install-help"><summary>Lägg till på hemskärmen</summary><p>Öppna den publicerade appen i Safari på iPhone eller i en webbläsare med appstöd på Android. Välj Lägg till på hemskärmen i delningsmenyn på iPhone eller Installera app i webbläsarens meny på Android.</p></details>
    <footer><span>Misstankeövning v${contentVersion} · Rättsläge ${lawCheckedOn}</span><span id="offline-state">${offlineReady ? 'Appfiler hämtade för offlinebruk' : !navigator.onLine ? 'Ingen nätanslutning' : 'Övningsfallet stannar på enheten'}</span></footer>
  </main>`;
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
  const target = scope?.querySelector<HTMLElement>(templateId ? '.panel-header h2' : '[data-group="search"]');
  target?.focus({ preventScroll: true });
  target?.scrollIntoView({ block: 'center', behavior: narrow.matches ? 'instant' : 'smooth' });
}

app.addEventListener('click', event => {
  const node = (event.target as HTMLElement).closest<HTMLElement>('[data-action]');
  if (!node) return;
  const suspicion = getSuspicion(node);
  switch (node.dataset.action) {
    case 'theme':
      theme = theme === 'dark' ? 'light' : 'dark';
      refresh();
      app.querySelector<HTMLElement>('.theme-button')?.focus();
      break;
    case 'home':
    case 'edit':
      if (screen !== 'form') show('form');
      break;
    case 'coverage':
      if (screen !== 'coverage') { returnScreen = screen; show('coverage'); }
      break;
    case 'back-coverage':
      show(returnScreen);
      break;
    case 'review':
      result = generateExercise(exercise);
      show('review');
      break;
    case 'generate':
      result = generateExercise(exercise);
      manualManus = null;
      editing = false;
      tab = 'manus';
      show('result');
      break;
    case 'new':
      exercise = newExercise();
      exercise.interviewDate = rightsCheckedOn;
      custodyByMode.clear();
      manualManus = null;
      editing = false;
      show('form');
      announce('Nytt övningsfall');
      break;
    case 'tab':
      tab = node.dataset.tab as Tab;
      refresh();
      app.querySelector<HTMLElement>(`[data-tab="${tab}"]`)?.focus({ preventScroll: true });
      break;
    case 'edit-manus':
      editing = !editing;
      tab = 'manus';
      refresh();
      app.querySelector<HTMLElement>(editing ? '.manus-edit' : '[data-action="edit-manus"]')?.focus();
      break;
    case 'copy-all':
      void copyText(manualManus !== null ? 'Manuellt ändrat övningsmanus\n\n' + manualManus :
        (result.incomplete || result.codeUnclear ? result.status + '\n\n' : '') + result.fullText);
      break;
    case 'copy-written':
      void copyText(result.rights.writtenInformation.join('\n\n'));
      break;
    case 'copy-suspicion':
      void copyText(result.suspicionText);
      break;
    case 'more-codes':
      catalogLimit += 40;
      useCatalogFilters();
      break;
    case 'add-suspicion': {
      const added = newSuspicion();
      exercise.suspicions.push(added);
      refresh();
      app.querySelector<HTMLElement>(`[data-suspicion="${added.id}"] [data-group="search"]`)?.focus();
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
    case 'choose-manual':
      if (suspicion) setSelection(suspicion, 'manual', '');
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
    case 'manus': {
      const wasEditing = manualManus !== null;
      manualManus = value;
      if (!wasEditing) {
        const banner = document.createElement('p');
        banner.className = 'notice manual-flag';
        banner.textContent = 'Manuellt ändrat. Generatorns kontroll gäller den ursprungliga texten.';
        control.closest('.result-body')?.before(banner);
        const actions = document.querySelector('.result-actions');
        if (actions && !actions.querySelector('[data-action="generate"]')) actions.insertAdjacentHTML('beforeend', button('Återgenerera från formuläret', 'generate', 'secondary'));
      }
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
  if (group === 'reuse' && control.value) {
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

refresh();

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
