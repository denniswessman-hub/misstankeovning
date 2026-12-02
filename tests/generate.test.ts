import assert from 'node:assert/strict';
import test from 'node:test';
import { codes, resolveCode, searchCodes } from '../src/codes.ts';
import { generateExercise, getCoverage, inspectSuspicion } from '../src/generate.ts';
import { newExercise, newSuspicion } from '../src/model.ts';
import { buildRights, rightsCheckedOn } from '../src/rights.ts';
import { templates } from '../src/templates.ts';

function adultExercise() {
  const exercise = newExercise();
  exercise.name = 'Kim Exempel';
  exercise.interviewDate = rightsCheckedOn;
  Object.assign(exercise.rights, { age: 'adult', language: 'svenska', interpreter: 'not-needed', counsel: 'present' });
  const first = exercise.suspicions[0];
  Object.assign(first, { templateId: 'misshandel', town: 'Gävle', location: 'grusplanen vid Norra vägen' });
  Object.assign(first.time, { startDate: '2026-11-30', startTime: '18:30', kind: 'about' });
  Object.assign(first.fields, {
    action: 'slagit Sam med öppen hand', target: 'Sam Exempel', effect: 'smärta i kinden',
    intent: 'slog avsiktligt för att det skulle göra ont', gradeFacts: 'Ett hårt slag med övergående smärta.',
  });
  return exercise;
}

test('Förhörslägena väljer olika rättsligt stöd och har separata tider', () => {
  const exercise = adultExercise();
  const ordinary = generateExercise(exercise);
  assert.match(ordinary.fullText, /berätta vad du är misstänkt för/);
  assert.doesNotMatch(ordinary.fullText, /anhållas|verkställdes/);
  Object.assign(exercise.rights, {
    mode: 'arrested', custodyTime: '2026-12-02T18:34', interviewTime: '2026-12-02T19:11',
    custodyOffence: 'misshandel', custodyGrounds: 'risk för undanröjande av bevis', custodyCircumstances: 'Ett meddelande uppges vara på väg att raderas',
  });
  const arrested = generateExercise(exercise);
  assert.match(arrested.fullText, /du ska anhållas/);
  assert.match(arrested.fullText, /18:34/);
  assert.doesNotMatch(arrested.fullText, /förbli anhållen|skriftlig information/);
  assert.equal(arrested.rights.writtenInformation.length, 0);
  assert.equal(arrested.suspicionText, ordinary.suspicionText);
  assert(arrested.rights.facilitator.some(item => item.includes('19:11')));
  exercise.rights.mode = 'executed-detention';
  const detained = generateExercise(exercise);
  assert.match(detained.fullText, /förbli anhållen/);
  assert.match(detained.fullText, /skriftlig information/);
  assert(detained.rights.writtenInformation.length > 4);
  assert.equal(detained.suspicionText, ordinary.suspicionText);
});

test('Tomt uppsåt bevaras som saknad uppgift, kodning avgörs separat', () => {
  const exercise = adultExercise();
  const suspicion = exercise.suspicions[0];
  const noCode = generateExercise(exercise);
  assert.equal(noCode.codeUnclear, true);
  assert.equal(noCode.incomplete, false);
  assert.equal(noCode.status, 'Övningsutkast – kod ej fastställd');
  Object.assign(suspicion.coding, { victim: 'man', adultRelation: 'strangers', scene: 'utomhus' });
  suspicion.fields.intent = '';
  const noIntent = generateExercise(exercise);
  assert.equal(noIntent.codeUnclear, false);
  assert.equal(noIntent.incomplete, true);
  assert.match(noIntent.fullText, /uppgift saknas om påstått uppsåt/);
  assert.doesNotMatch(noIntent.fullText, /slog avsiktligt/);
  suspicion.fields.intent = 'okänt';
  assert.match(generateExercise(exercise).suspicionText, /uppsåt anges som okänt/);
  assert.equal(generateExercise(exercise).incomplete, true);
});

test('Flera misstankar har egna uppgifter och samma indata är reproducerbar', () => {
  const exercise = adultExercise();
  const second = newSuspicion();
  Object.assign(second, { templateId: 'manual', manualTitle: 'Annat brott', manualAct: 'Drog med en vagn.', town: 'Kiruna', location: 'Norra gatan' });
  Object.assign(second.time, {
    kind: 'interval', startDate: '2026-11-15', startTime: '00:05',
    endDate: '2026-11-16', endTime: '01:59', approxStart: true,
  });
  exercise.suspicions.push(second);
  const a = generateExercise(exercise);
  const b = generateExercise(structuredClone(exercise));
  assert.deepEqual(a, b);
  assert.match(a.suspicions[0].spoken, /Gävle|18:30/);
  assert.doesNotMatch(a.suspicions[0].spoken, /Kiruna|01:59/);
  assert.match(a.suspicions[1].spoken, /Kiruna|01:59/);
  assert.doesNotMatch(a.suspicions[1].spoken, /Gävle|18:30/);
  assert.match(a.suspicions[1].spoken, /mellan cirka den 15 november 2026 klockan 00:05 och den 16 november 2026 klockan 01:59/);
});

