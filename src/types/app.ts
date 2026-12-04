import { lookupLabel } from '@/i18n';

// AUTOMATICALLY GENERATED TYPES - DO NOT EDIT

export type LookupValue = { key: string; label: string };
/** A raw record URL (applookup reference). NEVER render this directly
 *  in JSX — it is a URL, not a display value. Show the enriched `*Name`
 *  field or resolve it via the entity map instead. Assignable to/from
 *  string everywhere; the `& {}` keeps the alias NAME visible in tsc
 *  error messages (a plain primitive alias gets normalized away). */
export type RecordUrl = string & {};
export type GeoLocation = { lat: number; long: number; info?: string };
/** A geo value as the REST API takes it on WRITE: `info` is required there
 *  (400 illegal_field_value "must contain the key 'info'" without it). A point
 *  nobody named — the device's position, a map click — is named by its
 *  coordinates. Every write path calls this (service, public client); anything
 *  that is not a point passes through untouched. */
export function geoForWire(v: unknown): unknown {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return v;
  const g = v as { lat?: unknown; long?: unknown; info?: unknown };
  if (typeof g.lat !== 'number' || typeof g.long !== 'number') return v;
  if (typeof g.info === 'string' && g.info.trim()) return v;
  return { ...g, info: `${g.lat.toFixed(5)}, ${g.long.toFixed(5)}` };
}

export type AttachmentType = 'file' | 'note' | 'url' | 'json';
export interface Attachment {
  id: string;
  type: AttachmentType;
  label: string | null;
  value: string | null;
  active: boolean;
  createdat?: string | null;
  updatedat?: string | null;
}

export interface AttachmentInput {
  type: AttachmentType;
  label?: string;
  value: string;
  active?: boolean;
}

export interface Mitglieder {
  record_id: string;
  /** The API field. */
  created_at: string;
  updated_at: string | null;
  /** Alias of created_at, filled by the read helpers. The API sends
   *  snake_case only — reading `createdat` off a raw record yields
   *  undefined, which type-checks and then crashes at runtime. */
  createdat: string;
  updatedat: string | null;
  fields: {
    hauptmitglied?: RecordUrl; // applookup -> URL zu 'Mitglieder' Record
    anrede?: LookupValue;
    vorname?: string;
    nachname?: string;
    geburtsdatum?: string; // Format: YYYY-MM-DD oder ISO String
    strasse?: string;
    hausnummer?: string;
    plz?: string;
    ort?: string;
    email?: string;
    telefon?: string;
    mitgliedsart?: LookupValue;
    mitgliedsnummer?: string;
    status?: LookupValue;
    eintrittsdatum?: string; // Format: YYYY-MM-DD oder ISO String
    arbeitsgruppen?: LookupValue[];
    zeitschrift?: LookupValue;
    kontoinhaber?: string;
    iban?: string;
    sepa_mandat?: boolean;
  };
}

export interface Mitgliedsantraege {
  record_id: string;
  /** The API field. */
  created_at: string;
  updated_at: string | null;
  /** Alias of created_at, filled by the read helpers. The API sends
   *  snake_case only — reading `createdat` off a raw record yields
   *  undefined, which type-checks and then crashes at runtime. */
  createdat: string;
  updatedat: string | null;
  fields: {
    mitgliedsart?: LookupValue;
    nachweis?: string;
    foerderbetrag?: number;
    anrede?: LookupValue;
    vorname?: string;
    nachname?: string;
    geburtsdatum?: string; // Format: YYYY-MM-DD oder ISO String
    strasse?: string;
    plz?: string;
    ort?: string;
    email?: string;
    telefon?: string;
    erziehungsberechtigter_zustimmung?: boolean;
    erziehungsberechtigter_vorname?: string;
    erziehungsberechtigter_nachname?: string;
    erziehungsberechtigter_email?: string;
    familie_1_vorname?: string;
    familie_1_nachname?: string;
    familie_1_geburtsdatum?: string; // Format: YYYY-MM-DD oder ISO String
    familie_2_vorname?: string;
    familie_2_nachname?: string;
    familie_2_geburtsdatum?: string; // Format: YYYY-MM-DD oder ISO String
    familie_3_vorname?: string;
    familie_3_nachname?: string;
    familie_3_geburtsdatum?: string; // Format: YYYY-MM-DD oder ISO String
    familie_weitere?: string;
    arbeitsgruppen?: LookupValue[];
    zeitschrift?: LookupValue;
    spende?: number;
    kontoinhaber?: string;
    iban?: string;
    sepa_zustimmung?: boolean;
    jahresbeitrag?: number;
    satzung_akzeptiert?: boolean;
    datenschutz_akzeptiert?: boolean;
    mitglied?: RecordUrl; // applookup -> URL zu 'Mitglieder' Record
  };
}

