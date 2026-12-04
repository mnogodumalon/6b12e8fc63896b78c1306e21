// Auto-generated. Per-entity form-enhancements config for "Mitglieder".
// Written by the backend form polish (app/services/form_polish.py) from the
// generator's manifest; scripts/parse-formulas.mjs expands the formula strings.
// Schema: see ./types.ts.

import type { FormEnhancements } from './types';

export const formEnhancements: FormEnhancements = {
  fieldOrder: ["anrede", {"row": ["vorname", "nachname"], "cols": "1fr 1fr"}, "geburtsdatum", {"row": ["strasse", "hausnummer"], "cols": "3fr 1fr"}, {"row": ["plz", "ort"], "cols": "1fr 2fr"}, {"row": ["email", "telefon"], "cols": "1fr 1fr"}, {"row": ["mitgliedsart", "status"], "cols": "1fr 1fr"}, {"row": ["mitgliedsnummer", "eintrittsdatum"], "cols": "1fr 1fr"}, "zeitschrift", "arbeitsgruppen", "hauptmitglied", {"row": ["kontoinhaber", "iban"], "cols": "1fr 2fr"}, "sepa_mandat"],
  defaults: {
    'eintrittsdatum': { kind: 'today' },
    'status': { kind: 'lookup', key: 'aktiv', label: 'Aktiv' },
  },
  computed: {},
};

export const computedDeps: Record<string, string[]> = {};
export const computedApplookupRefs: Record<string, {lookupKey: string}[]> = {};
