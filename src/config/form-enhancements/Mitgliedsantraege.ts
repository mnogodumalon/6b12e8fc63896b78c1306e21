// Auto-generated. Per-entity form-enhancements config for "Mitgliedsanträge".
// Written by the backend form polish (app/services/form_polish.py) from the
// generator's manifest; scripts/parse-formulas.mjs expands the formula strings.
// Schema: see ./types.ts.

import type { FormEnhancements } from './types';

export const formEnhancements: FormEnhancements = {
  fieldOrder: ["anrede", {"row": ["vorname", "nachname"], "cols": "1fr 1fr"}, "geburtsdatum", "strasse", {"row": ["plz", "ort"], "cols": "1fr 2fr"}, "email", "telefon", "mitgliedsart", "foerderbetrag", "zeitschrift", "kontoinhaber", "iban", "spende", "jahresbeitrag", "sepa_zustimmung", "satzung_akzeptiert", "datenschutz_akzeptiert", "erziehungsberechtigter_zustimmung", {"row": ["erziehungsberechtigter_vorname", "erziehungsberechtigter_nachname"], "cols": "1fr 1fr"}, "erziehungsberechtigter_email", {"row": ["familie_1_vorname", "familie_1_nachname"], "cols": "1fr 1fr"}, "familie_1_geburtsdatum", {"row": ["familie_2_vorname", "familie_2_nachname"], "cols": "1fr 1fr"}, "familie_2_geburtsdatum", {"row": ["familie_3_vorname", "familie_3_nachname"], "cols": "1fr 1fr"}, "familie_3_geburtsdatum", "familie_weitere", "arbeitsgruppen", "mitglied"],
  defaults: {
    'zeitschrift': { kind: 'lookup', key: 'digital', label: 'Nur digital' },
  },
  computed: {},
};

export const computedDeps: Record<string, string[]> = {};
export const computedApplookupRefs: Record<string, {lookupKey: string}[]> = {};