export const APP_IDS = {
  MITGLIEDER: '6b12e8e7f2b8a3aa7f83684f',
  MITGLIEDSANTRAEGE: '6b12e8ea911914e683b2583b',
} as const;


export const LOOKUP_OPTIONS: Record<string, Record<string, {key: string, label: string}[]>> = {
  'mitglieder': {
    anrede: [{ key: "frau", get label() { return lookupLabel('mitglieder', 'anrede', "frau") ?? "Frau"; } }, { key: "herr", get label() { return lookupLabel('mitglieder', 'anrede', "herr") ?? "Herr"; } }, { key: "divers", get label() { return lookupLabel('mitglieder', 'anrede', "divers") ?? "Divers"; } }],
    mitgliedsart: [{ key: "einzel", get label() { return lookupLabel('mitglieder', 'mitgliedsart', "einzel") ?? "Einzelmitglied (60 € pro Jahr)"; } }, { key: "ermaessigt", get label() { return lookupLabel('mitglieder', 'mitgliedsart', "ermaessigt") ?? "Ermäßigt (30 € pro Jahr)"; } }, { key: "familie", get label() { return lookupLabel('mitglieder', 'mitgliedsart', "familie") ?? "Familie (90 € pro Jahr)"; } }, { key: "foerder", get label() { return lookupLabel('mitglieder', 'mitgliedsart', "foerder") ?? "Fördermitglied (ab 100 € pro Jahr)"; } }],
    status: [{ key: "beantragt", get label() { return lookupLabel('mitglieder', 'status', "beantragt") ?? "Beantragt"; } }, { key: "aktiv", get label() { return lookupLabel('mitglieder', 'status', "aktiv") ?? "Aktiv"; } }, { key: "beendet", get label() { return lookupLabel('mitglieder', 'status', "beendet") ?? "Beendet"; } }],
    arbeitsgruppen: [{ key: "amphibienschutz", get label() { return lookupLabel('mitglieder', 'arbeitsgruppen', "amphibienschutz") ?? "Amphibienschutz"; } }, { key: "streuobstwiesen", get label() { return lookupLabel('mitglieder', 'arbeitsgruppen', "streuobstwiesen") ?? "Streuobstwiesen"; } }, { key: "vogelzaehlung", get label() { return lookupLabel('mitglieder', 'arbeitsgruppen', "vogelzaehlung") ?? "Vogelzählung"; } }, { key: "umweltbildung", get label() { return lookupLabel('mitglieder', 'arbeitsgruppen', "umweltbildung") ?? "Umweltbildung"; } }, { key: "oeffentlichkeitsarbeit", get label() { return lookupLabel('mitglieder', 'arbeitsgruppen', "oeffentlichkeitsarbeit") ?? "Öffentlichkeitsarbeit"; } }],
    zeitschrift: [{ key: "gedruckt", get label() { return lookupLabel('mitglieder', 'zeitschrift', "gedruckt") ?? "Gedruckt"; } }, { key: "digital", get label() { return lookupLabel('mitglieder', 'zeitschrift', "digital") ?? "Nur digital"; } }],
  },
  'mitgliedsantraege': {
    mitgliedsart: [{ key: "einzel", get label() { return lookupLabel('mitgliedsantraege', 'mitgliedsart', "einzel") ?? "Einzelmitglied (60 € pro Jahr)"; } }, { key: "ermaessigt", get label() { return lookupLabel('mitgliedsantraege', 'mitgliedsart', "ermaessigt") ?? "Ermäßigt (30 € pro Jahr)"; } }, { key: "familie", get label() { return lookupLabel('mitgliedsantraege', 'mitgliedsart', "familie") ?? "Familie (90 € pro Jahr)"; } }, { key: "foerder", get label() { return lookupLabel('mitgliedsantraege', 'mitgliedsart', "foerder") ?? "Fördermitglied (ab 100 € pro Jahr)"; } }],
    anrede: [{ key: "frau", get label() { return lookupLabel('mitgliedsantraege', 'anrede', "frau") ?? "Frau"; } }, { key: "herr", get label() { return lookupLabel('mitgliedsantraege', 'anrede', "herr") ?? "Herr"; } }, { key: "divers", get label() { return lookupLabel('mitgliedsantraege', 'anrede', "divers") ?? "Divers"; } }],
    arbeitsgruppen: [{ key: "amphibienschutz", get label() { return lookupLabel('mitgliedsantraege', 'arbeitsgruppen', "amphibienschutz") ?? "Amphibienschutz"; } }, { key: "streuobstwiesen", get label() { return lookupLabel('mitgliedsantraege', 'arbeitsgruppen', "streuobstwiesen") ?? "Streuobstwiesen"; } }, { key: "vogelzaehlung", get label() { return lookupLabel('mitgliedsantraege', 'arbeitsgruppen', "vogelzaehlung") ?? "Vogelzählung"; } }, { key: "umweltbildung", get label() { return lookupLabel('mitgliedsantraege', 'arbeitsgruppen', "umweltbildung") ?? "Umweltbildung"; } }, { key: "oeffentlichkeitsarbeit", get label() { return lookupLabel('mitgliedsantraege', 'arbeitsgruppen', "oeffentlichkeitsarbeit") ?? "Öffentlichkeitsarbeit"; } }],
    zeitschrift: [{ key: "gedruckt", get label() { return lookupLabel('mitgliedsantraege', 'zeitschrift', "gedruckt") ?? "Gedruckt"; } }, { key: "digital", get label() { return lookupLabel('mitgliedsantraege', 'zeitschrift', "digital") ?? "Nur digital"; } }],
  },
};