test('Lydelser och åldersgrupper får synliga spärrar', () => {
  const exercise = adultExercise();
  for (const age of ['unspecified', '15-17', 'under-15'] as const) {
    exercise.rights.age = age;
    const generated = generateExercise(exercise);
    assert(generated.blocked && generated.issues.length);
    assert.equal(generated.fullText, '');
  }
  exercise.rights.age = 'adult';
  for (const day of ['2025-01-19', '2027-01-02', '']) {
    exercise.suspicions[0].time.startDate = day;
    const generated = generateExercise(exercise);
    assert(generated.incomplete);
    assert.match(generated.suspicionText, /kontrollera vilken laglydelse/);
    assert.doesNotMatch(generated.suspicionText, /slagit Sam/);
  }
  exercise.suspicions[0].time.kind = 'unknown';
  assert.match(generateExercise(exercise).suspicionText, /tidpunkt som är okänd/);
  exercise.interviewDate = '2026-12-03';
  assert(generateExercise(exercise).blocked);
});

test('12 c § FUK visas villkorat och kontrollerade mallar ligger under gränsen', () => {
  const exercise = adultExercise();
  const module = { ...exercise.rights, leniencyEligibility: 'verified' as const };
  assert(buildRights(module).rights.some(line => /väsentlig betydelse/.test(line)));
  assert(!buildRights({ ...module, leniencyEligibility: 'unresolved' }).rights.some(line => /väsentlig betydelse/.test(line)));
  exercise.rights.leniencyEligibility = 'verified';
  assert.doesNotMatch(generateExercise(exercise).fullText, /väsentlig betydelse/);
  Object.assign(exercise.suspicions[0], { templateId: 'manual', manualTitle: 'Fiktiv övningsrubricering' });
  assert.match(generateExercise(exercise).fullText, /väsentlig betydelse/);
});

test('Narkotikavarianterna hålls isär och konkurrensflagga kräver två misstankar', () => {
  const exercise = adultExercise();
  Object.assign(exercise.suspicions[0], { templateId: 'narkotika-bruk', fields: {} });
  const single = generateExercise(exercise);
  assert.doesNotMatch(single.suspicionText, /innehav|innehaft/);
  const second = newSuspicion();
  Object.assign(second, { templateId: 'narkotika-innehav', time: { ...exercise.suspicions[0].time } });
  exercise.suspicions.push(second);
  assert.doesNotMatch(inspectSuspicion(second).spoken, /brukat|eget bruk/);
  assert(generateExercise(exercise).issues.some(issue => issue.includes('NJA 2017 s. 415')));
});

test('Rattfylleri hanterar enheter och får inga mätvärden från screening', () => {
  const exercise = adultExercise();
  const suspicion = exercise.suspicions[0];
  suspicion.templateId = 'rattfylleri-alkohol';
  suspicion.fields = { ...suspicion.fields, screening: 'Positivt sållningsprov' };
  const draft = inspectSuspicion(suspicion);
  assert.match(draft.spoken, /uppgift saknas om blodalkohol eller evidensprov/);
  assert.doesNotMatch(draft.spoken, /Positivt sållningsprov/);
  suspicion.fields.bloodAlcohol = '0,2';
  suspicion.fields.breathAlcohol = '0,1';
  const values = inspectSuspicion(suspicion);
  assert.match(values.spoken, /0,2 promille/);
  assert.match(values.spoken, /0,1 mg\/l/);
  assert.doesNotMatch(values.spoken, /grovt/);
  suspicion.fields.bloodAlcohol = '0,1';
  suspicion.fields.breathAlcohol = '0,04';
  assert(inspectSuspicion(suspicion).checks.some(row => row.status === 'contradiction'));
});

test('Katalogens koder bevaras och innehållsrelationer är giltiga', () => {
  assert(codes.length > 700);
  assert.equal(new Set(codes.map(entry => entry.code)).size, codes.length);
  assert(codes.every(entry => /^\d{4}$/.test(entry.code) && getCoverage().some(law => entry.law === law.law)));
  assert.equal(searchCodes('0853')[0].code, '0853');
  assert(searchCodes('BrB 3:5').some(entry => entry.variants.includes('misshandel')));
  assert.equal(resolveCode('misshandel', {}).status, 'unresolved');
  assert.equal(resolveCode('misshandel', { victim: 'man', adultRelation: 'strangers', scene: 'utomhus' }).status, 'selected');
  for (const template of templates) {
    assert(codes.some(entry => entry.variants.includes(template.id)));
    assert(template.sources.every(source => source.checkedOn && source.effectiveFrom && source.provision && source.url));
    assert(template.elements.every(element => element.fieldIds.every(id => template.fields.some(field => field.id === id))));
  }
});
