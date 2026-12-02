export type InterviewMode = 'ordinary' | 'arrested' | 'executed-detention';
export type AgeGroup = 'adult' | '15-17' | 'under-15' | 'unspecified';

export interface RightsInput {
  mode: InterviewMode;
  age: AgeGroup;
  language?: string;
  interpreter?: 'needed' | 'not-needed' | 'unresolved';
  counsel?: 'requested' | 'present' | 'undecided' | 'declines' | 'not-recorded';
  custodyTime?: string;
  interviewTime?: string;
  custodyOffence?: string;
  custodyGrounds?: string;
  custodyCircumstances?: string;
  leniencyEligibility?: 'verified' | 'not-indicated' | 'unresolved';
}

export interface RightsSource {
  title: string;
  url: string;
  sections: string;
  checkedOn: string;
}

export interface RightsResult {
  introduction: string[];
  rights: string[];
  writtenInformation: string[];
  understanding: string[];
  facilitator: string[];
  issues: string[];
  sources: RightsSource[];
  ageSupported: boolean;
}

export const rightsCheckedOn = '2026-12-02';
export const rightsModuleVersion = '1.0.0';

const sfsBase = 'https://www.riksdagen.se/sv/dokument-och-lagar/dokument/svensk-forfattningssamling/';
const rb = `${sfsBase}rattegangsbalk-1942740_sfs-1942-740/`;
const fuk = `${sfsBase}forundersokningskungorelse-1947948_sfs-1947-948/`;
const brb = `${sfsBase}brottsbalk-1962700_sfs-1962-700/`;
const lul = `${sfsBase}lag-1964167-med-sarskilda-bestammelser-om-unga_sfs-1964-167/`;

function source(title: string, url: string, sections: string): RightsSource {
  return { title, url, sections, checkedOn: rightsCheckedOn };
}

const groundsSource = source('Rättegångsbalk (1942:740)', rb, '21 kap. 9 § och 24 kap. 8–9 och 21 a §§');
const arrestReceptionSource = source('Häktesförordning (2010:2011)', `${sfsBase}haktesforordning-20102011_sfs-2010-2011/`, '2 § om information vid intagning');
const counselSource = source(
  'Genomförande av EU:s försvarardirektiv',
  'https://www.riksdagen.se/sv/dokument-och-lagar/dokument/proposition/genomforande-av-eus-forsvarardirektiv_h303187/html/',
  'Prop. 2015/16:187 s. 50–51 och bilaga 1, artikel 9',
);
const adultSources = [
  source('Förundersökningskungörelse (1947:948)', fuk, '12 och 20 §§'),
  source('Rättegångsbalk (1942:740)', rb, '5 kap. 6 och 8 §§, 21 kap. 3–5 och 10 §§, 23 kap. 5, 10, 16, 18 och 18 a §§, 31 kap. 1 §, 33 kap. 9 §'),
  source('Offentlighets- och sekretesslag (2009:400)', `${sfsBase}offentlighets-och-sekretesslag-2009400_sfs-2009-400/`, '10 kap. 3 §'),
  counselSource,
];
const writtenRightsSources = [
  source('Förundersökningskungörelse (1947:948)', fuk, '12 a §'),
  source('Rättegångsbalk (1942:740)', rb, '24 kap. 9 a, 11–13 och 18–20 §§'),
  source('Häkteslag (2010:611)', `${sfsBase}hakteslag-2010611_sfs-2010-611/`, '5 kap. 1 §'),
];
const leniencySources = [
  source('Förundersökningskungörelse (1947:948)', fuk, '12 c §'),
  source('Brottsbalk (1962:700)', brb, '29 kap. 5 a §'),
];
const youthSources = [
  source('Förundersökningskungörelse (1947:948)', fuk, '12 § tredje stycket och 12 a § andra stycket'),
  source('Lag (1964:167) med särskilda bestämmelser om unga lagöverträdare', lul, '5–7, 23–24 och 26 §§ samt 31–38 f §§'),
  source('Brottsbalk (1962:700)', brb, '1 kap. 6 §'),
];

