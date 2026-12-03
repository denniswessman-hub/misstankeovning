import { codes, resolveCode } from './codes.ts';
import { laws } from './model.ts';
import type { Exercise, OffenceTime, Suspicion } from './model.ts';
import { buildRights, rightsCheckedOn } from './rights.ts';
import { describeTemplate, noticeFragment, templates } from './templates.ts';
import type { OffenceTemplate } from './templates.ts';

export type CheckStatus = 'described' | 'missing' | 'contradiction' | 'legal-review';

interface CheckRow {
  label: string;
  help: string;
  status: CheckStatus;
  values: { label: string; value: string }[];
}

export interface SuspicionResult {
  title: string;
  template?: OffenceTemplate;
  citation: string;
  code: ReturnType<typeof resolveCode>;
  checks: CheckRow[];
  spoken: string;
}

export function validIsoDay(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const time = new Date(value + 'T00:00:00Z');
  return !Number.isNaN(time.valueOf()) && time.toISOString().slice(0, 10) === value;
}

function displayDate(value: string) {
  if (!validIsoDay(value)) return '';
  const [year, month, day] = value.split('-').map(Number);
  const months = ['januari', 'februari', 'mars', 'april', 'maj', 'juni', 'juli', 'augusti', 'september', 'oktober', 'november', 'december'];
  return `${day} ${months[month - 1]} ${year}`;
}

const validClock = (value: string) => /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value);
const unknownValue = (value: string) => /^(okänd(t|a)?|uppgift saknas|vet inte|ej angivet|[-–—])\.?$/i.test(value.trim());
const present = (value?: string) => {
  const fragment = noticeFragment(value);
  return Boolean(fragment && !unknownValue(fragment));
};
const plain = (value = '') => value.trim().replace(/\s+/g, ' ');
const sentence = (value: string) => value + '.';
const checkStatus = (value?: string) => present(value) ? 'described' : 'missing';

function dayAndTime(day: string, time: string) {
  const date = displayDate(day) || '[datum saknas]';
  return validClock(time) ? `den ${date} klockan ${time}` : `den ${date}`;
}

function describeTime(time: OffenceTime) {
  if (time.kind === 'unknown') return 'vid en tidpunkt som är okänd';
  const start = dayAndTime(time.startDate, time.startTime);
  if (time.kind === 'about') return `cirka ${start}`;
  if (time.kind !== 'interval') return start;
  const end = dayAndTime(time.endDate || time.startDate, time.endTime);
  return `mellan ${time.approxStart ? 'cirka ' : ''}${start} och ${time.approxEnd ? 'cirka ' : ''}${end}`;
}

function checkTime({ time }: Suspicion, template?: OffenceTemplate): CheckRow[] {
  const endDate = time.kind === 'interval' ? time.endDate || time.startDate : time.startDate;
  const hasDay = time.kind !== 'unknown' && validIsoDay(time.startDate) && validIsoDay(endDate);
  const intervalBackwards = time.kind === 'interval' && hasDay &&
    (endDate < time.startDate || (endDate === time.startDate && validClock(time.startTime) && validClock(time.endTime) && time.endTime < time.startTime));
  const rows: CheckRow[] = [{
    label: 'Gärningstid',
    help: intervalBackwards ? 'Kontrollera att intervallets slut ligger efter början.' :
      'Gärningstid anges separat för varje misstanke. Ett okänt klockslag kan utelämnas.',
    status: intervalBackwards ? 'contradiction' : hasDay || time.kind === 'unknown' ? 'described' : 'missing',
    values: [{ label: 'Tid i manuset', value: describeTime(time) }],
  }];
  if (!template) return rows;
  const fits = hasDay && !intervalBackwards && time.startDate >= template.validFrom && endDate <= template.validThrough;
  rows.push({
    label: 'Tillämplig lydelse på gärningsdagen',
    help: fits ? `Mallen täcker ${template.validFrom} till ${template.validThrough}.` :
      `Mallen har kontrollerats för ${template.validFrom} till ${template.validThrough}. Den angivna tiden måste rymmas där för att lydelsen ska kunna användas i ett manus.`,
    status: fits ? 'described' : 'legal-review',
    values: [],
  });
  return rows;
}

