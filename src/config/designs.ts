/**
 * designs — how each planned public page LOOKS, as data (public-page-design).
 *
 * Decided by the plan's design call from the owner's words and drawn by a renderer per shape
 * (`@/components/public/DesignedVote`, `@/components/public/DesignedEntry`); the page's workings are its generated hook
 * (`@/lib/journey/pages/<Page>`). A new look is new data here — no page code changes.
 */
export interface VoteDesign {
  /** a plain title block, or an invitation: a tinted band, the occasion first */
  head: 'plain' | 'invitation';
  /** a short line above the heading */
  eyebrow: string;
  /** the sentence under the heading ('' = the page's own description) */
  lead: string;
  /** fields of the link record shown in the head, in order */
  facts: string[];
  /** the sentence above the options */
  question: string;
  /** everybody's answers side by side · one large card per option · a dense list with a bar */
  options: 'matrix' | 'cards' | 'list';
  /** how the others show on an option */
  people: 'names' | 'count' | 'hidden';
  /** the visitor's name before the options or after them */
  names: 'first' | 'last';
  /** choice key → the page's own word for it */
  choiceLabels: Record<string, string>;
  send: string;
  thanks: string;
  another: string;
  /** the closed page: the result as the page, or the table with a note */
  closed: 'result' | 'table';
  closedTitle: string;
  closedNote: string;
}

/** slug → the design of a VOTING page. Empty when the plan has no such page. */
export const DESIGNS: Record<string, VoteDesign> = {};

/** How a page where a visitor makes ONE entry looks (shape `entry`). Decided by the plan's
 *  design call; what the page does not have (a fact, a field, a list, a code) is taken out. */
export interface EntryDesign {
  /** a plain title block, or an invitation: a tinted band, the occasion first */
  head: 'plain' | 'invitation';
  /** a short line above the heading */
  eyebrow: string;
  /** the sentence under the heading ('' = the page's own description) */
  lead: string;
  /** fields of the link record shown in the head, in order */
  facts: string[];
  /** the record the visitor answers about: its title large as the page's question · a card above the form */
  subject: 'statement' | 'card';
  /** the sentence above the form */
  question: string;
  /** every visitor field, in the page's order (the design orders, it never drops one) */
  fields: string[];
  /** field → the page's label / placeholder for it ('' or absent = the structure's label, none) */
  labels: Record<string, string>;
  placeholders: Record<string, string>;
  /** '' = the renderer's own words */
  send: string;
  thanks: string;
  another: string;
  /** the device code after sending: shown (the visitor finds the entry again) or not */
  code: 'show' | 'hide';
  /** the entries so far: the list · their number · nothing */
  entries: 'list' | 'count' | 'hidden';
  /** the form in steps (each with its heading and fields, every visitor field in exactly one); [] = one card */
  steps: Array<{ title: string; fields: string[] }>;
  /** a last step „Alles richtig?“ before the send */
  review: boolean;
}

/** slug → the design of an ENTRY page. Empty when the plan has no such page. */
export const ENTRY_DESIGNS: Record<string, EntryDesign> = {
  "mitgliedsantrag": {
    "head": "plain",
    "eyebrow": "Mitglied werden",
    "lead": "Werde in sechs kurzen Schritten Mitglied und hilf mit, unsere Natur zu schützen.",
    "facts": [],
    "subject": "card",
    "question": "",
    "fields": [
      "mitgliedsart",
      "nachweis",
      "foerderbetrag",
      "anrede",
      "vorname",
      "nachname",
      "geburtsdatum",
      "strasse",
      "plz",
      "ort",
      "email",
      "telefon",
      "erziehungsberechtigter_zustimmung",
      "erziehungsberechtigter_vorname",
      "erziehungsberechtigter_nachname",
      "erziehungsberechtigter_email",
      "familie_1_vorname",
      "familie_1_nachname",
      "familie_1_geburtsdatum",
      "familie_2_vorname",
      "familie_2_nachname",
      "familie_2_geburtsdatum",
      "familie_3_vorname",
      "familie_3_nachname",
      "familie_3_geburtsdatum",
      "familie_weitere",
      "arbeitsgruppen",
      "zeitschrift",
      "spende",
      "kontoinhaber",
      "iban",
      "sepa_zustimmung",
      "satzung_akzeptiert",
      "datenschutz_akzeptiert"
    ],
    "labels": {
      "mitgliedsart": "Welche Mitgliedschaft passt zu dir?",
      "nachweis": "Nachweis für die Ermäßigung (Foto oder PDF)",
      "foerderbetrag": "Dein Jahresbeitrag als Fördermitglied in € (ab 100)",
      "strasse": "Straße und Hausnummer",
      "telefon": "Telefon (optional)",
      "erziehungsberechtigter_zustimmung": "Ein Erziehungsberechtigter stimmt der Mitgliedschaft zu",
      "erziehungsberechtigter_vorname": "Vorname des Erziehungsberechtigten",
      "erziehungsberechtigter_nachname": "Nachname des Erziehungsberechtigten",
      "erziehungsberechtigter_email": "E-Mail des Erziehungsberechtigten",
      "familie_1_vorname": "Familienmitglied 1: Vorname",
      "familie_1_nachname": "Familienmitglied 1: Nachname",
      "familie_1_geburtsdatum": "Familienmitglied 1: Geburtsdatum",
      "familie_2_vorname": "Familienmitglied 2: Vorname",
      "familie_2_nachname": "Familienmitglied 2: Nachname",
      "familie_2_geburtsdatum": "Familienmitglied 2: Geburtsdatum",
      "familie_3_vorname": "Familienmitglied 3: Vorname",
      "familie_3_nachname": "Familienmitglied 3: Nachname",
      "familie_3_geburtsdatum": "Familienmitglied 3: Geburtsdatum",
      "familie_weitere": "Weitere Familienmitglieder",
      "arbeitsgruppen": "Bei welchen Arbeitsgruppen möchtest du mitmachen?",
      "zeitschrift": "Wie möchtest du unsere Mitgliederzeitschrift lesen?",
      "spende": "Freiwillige jährliche Spende in € (optional)"
    },
    "placeholders": {
      "foerderbetrag": "100",
      "geburtsdatum": "TT.MM.JJJJ",
      "strasse": "Musterweg 12",
      "email": "name@beispiel.de",
      "erziehungsberechtigter_email": "name@beispiel.de",
      "familie_1_geburtsdatum": "TT.MM.JJJJ",
      "familie_2_geburtsdatum": "TT.MM.JJJJ",
      "familie_3_geburtsdatum": "TT.MM.JJJJ",
      "familie_weitere": "Pro Zeile: Vorname, Nachname, Geburtsdatum",
      "spende": "0",
      "kontoinhaber": "Vor- und Nachname",
      "iban": "DE00 0000 0000 0000 0000 00"
    },
    "send": "Mitgliedsantrag absenden",
    "thanks": "Danke für deinen Antrag, wir melden uns nach der Prüfung.",
    "another": "",
    "code": "hide",
    "entries": "hidden",
    "steps": [],
    "review": true
  }
};