const adultRights = [
  'Du har rätt att få hjälp av en försvarare. Försvararen kan ge dig råd och vara med när du förhörs. Du får själv anlita en försvarare. Domstolen beslutar om offentlig försvarare, och du får föreslå vem du vill ha.',
  'Om du är anhållen eller häktad ska domstolen utse en offentlig försvarare om du ber om det. Detsamma gäller om du ber om det och det lägsta föreskrivna straffet för brottet är fängelse i minst sex månader. Du ska också få en offentlig försvarare om du behöver det på grund av utredningen, eller om det finns särskilda skäl som gäller dig eller målet. Detsamma gäller om du behöver en försvarare för att påföljden är osäker och det finns anledning att tro att den blir något annat än böter, villkorlig dom eller en kombination av dem. Har du redan en egen försvarare krävs synnerliga skäl för att också utse en offentlig försvarare.',
  'Staten betalar den offentliga försvararen. Om du döms kan du behöva betala tillbaka hela eller en del av kostnaden.',
  'Du får välja att avstå från hjälp av en försvarare. Ett sådant val ska vara frivilligt och du ska förstå vad det innebär. Om du avstår och förhöret hålls utan försvarare har du ingen försvarare där som kan ge dig råd, hjälpa dig att ta tillvara dina rättigheter eller ställa frågor. Du får ändra dig när som helst, även under förhöret.',
  'Du ska få veta om misstanken ändras. Du och din försvarare får ta del av uppgifter ur utredningen under arbetets gång så långt det kan ske utan att utredningen skadas. I undantagsfall kan sekretess begränsa vilka uppgifter ni får del av.',
  'Om du behöver tolk kan du få det under utredningen, vid förhandlingar och andra sammanträden i domstolen och när du kommunicerar med din försvarare. Du har rätt att få handlingar, eller relevanta delar av dem, översatta när det är väsentligt för att du ska kunna ta tillvara din rätt.',
  'Du har rätt att tiga. Du bestämmer om du vill svara på frågor om misstanken och du behöver inte på annat sätt bidra till utredningen av din egen skuld.',
];

const custodyRights = [
  'Om du har en försvarare har du som utgångspunkt rätt att träffa försvararen i enrum.',
  'Du har som utgångspunkt rätt att så snart som möjligt få en anhörig eller någon annan som står dig särskilt nära underrättad om frihetsberövandet. Underrättelsen kan i vissa fall skjutas upp för att skydda utredningen.',
];

const writtenRights = [
  'Som anhållen ska du utan dröjsmål få skriftlig information om dina rättigheter på ett språk du förstår. Du får behålla den så länge du är frihetsberövad.',
  'Du har rätt att få ta del av de omständigheter som åklagarens anhållningsbeslut bygger på. Om du behöver hälso- och sjukvård har du rätt att bli undersökt av läkare och få den vård som läkaren anger.',
  'Om anhållandet fortsätter ska domstolen inom lagens tidsfrister pröva om du ska häktas. Om du sedan blir häktad har du rätt att få domstolen att pröva häktningen på nytt.',
];

const leniencyRights = 'Om du döms och har lämnat uppgifter som har väsentlig betydelse för utredningen av brottet ska domstolen väga in det i skälig omfattning när den bestämmer straffet. Det kan också gälla uppgifter av väsentlig betydelse om någon annans brott, om det brottets minimistraff är minst sex månaders fängelse, eller om det gäller ett straffbart försök, en straffbar förberedelse eller en straffbar stämpling till ett sådant brott. Domstolen avgör vad som gäller i varje fall. Du har fortfarande rätt att tiga.';