function checkFields(suspicion: Suspicion, template: OffenceTemplate): CheckRow[] {
  const fields = Object.fromEntries(template.fields.map(field => [field.id, field]));
  const fieldValues = (ids: string[]) => ids.map(id => ({
    label: fields[id]?.label ?? id,
    value: fields[id]?.options?.find(option => option.value === suspicion.fields[id])?.label ?? plain(suspicion.fields[id]),
  }));
  const rows: CheckRow[] = template.elements.map(element => ({
    label: element.label, help: element.help,
    status: (element.anyOf ? element.fieldIds.some(id => present(suspicion.fields[id])) :
      element.fieldIds.every(id => fields[id]?.required === false || present(suspicion.fields[id]))) ? 'described' : 'missing',
    values: fieldValues(element.fieldIds),
  }));
  const mapped = new Set(template.elements.flatMap(element => element.fieldIds));
  for (const field of template.fields.filter(field => field.required && !mapped.has(field.id))) {
    rows.push({ label: field.label, help: field.help, status: checkStatus(suspicion.fields[field.id]), values: fieldValues([field.id]) });
  }
  for (const check of template.review?.(suspicion.fields) ?? []) {
    rows.push({
      label: check.status === 'contradiction' ? 'Motstridiga uppgifter' : 'Särskild bedömning',
      help: check.message, status: check.status ?? 'legal-review',
      values: fieldValues(check.fieldIds ?? []),
    });
  }
  return rows;
}

export function inspectSuspicion(suspicion: Suspicion): SuspicionResult {
  const template = templates.find(item => item.id === suspicion.templateId);
  const hint = codes.find(item => item.code === suspicion.codeHint);
  const code = resolveCode(template?.id ?? '', suspicion.coding);
  const title = template?.title ?? (plain(suspicion.manualTitle) || 'Rubricering behöver kontrolleras');
  const citation = template?.citation ?? hint?.references.join(' · ') ?? '';
  const checks = checkTime(suspicion, template);
  const town = noticeFragment(suspicion.town);
  const location = noticeFragment(suspicion.location);
  checks.push({
    label: 'Gärningsplats', help: 'Ange ort och konkret plats i den mån övningsuppgifterna medger det. Markera en okänd del som okänd.',
    status: town && location && (present(town) || present(location)) ? 'described' : 'missing',
    values: [{ label: 'Ort', value: plain(suspicion.town) }, { label: 'Plats', value: plain(suspicion.location) }],
  });
  const place = [location || '[plats saknas]', town || '[ort saknas]'].join(', ');
  const whenAndWhere = `${describeTime(suspicion.time)} (${place})`;
  let spoken = '';
  if (template) {
    checks.push(...checkFields(suspicion, template));
    if (checks.find(row => row.label === 'Tillämplig lydelse på gärningsdagen')?.status === 'described') {
      const [conduct, particulars] = describeTemplate(template, suspicion.fields);
      spoken = `Du är misstänkt för ${template.title.toLocaleLowerCase('sv-SE')} ${whenAndWhere} genom att ha ${sentence(conduct)} ${sentence(particulars)}`;
    } else {
      spoken = `För misstanken om ${template.title.toLocaleLowerCase('sv-SE')}, kontrollera vilken laglydelse som gällde vid gärningen. Tid och plats enligt övningsuppgiften är ${sentence(whenAndWhere)}`;
    }
  } else {
    checks.push({ label: 'Brottsmall', help: 'Manuell övningsuppgift. Rubricering, lagrum, rekvisit, brottsform och gärningsbeskrivning behöver granskas separat.', status: 'legal-review', values: [] });
    spoken = `Arbetsutkast för rättslig kontroll av ${noticeFragment(suspicion.manualTitle) || '[rubricering saknas]'} ${sentence(whenAndWhere)} Påstådd gärning enligt övningsuppgiften (${noticeFragment(suspicion.manualAct) || '[uppgift saknas]'}).`;
  }
  return { title, template, citation, code, checks, spoken };
}

