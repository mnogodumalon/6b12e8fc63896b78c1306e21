import type { Mitglieder, Mitgliedsantraege } from './app';

export type EnrichedMitglieder = Mitglieder & {
  hauptmitgliedName: string;
};

export type EnrichedMitgliedsantraege = Mitgliedsantraege & {
  mitgliedName: string;
};