const ageIssues: Record<Exclude<AgeGroup, 'adult'>, string> = {
  '15-17': 'Ungdomsmanus för 15–17 år är under utveckling. Åldersanpassad information och särskilda handläggningsregler måste kontrolleras för övningsfallet.',
  'under-15': 'Övningsflödet för personer under 15 år är under utveckling. Tillämpliga utredningsregler och det särskilda undantaget för vissa gärningar vid 14 års ålder kräver egen kontroll.',
  unspecified: 'Komplettera övningspersonens åldersgrupp för att välja rätt rättighetsflöde.',
};

const counselInstructions: Record<NonNullable<RightsInput['counsel']>, string> = {
  requested: 'Hantera begäran om försvarare med undersökningsledaren. Klarlägg kontakt, enskild överläggning och närvaro före sakfrågor.',
  present: 'Stäm av att övningspersonen har fått möjlighet att tala enskilt med försvararen. Kontrollera försvararens närvaro inför sakfrågor.',
  undecided: 'Ge tid för frågor och låt övningspersonen överväga försvararhjälp. Klarlägg inställningen före sakfrågor.',
  declines: 'Be övningspersonen beskriva vad ett avstående skulle innebära. Kontrollera förståelse, frivillighet och ett tydligt besked. Dokumentera besked och omständigheter och låt ansvarig undersökningsledare hantera om förhöret kan gå vidare.',
  'not-recorded': 'Klarlägg övningspersonens inställning till försvarare före sakfrågor.',
};

function sentence(prefix: string, value: string): string {
  const ending = /[.!?]$/u.test(value) ? '' : '.';
  return `${prefix}${value}${ending}`;
}

function spokenDateTime(value?: string): string | undefined {
  return value?.trim().replace(/^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})$/u, 'den $1 klockan $2');
}

function addCustody(input: RightsInput, result: RightsResult): void {
  const arrested = input.mode === 'arrested';
  const custodyTime = spokenDateTime(input.custodyTime);
  const interviewTime = spokenDateTime(input.interviewTime);
  const offence = input.custodyOffence?.trim();
  const grounds = input.custodyGrounds?.trim();
  const circumstances = input.custodyCircumstances?.trim();

  if (!custodyTime) result.issues.push(arrested ? 'Ange tidpunkten för gripandet.' : 'Ange när anhållningsbeslutet verkställdes.');
  if (!interviewTime) result.issues.push('Ange tidpunkten för förhöret separat.');
  if (!offence) result.issues.push('Ange vilken brottsmisstanke frihetsberövandet gäller.');
  if (!grounds) result.issues.push('Ange den uppgivna grunden för frihetsberövandet.');
  if (!circumstances) result.issues.push('Ange de omständigheter som enligt övningsfallet stöder grunden.');

  if (arrested) {
    result.introduction.push(custodyTime ? sentence('Du greps ', custodyTime) : 'Du är gripen sedan [tidpunkt för gripandet].');
    result.introduction.push('Efter förhöret ska åklagaren genast besluta om du ska anhållas.');
  } else {
    result.introduction.push('Åklagaren beslutade att anhålla dig i din frånvaro.');
    result.introduction.push(custodyTime ? sentence('Beslutet verkställdes ', custodyTime) : 'Beslutet verkställdes [tidpunkt för verkställighet].');
    result.introduction.push('Efter förhöret ska åklagaren genast besluta om du ska förbli anhållen.');
  }
  result.introduction.push(sentence('Frihetsberövandet gäller misstanken om ', offence || '[brottsmisstanke för frihetsberövandet]'));
  result.introduction.push(sentence('Den uppgivna grunden för frihetsberövandet är ', grounds || '[grund för frihetsberövandet]'));
  result.introduction.push(sentence('De omständigheter som anges är följande. ', circumstances || '[omständigheter som stöder grunden]'));

  result.facilitator.push(
    `Förhörstid i övningsfallet är ${interviewTime || '[tidpunkt för förhöret]'}.`,
    arrested
      ? 'Besked om brottsmisstanken och grunden ges redan i samband med gripandet enligt 24 kap. 9 § rättegångsbalken. Förhöret hålls så snart som möjligt enligt 24 kap. 8 § andra stycket.'
      : 'Besked om brottsmisstanken och grunden ges redan vid verkställigheten enligt 24 kap. 9 § rättegångsbalken. Förhöret hålls så snart anhållningsbeslutet har verkställts enligt 24 kap. 8 § första stycket.',
    'Säkerställ att den frihetsberövade får information om sina rättigheter i nära anslutning till frihetsberövandet. Om personen tas in i arrest gäller särskilda regler om information vid intagningen.',
  );
  result.rights.push(...custodyRights);
  result.sources.push(groundsSource, arrestReceptionSource);

  if (!arrested) {
    result.rights.push(...writtenRights);
    result.writtenInformation.push(...writtenRights, ...adultRights, ...custodyRights);
    result.facilitator.push('Lämna även den skriftliga informationen utan dröjsmål på ett språk övningspersonen förstår. Informationen ska täcka 12 och 12 a §§ förundersökningskungörelsen och kunna behållas under frihetsberövandet.');
    result.sources.push(...writtenRightsSources);
  }
}