export function generateExercise(exercise: Exercise) {
  const suspicions = exercise.suspicions.map(inspectSuspicion);
  const onlyCheckedVariants = suspicions.length > 0 && suspicions.every(item => item.template &&
    item.checks.some(row => row.label === 'Tillämplig lydelse på gärningsdagen' && row.status === 'described'));
  const hasManualVariant = exercise.suspicions.some(item => item.templateId === 'manual' && present(item.manualTitle));
  const checkedVariantRequiresInformation = suspicions.some(item => item.template?.minimumImprisonmentAtLeastSixMonths &&
    item.checks.some(row => row.label === 'Tillämplig lydelse på gärningsdagen' && row.status === 'described'));
  const leniencyEligibility = checkedVariantRequiresInformation ? 'verified' : onlyCheckedVariants ? 'not-indicated' :
    hasManualVariant ? exercise.rights.leniencyEligibility ?? 'unresolved' : 'unresolved';
  const rights = buildRights({ ...exercise.rights, leniencyEligibility });
  const issues = [...rights.issues];
  const suspicionIssues: string[] = [];
  if (!present(exercise.name)) issues.push('Fyll i ett påhittat namn.');
  if (present(exercise.rights.language) && !/^svenska$/i.test(exercise.rights.language!.trim()) && exercise.rights.interpreter === 'not-needed') {
    issues.push('Manuset är på svenska. Kontrollera hur rättighetsinformationen ska ges på språket som angivits.');
  }
  const procedureSupported = exercise.interviewDate === rightsCheckedOn;
  if (!procedureSupported) issues.push(`Rättighetsmodulen har kontrollerats för ${rightsCheckedOn}. Ange det datumet för att öva med versionens rättighetsmanus.`);
  if (validIsoDay(exercise.interviewDate) && exercise.suspicions.some(({ time }) =>
    time.kind !== 'unknown' && ((validIsoDay(time.startDate) && time.startDate > exercise.interviewDate) ||
      (time.kind === 'interval' && validIsoDay(time.endDate) && time.endDate > exercise.interviewDate)))) {
    suspicionIssues.push('Minst en gärningstid infaller efter förhöret. Kontrollera datumen.');
  }
  if (exercise.rights.mode !== 'ordinary' && exercise.rights.custodyTime && exercise.rights.interviewTime &&
    /^\d{4}-\d{2}-\d{2}T/.test(exercise.rights.custodyTime) && /^\d{4}-\d{2}-\d{2}T/.test(exercise.rights.interviewTime) &&
    exercise.rights.custodyTime > exercise.rights.interviewTime) {
    issues.push('Frihetsberövandet är angivet efter förhöret. Kontrollera tiderna.');
  }
  if (exercise.rights.mode !== 'ordinary' && exercise.rights.interviewTime && exercise.interviewDate &&
    exercise.rights.interviewTime.slice(0, 10) !== exercise.interviewDate) {
    issues.push('Förhörstiden och förhörsdatumet gäller olika dagar.');
  }
  if (exercise.suspicions.some(item => item.templateId === 'narkotika-innehav') &&
    exercise.suspicions.some(item => item.templateId === 'narkotika-bruk')) {
    suspicionIssues.push('Kontrollera om innehavet och bruket gäller samma narkotikaparti. Eget bruk av en del av det egna straffbara innehavet kan omfattas av innehavsbrottet (NJA 2017 s. 415).');
  }
  issues.push(...suspicionIssues);
  const codeUnclear = suspicions.some(item => item.code.status !== 'selected');
  const blocked = !rights.ageSupported || !procedureSupported;
  const incomplete = blocked || issues.length > 0 || suspicions.some(item => item.checks.some(row => row.status !== 'described'));
  const suspicionText = suspicions.map(item => item.spoken).join('\n\n');
  const sections = blocked ? [] : [
    { title: 'Inledning', lines: [`Hej, ${plain(exercise.name) || '[påhittat namn]'}.`, ...rights.introduction] },
    { title: suspicions.length > 1 ? 'Misstankarna' : 'Misstanken', lines: suspicions.map(item => item.spoken) },
    { title: 'Dina rättigheter', lines: rights.rights },
    { title: 'Kontroll av förståelse', lines: rights.understanding },
  ];
  const status = blocked ? 'Manusstöd begränsat' : incomplete ? 'Ofullständigt övningsutkast' : codeUnclear ? 'Övningsutkast – kod ej fastställd' : 'Övningsmanus';
  return {
    suspicions, codeUnclear, blocked, incomplete, status, sections, rights, issues, suspicionIssues, suspicionText,
    fullText: sections.flatMap(section => section.lines).join('\n\n'),
  };
}

export function getCoverage() {
  const variants = new Set(templates.map(template => template.id));
  return Object.entries(laws).map(([law, entry]) => {
    const lawCodes = codes.filter(code => code.law === law);
    return {
      law, ...entry, codes: lawCodes.length,
      withTemplate: lawCodes.filter(code => code.variants.some(variant => variants.has(variant))).length,
      templates: templates.filter(template => template.law === law).length,
    };
  });
}