// Optimistic LookupValue writes: never re-type a label — resolve the schema
// option instead (its label is a locale-aware getter; falls back to the key).
// WRONG: status: { key: 'offen', label: 'Offen' }   (frozen in one language)
// RIGHT: status: lookupOption('<appKey>', 'status', 'offen')
export function lookupOption(app: string, field: string, key: string): LookupValue {
  return LOOKUP_OPTIONS[app]?.[field]?.find(o => o.key === key) ?? { key, label: key };
}

export const FIELD_TYPES: Record<string, Record<string, string>> = {
  'mitglieder': {
    'hauptmitglied': 'applookup/select',
    'anrede': 'lookup/radio',
    'vorname': 'string/text',
    'nachname': 'string/text',
    'geburtsdatum': 'date/date',
    'strasse': 'string/text',
    'hausnummer': 'string/text',
    'plz': 'string/text',
    'ort': 'string/text',
    'email': 'string/email',
    'telefon': 'string/tel',
    'mitgliedsart': 'lookup/select',
    'mitgliedsnummer': 'string/text',
    'status': 'lookup/select',
    'eintrittsdatum': 'date/date',
    'arbeitsgruppen': 'multiplelookup/checkbox',
    'zeitschrift': 'lookup/radio',
    'kontoinhaber': 'string/text',
    'iban': 'string/text',
    'sepa_mandat': 'bool',
  },
  'mitgliedsantraege': {
    'mitgliedsart': 'lookup/radio',
    'nachweis': 'file',
    'foerderbetrag': 'number',
    'anrede': 'lookup/radio',
    'vorname': 'string/text',
    'nachname': 'string/text',
    'geburtsdatum': 'date/date',
    'strasse': 'string/text',
    'plz': 'string/text',
    'ort': 'string/text',
    'email': 'string/email',
    'telefon': 'string/tel',
    'erziehungsberechtigter_zustimmung': 'bool',
    'erziehungsberechtigter_vorname': 'string/text',
    'erziehungsberechtigter_nachname': 'string/text',
    'erziehungsberechtigter_email': 'string/email',
    'familie_1_vorname': 'string/text',
    'familie_1_nachname': 'string/text',
    'familie_1_geburtsdatum': 'date/date',
    'familie_2_vorname': 'string/text',
    'familie_2_nachname': 'string/text',
    'familie_2_geburtsdatum': 'date/date',
    'familie_3_vorname': 'string/text',
    'familie_3_nachname': 'string/text',
    'familie_3_geburtsdatum': 'date/date',
    'familie_weitere': 'string/textarea',
    'arbeitsgruppen': 'multiplelookup/checkbox',
    'zeitschrift': 'lookup/radio',
    'spende': 'number',
    'kontoinhaber': 'string/text',
    'iban': 'string/text',
    'sepa_zustimmung': 'bool',
    'jahresbeitrag': 'number',
    'satzung_akzeptiert': 'bool',
    'datenschutz_akzeptiert': 'bool',
    'mitglied': 'applookup/select',
  },
};

export const HUB_TOPOLOGY: Record<string, { field: string; entity: string }[]> = {
};

type StripLookup<T> = {
  [K in keyof T]: T[K] extends LookupValue | undefined ? string | LookupValue | undefined
    : T[K] extends LookupValue[] | undefined ? string[] | LookupValue[] | undefined
    : T[K];
};

// Helper Types for creating new records (lookup fields as plain strings for API)
export type CreateMitglieder = StripLookup<Mitglieder['fields']>;
export type CreateMitgliedsantraege = StripLookup<Mitgliedsantraege['fields']>;