export function buildRights(input: RightsInput): RightsResult {
  const result: RightsResult = {
    introduction: [],
    rights: [],
    writtenInformation: [],
    understanding: [],
    facilitator: [],
    issues: [],
    sources: [],
    ageSupported: input.age === 'adult',
  };

  if (input.age !== 'adult') {
    result.issues.push(ageIssues[input.age]);
    result.sources.push(...youthSources);
    return result;
  }

  result.sources.push(...adultSources);
  result.rights.push(...adultRights);
  if (input.mode === 'ordinary') {
    result.introduction.push('Jag ska berätta vad du är misstänkt för och vilka rättigheter du har.');
  } else {
    addCustody(input, result);
  }

  if (input.leniencyEligibility === 'verified') {
    result.rights.push(leniencyRights);
    result.sources.push(...leniencySources);
  } else if (input.leniencyEligibility !== 'not-indicated') {
    result.issues.push('Kontrollera om någon misstanke omfattas av informationskravet om strafflindring enligt 12 c § förundersökningskungörelsen.');
    result.sources.push(...leniencySources);
  }

  const language = input.language?.trim();
  if (!language) result.issues.push('Ange vilket språk övningspersonen förstår för rättighetsinformationen.');
  if (!input.interpreter || input.interpreter === 'unresolved') {
    result.issues.push('Klargör om övningspersonen behöver tolk.');
  }

  if (input.interpreter === 'needed') {
    result.facilitator.push(`Ordna tolk för informationen och förhöret på ${language || '[språk som övningspersonen förstår]'}.`);
  }
  result.facilitator.push('Stäm av språk och tolkbehov innan misstanken och rättigheterna läses upp. Ge informationen på ett språk övningspersonen förstår och kontrollera förståelsen före sakfrågorna. Den här mallen är på svenska.');

  const counsel = input.counsel ?? 'not-recorded';
  if (counsel === 'not-recorded') result.issues.push('Klargör övningspersonens inställning till försvarare.');
  result.facilitator.push(counselInstructions[counsel]);
  result.understanding.push(
    'Vilket språk fungerar bäst för dig? Behöver du tolk?',
    'Kan du med egna ord säga vad du har uppfattat att misstanken gäller?',
    'Hur uppfattar du din rätt att välja om du vill svara på frågor och att få hjälp av en försvarare?',
    'Har du frågor om dina rättigheter eller vill du att jag förklarar något igen?',
    counsel === 'present'
      ? 'Har du haft möjlighet att prata enskilt med din försvarare, eller vill du göra det nu?'
      : 'Vill du prata med en försvarare eller be om en offentlig försvarare?',
  );
  if (input.mode !== 'ordinary') result.understanding.push('Vill du att en anhörig eller någon annan närstående underrättas om frihetsberövandet?');
  return result;
}
