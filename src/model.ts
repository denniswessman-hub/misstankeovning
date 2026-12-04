import type { RightsInput } from './rights.ts';

export const contentVersion = '0.1.0';
export const lawCheckedOn = '2026-12-02';

export const laws = {
  BrB: { name: 'Brottsbalken', sfs: '1962:700', url: 'https://www.riksdagen.se/sv/dokument-och-lagar/dokument/svensk-forfattningssamling/brottsbalk-1962700_sfs-1962-700/' },
  NSL: { name: 'Narkotikastrafflagen', sfs: '1968:64', url: 'https://www.riksdagen.se/sv/dokument-och-lagar/dokument/svensk-forfattningssamling/narkotikastrafflag-196864_sfs-1968-64/' },
  TBL: { name: 'Trafikbrottslagen', sfs: '1951:649', url: 'https://www.riksdagen.se/sv/dokument-och-lagar/dokument/svensk-forfattningssamling/lag-1951649-om-straff-for-vissa-trafikbrott_sfs-1951-649/' },
} as const;

export interface OffenceTime {
  kind: 'exact' | 'about' | 'interval' | 'unknown';
  startDate: string;
  startTime: string;
  endDate: string;
  endTime: string;
  approxStart: boolean;
  approxEnd: boolean;
}

export interface Suspicion {
  id: string;
  templateId: string;
  codeHint: string;
  coding: Record<string, string>;
  time: OffenceTime;
  town: string;
  location: string;
  manualTitle: string;
  manualAct: string;
  fields: Record<string, string>;
}

export interface Exercise {
  name: string;
  rights: RightsInput;
  interviewDate: string;
  suspicions: Suspicion[];
}

export function newSuspicion(): Suspicion {
  return {
    id: crypto.randomUUID(), templateId: '', codeHint: '', coding: {},
    time: { kind: 'exact', startDate: '', startTime: '', endDate: '', endTime: '', approxStart: false, approxEnd: false },
    town: '', location: '', manualTitle: '', manualAct: '', fields: {},
  };
}

export function newExercise(): Exercise {
  return {
    name: '', interviewDate: '',
    rights: { mode: 'ordinary', age: 'unspecified', language: '', interpreter: 'unresolved', counsel: 'not-recorded', leniencyEligibility: 'unresolved' },
    suspicions: [newSuspicion()],
  };
}

export const modes = [
  { value: 'ordinary', label: 'Utan frihetsberövande', help: 'Ordinarie misstankeförhör' },
  { value: 'arrested', label: 'Gripen', help: 'Inför beslut om anhållande · 24 kap. 8 § andra stycket RB' },
  { value: 'executed-detention', label: 'Verkställt anhållningsbeslut', help: 'Beslut i frånvaro · 24 kap. 8 § första stycket RB' },
] as const;
