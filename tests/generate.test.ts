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

const noticeSentences = new Intl.Segmenter('sv', { granularity: 'sentence' });

test('Alla brottsmallar delger gärningen och rekvisiten i två meningar', () => {
  const theft = {
    property: 'en mössa', owner: 'Butik Exempel', action: 'Mössan fördes förbi sista kassorna.',
    noPermission: 'Butiken gav inget tillstånd.', loss: 'att butiken förlorade mössan', value: '125 kronor',
    intent: 'avsåg att behålla mössan', gradeFacts: 'Vald grad behöver bedömas i övningsfallet.',
  };
  const possession = {
    substance: 'cannabis', action: 'Preparatet låg i din jackficka för eget bruk.', amount: '2 gram',
    permission: 'without', permissionFacts: 'Ingen ordination fanns.', intent: 'visste vad som låg i fickan', gradeFacts: 'Mängden anges i övningsfallet.',
  };
  const driving = {
    vehicle: 'en grå personbil', driving: 'Du körde längs Parkvägen.', intent: 'medvetet körde bilen',
    gradeFacts: 'Färden var kort.',
  };
  const cases: Record<string, { fields: Record<string, string>; parts: string[] }> = {
    misshandel: {
      fields: adultExercise().suspicions[0].fields,
      parts: ['slagit Sam med öppen hand', 'Sam Exempel', 'smärta i kinden', 'slog avsiktligt'],
    },
    'olaga-hot': {
      fields: {
        target: 'Sam Exempel', delivery: 'ett meddelande som Sam läste', threat: 'Jag slår dig! Förstår du?',
        threatAct: 'att slå Sam', fearFacts: 'Du väntade utanför bostaden.',
        intent: 'avsåg att Sam skulle läsa hotet', gradeFacts: 'Ett hot framfördes direkt.',
      },
      parts: ['Sam Exempel', 'meddelande som Sam läste', 'Jag slår dig – Förstår du', 'att slå Sam', 'allvarlig rädsla', 'väntade utanför bostaden', 'avsåg att Sam skulle läsa hotet'],
    },
    stold: { fields: theft, parts: ['förbi sista kassorna', 'en mössa', 'Butik Exempel', 'olovligt', 'inget tillstånd', 'förlorade mössan', '125 kronor', 'avsåg att behålla'] },
    'ringa-stold': { fields: theft, parts: ['förbi sista kassorna', 'en mössa', 'Butik Exempel', 'olovligt', 'inget tillstånd', 'förlorade mössan', '125 kronor', 'avsåg att behålla'] },
    skadegorelse: {
      fields: {
        action: 'kastat en sten', property: 'glasrutan', damage: 'en spricka', rightsHolder: 'Sam Exempel',
        detriment: 'Sam äger rutan och fick bekosta ett byte.', intent: 'avsåg att slå sönder rutan', gradeFacts: 'En ruta skadades.',
      },
      parts: ['kastat en sten', 'glasrutan', 'orsakat en spricka', 'Sam Exempel', 'bekosta ett byte', 'avsåg att slå sönder rutan'],
    },
    'narkotika-innehav': { fields: possession, parts: ['olovligen innehaft cannabis', 'jackficka för eget bruk', '2 gram', 'Ingen ordination fanns', 'visste vad som låg i fickan'] },
    'narkotika-bruk': {
      fields: { ...possession, action: 'Du rökte preparatet utanför entrén.', intent: 'intog preparatet medvetet' },
      parts: ['olovligen brukat cannabis', 'rökte preparatet', '2 gram', 'Ingen ordination fanns', 'intog preparatet medvetet'],
    },
    'olovlig-korning': {
      fields: { ...driving, vehicle: 'en grå bil', licence: 'missing', licenceFacts: 'Du hade aldrig haft behörighet B.', intent: 'visste att behörigheten saknades' },
      parts: ['grå bil', 'körde längs Parkvägen', 'saknat giltig behörighet B', 'aldrig haft behörighet B', 'visste att behörigheten saknades'],
    },
    'rattfylleri-alkohol': {
      fields: {
        ...driving, intake: 'druckit starköl', bloodAlcohol: '0.27', breathAlcohol: '0,14', bloodSampleTime: 'klockan 19.01',
        concentrationTiming: 'Proven togs efter färden. Ingen ytterligare alkohol dracks.', screening: 'Separat sållningsprov.',
      },
      parts: ['grå personbil', 'körde längs Parkvägen', 'druckit starköl', '0,27 promille', '0,14 mg/l', '19.01', 'Proven togs efter färden', 'Ingen ytterligare alkohol dracks', 'medvetet körde bilen'],
    },
    'rattfylleri-narkotika': {
      fields: {
        ...driving, intake: 'brukat amfetamin', bloodSubstance: 'amfetamin',
        bloodReport: 'Analysen visade ämnet strax efter färden.', bloodSampleTime: 'klockan 19.04',
        permission: 'without', permissionFacts: 'Du hade inget recept.', screening: 'Separat sållningsprov.',
      },
      parts: ['grå personbil', 'körde längs Parkvägen', 'brukat amfetamin', 'påvisat amfetamin', 'Analysen visade ämnet strax efter färden', '19.04', 'utan eller utanför behörig ordination', 'inget recept', 'medvetet körde bilen'],
    },
  };
  for (const template of templates) {
    const suspicion = adultExercise().suspicions[0];
    const { fields, parts } = cases[template.id];
    Object.assign(suspicion, { templateId: template.id, fields });
    const result = inspectSuspicion(suspicion);
    assert(result.checks.every(check => check.status === 'described'), template.id);
    assert.equal([...noticeSentences.segment(result.spoken)].length, 2, result.spoken);
    for (const part of [template.title.toLowerCase(), '30 november 2026', '18:30', 'grusplanen vid Norra vägen', 'Gävle', ...parts]) {
      assert(result.spoken.includes(part), `${template.id}: ${part}`);
    }
    assert.doesNotMatch(result.spoken, /sållningsprov|Du har rätt/);
  }
});

test('Flera meningar från fritext blir en del av delgivningen utan att originaluppgiften går förlorad', () => {
  const suspicion = adultExercise().suspicions[0];
  suspicion.town = 'Gävle!';
  suspicion.location = 'Parken. Vid fontänen?';
  suspicion.fields.action = 'slagit Sam?!\nMed öppen hand.';
  suspicion.fields.effect = 'smärta i kinden. Den kvarstod.';
  suspicion.fields.intent = 'slog avsiktligt... Ville orsaka smärta!';
  const result = inspectSuspicion(suspicion);
  assert.equal([...noticeSentences.segment(result.spoken)].length, 2, result.spoken);
  assert.match(result.spoken, /Parken – Vid fontänen.*slagit Sam – Med öppen hand/);
  assert.match(result.spoken, /smärta i kinden – Den kvarstod.*Ville orsaka smärta/);
  assert(result.checks.some(check => check.values.some(({ value }) => value === 'smärta i kinden. Den kvarstod.')));

  suspicion.templateId = 'manual';
  suspicion.manualTitle = 'Manuell rubricering!?';
  suspicion.manualAct = 'Bar lådan. Gick förbi entrén!';
  const manual = inspectSuspicion(suspicion);
  assert.equal([...noticeSentences.segment(manual.spoken)].length, 2, manual.spoken);
  assert.match(manual.spoken, /Bar lådan – Gick förbi entrén/);
  assert(manual.checks.some(check => check.status === 'legal-review'));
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