/** How a page visitors only READ looks (shape `list`: a directory, a map, the dates). Decided by the plan's
 *  design call, held against the page's columns before the code (`page_hooks.list_design`). */
export interface ListDesign {
  head: 'plain' | 'invitation';
  eyebrow: string;
  lead: string;
  /** cards · a dense list · a map (only a page that lists a place) */
  view: 'cards' | 'list' | 'map';
  /** the field that names a record */
  title: string;
  /** further listed fields, in order */
  details: string[];
  /** listed choice fields a visitor narrows by */
  filters: string[];
  /** a search box over the listed text fields */
  search: boolean;
  /** the sentence when nothing is to show ('' = the renderer's own) */
  empty: string;
}

/** slug → the design of a LIST page. Empty when the plan has no such page. */
export const LIST_DESIGNS: Record<string, ListDesign> = {};

/**
 * A page's design as an ORDERED BLOCK LIST (S1c of the building-block design). Today every page has one
 * block — its shape's design from the maps above (the data); the list is derived from them. `custom` is the
 * reserved place for a section an agent writes behind a fixed contract — nothing draws it yet.
 */
export type DesignBlock =
  | { type: 'vote'; design: VoteDesign }
  | { type: 'entry'; design: EntryDesign }
  | { type: 'list'; design: ListDesign }
  | { type: 'display'; entity: string; design: DisplayDesign }
  | { type: 'custom'; component: string };

/** How a DISPLAY LIST looks (K1: a list the visitor reads next to the page's main part). */
export interface DisplayDesign {
  /** the block's heading (the list's name) */
  heading: string;
  /** a dense list · cards */
  view: 'list' | 'cards';
  /** the field that names a record */
  title: string;
  /** the further columns the plan names, in the plan's order */
  details: string[];
  /** the date field the records are ordered by (the door does not sort), null = the time they were made */
  sort: string | null;
  /** the sentence when nothing is to show ('' = the block's own) */
  empty: string;
  /** reference columns shown by NAME: column → the listed entity and its naming field (a list the page reads anyway) */
  refs?: Record<string, { entity: string; title: string }>;
  /** on a page opened for ONE record of its link: the list's reference to that record — only its rows are shown */
  per?: string;
}

/** slug → the page's display lists, in the plan's order. Empty when no page has one. */
export const DISPLAYS: Record<string, Array<{ entity: string; design: DisplayDesign }>> = {};

/** slug → the page's blocks, in drawing order. */
const MAIN_BLOCKS: Record<string, DesignBlock[]> = {
  ...Object.fromEntries(Object.entries(DESIGNS).map(([slug, design]) => [slug, [{ type: 'vote' as const, design }]])),
  ...Object.fromEntries(Object.entries(ENTRY_DESIGNS).map(([slug, design]) => [slug, [{ type: 'entry' as const, design }]])),
  ...Object.fromEntries(Object.entries(LIST_DESIGNS).map(([slug, design]) => [slug, [{ type: 'list' as const, design }]])),
};
export const PAGE_BLOCKS: Record<string, DesignBlock[]> = Object.fromEntries(Object.entries(MAIN_BLOCKS).map(([slug, blocks]) => [
  slug, [...blocks, ...(DISPLAYS[slug] ?? []).map(d => ({ type: 'display' as const, entity: d.entity, design: d.design }))],
]));
