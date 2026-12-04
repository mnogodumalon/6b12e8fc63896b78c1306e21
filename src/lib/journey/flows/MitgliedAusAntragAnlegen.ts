/**
 * useMitgliedAusAntragAnlegenFlow — the plumbing of the flow « Mitglied aus Antrag anlegen », generated from the plan.
 *
 * Writes `mitglieder`: asks `anrede`, `vorname`, `nachname`, `geburtsdatum`, `strasse`, `hausnummer`, `plz`, `ort`, `email`, `telefon`, `mitgliedsart`, `arbeitsgruppen`, `zeitschrift`, `kontoinhaber`, `iban`, `sepa_mandat`; sets `status` itself.
Writes `mitglieder` (only when the person fills it) SEVERAL times — one record per entry of `flow.lists.mitglieder2`; the form is the editor of one entry: asks `anrede`, `vorname`, `nachname`, `geburtsdatum`, `strasse`, `hausnummer`, `plz`, `ort`, `email`; sets `mitgliedsart`, `status` itself; links `hauptmitglied` ← the created `mitglieder`.
Changes `mitgliedsantraege`: the record to change is picked (`flow.pick('mitgliedsantraege')`), the form is prefilled with its values; ; links `mitglied` ← the created `mitglieder`.
 * The hook OWNS: the form(s) with exactly these fields and the plan's required
 * ingredients, one record search per picked field (columns and filter from
 * the plan), and the submit plan with its fixed and derived values. A page
 * that only calls `flow.submit.run()` cannot write a field the plan does not
 * know — there is no way to spell it.
 *
 * YOU decide what a person notices, through the options:
 *   steps     which wizard step asks which field (default: one step per pick,
 *             then one for the typed fields, then "Prüfen" = step 3)
 *   items     how a search hit is displayed per pick (title, subtitle, status …)
 *   initial   prefills for typed fields
 *   messages  the sentence for an empty required field, per field
 *
 *   Lists (several records of one entity per run): `flow.lists.<key>` holds the
 *   entries — `add()` validates the editor form and takes its values as one more
 *   record, `remove(id)`, `edit(id)` (back into the editor), `entries`, `count`.
 *   Render the editor's fields INSIDE <ListEntries list={flow.lists.<key>}> (the
 *   block adds „Hinzufügen“ and the entry list); „Weiter“ on that step takes a
 *   filled editor as one more entry and needs at least one entry.
 *
 *   const flow = useMitgliedAusAntragAnlegenFlow({
 *     steps: { mitgliedsantraege: 1, anrede: 2, vorname: 2, nachname: 2, geburtsdatum: 2, strasse: 2, hausnummer: 2, plz: 2, ort: 2, email: 2, telefon: 2, mitgliedsart: 2, arbeitsgruppen: 2, zeitschrift: 2, kontoinhaber: 2, iban: 2, sepa_mandat: 2 },
 *     items: { mitgliedsantraege: r => ({ id: r.id, title: fieldText(r, 'vorname') }) },
 *   });
 *   <IntentWizardShell forms={flow.forms} draftKey={flow.draftKey} …>
 *     // the record this flow changes: <EntitySelectStep {...flow.picks.mitgliedsantraege.select} {...flow.pick('mitgliedsantraege')} />
 *     <Bound form={flow.forms.mitglieder} name="anrede" />
 *     <Bound form={flow.forms.mitglieder} name="vorname" />
 *     <Bound form={flow.forms.mitglieder} name="nachname" />
 *     <Bound form={flow.forms.mitglieder} name="geburtsdatum" />
 *     <Bound form={flow.forms.mitglieder} name="strasse" />
 *     <Bound form={flow.forms.mitglieder} name="hausnummer" />
 *     <Bound form={flow.forms.mitglieder} name="plz" />
 *     <Bound form={flow.forms.mitglieder} name="ort" />
 *     <Bound form={flow.forms.mitglieder} name="email" />
 *     <Bound form={flow.forms.mitglieder} name="telefon" />
 *     <Bound form={flow.forms.mitglieder} name="mitgliedsart" />
 *     <Bound form={flow.forms.mitglieder} name="arbeitsgruppen" />
 *     <Bound form={flow.forms.mitglieder} name="zeitschrift" />
 *     <Bound form={flow.forms.mitglieder} name="kontoinhaber" />
 *     <Bound form={flow.forms.mitglieder} name="iban" />
 *     <Bound form={flow.forms.mitglieder} name="sepa_mandat" />
 *     <ListEntries list={flow.lists.mitglieder2}><Bound form={flow.forms.mitglieder2} name="anrede" /><Bound form={flow.forms.mitglieder2} name="vorname" /><Bound form={flow.forms.mitglieder2} name="nachname" /><Bound form={flow.forms.mitglieder2} name="geburtsdatum" /><Bound form={flow.forms.mitglieder2} name="strasse" /><Bound form={flow.forms.mitglieder2} name="hausnummer" /><Bound form={flow.forms.mitglieder2} name="plz" /><Bound form={flow.forms.mitglieder2} name="ort" /><Bound form={flow.forms.mitglieder2} name="email" /></ListEntries>
 *     <StepNav onNext={() => flow.validateStep(n)} />
 *     {!flow.submit.done && <SummaryStep forms={flow.formList} submit={flow.submit} />}
 *     {flow.submit.result && <SuccessStep result={flow.submit.result} forms={flow.formList} submit={flow.submit} />}
 *   </IntentWizardShell>
 */
import { useEffect, useRef, useState } from 'react';
import { readJourneyExtra, writeJourneyExtra } from '@/lib/journey/draft';
import { DOOR_PARENTS, nounOne } from '@/config/plan';
import { syncDoorsAfterWrite } from '@/lib/publicDoors';
import {
  useStepForm, useJourneySubmit, useRecordSearch,
  fieldText, fieldLookup, fieldLookups, fieldNumber, fieldDate, fieldRef,
  todayIso, nowIso, isEmptyValue, policyFixedValue, withPickPolicy, usePolicyVersion,  type StepForm, type JourneyRecord, type RefContext, type SelectItemLike, type FormValues, type PlanStep, type PlanContext, type SummaryItem,} from '@/lib/journey';
import { servicePort } from '@/services/journeyPort';
import { readOnly } from '@/lib/journey/port';
import { requestWizardStep } from '@/lib/journey/useStepForm';
import { reportReadFailure } from '@/lib/journey/readFailures';
import { pickHint, whereSentence, type PickWhere } from '@/lib/journey/policy';
import { labelOf, optionsOf, type EntityKey } from '@/lib/journey/rules';
import { entityLabel } from '@/lib/journey/rules';

export type MitgliedAusAntragAnlegenFieldKey = 'anrede' | 'arbeitsgruppen' | 'email' | 'geburtsdatum' | 'hausnummer' | 'iban' | 'kontoinhaber' | 'mitgliedsantraege' | 'mitgliedsart' | 'nachname' | 'ort' | 'plz' | 'sepa_mandat' | 'strasse' | 'telefon' | 'vorname' | 'zeitschrift';

export interface MitgliedAusAntragAnlegenForms {
  mitglieder: StepForm<'mitglieder'>;
  mitglieder2: StepForm<'mitglieder'>;
  mitgliedsantraege: StepForm<'mitgliedsantraege'>;
}

// Alias so the option generics stay readable.
type Key = MitgliedAusAntragAnlegenFieldKey;

export interface MitgliedAusAntragAnlegenFlowOptions {
  /** field → wizard step that asks it; drives „Ändern“ links and answer chips. */
  steps?: Partial<Record<Key, number>>;
  initial?: Partial<Record<Key, unknown>>;
  messages?: Partial<Record<Key, string>>;
  /** How a search hit reads — the card's title/subtitle/status per pick. */
  items?: {
    mitgliedsantraege?: (record: JourneyRecord, ctx: RefContext) => SelectItemLike;
  };
  /** A page-side narrowing per pick, on top of the plan's filter (J-3): the
   *  questions of the picked event, the open ones — `r => fieldRef(r, 'veranstaltung') === eventId`. */
  where?: {
    mitgliedsantraege?: (record: JourneyRecord) => boolean;
  };
  /** The plan's checks BEFORE the write (custom-block spec, step 2: they had no way into the send — the page may
   *  not call useJourneySubmit next to its hook): fresh reads, the sentence that refuses, or null. */
  check?: (ctx: PlanContext) => Promise<string | null | undefined> | string | null | undefined;
}

/** One entry of a list the flow creates several records from (`flow.lists.<key>`). */
export interface ListEntry { id: string; values: FormValues; labels: Record<string, string>; rows: SummaryItem[] }

const DEFAULT_STEPS: Record<string, number> = {"anrede": 2, "arbeitsgruppen": 2, "email": 2, "geburtsdatum": 2, "hausnummer": 2, "iban": 2, "kontoinhaber": 2, "mitgliedsantraege": 1, "mitgliedsart": 2, "nachname": 2, "ort": 2, "plz": 2, "sepa_mandat": 2, "strasse": 2, "telefon": 2, "vorname": 2, "zeitschrift": 2};
/** The door a page of this flow reads through — one stable object, no write on it. */
const flowReadPort = readOnly(servicePort);

export const MITGLIEDAUSANTRAGANLEGEN_REVIEW_STEP = 3;

function fromPick<T>(pick: { recordOf(id: string): JourneyRecord | undefined }, form: StepForm, field: string, read: (r: JourneyRecord) => T): T | undefined {
  const id = form.get(field);
  const rec = typeof id === 'string' && id ? pick.recordOf(id) : undefined;
  return rec ? read(rec) : undefined;
}
// local calendar day — the ISO-string of a Date is UTC and flips the date in the evening (J-7)
function isoDaysFromToday(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

// Returns T, not Partial<T>: a Record's index signature is already "maybe
// absent", and Partial<Record<string, string>> does not assign to the
// Record<string, string> useStepForm wants (tsc, live 23.09.2026 — eight
// errors, one per hook, caught only in the sandbox build).
function only<T extends Record<string, unknown>>(obj: T | undefined, keys: string[]): T | undefined {
  if (!obj) return undefined;
  const out: Record<string, unknown> = {};
  for (const k of keys) if (k in obj) out[k] = obj[k];
  return out as T;
}

function hasValues(form: StepForm): boolean {
  return form.keys.some(k => !isEmptyValue(form.values[k]));
}
// The picked record as `?record=<id>` in the address — a reload or a shared
// address opens the flow on the same record (J-8). replaceState: no navigation.
function mirrorRecordParam(id: string | null): void {
  try {
    const [base, query = ''] = window.location.hash.split('?');
    const q = new URLSearchParams(query);
    if (id) q.set('record', id); else q.delete('record');
    const qs = q.toString();
    window.history.replaceState(window.history.state, '', `${window.location.pathname}${window.location.search}${base}${qs ? `?${qs}` : ''}`);
  } catch {
    /* ignore */
  }
}

export function useMitgliedAusAntragAnlegenFlow(options: MitgliedAusAntragAnlegenFlowOptions = {}) {
  const steps = { ...DEFAULT_STEPS, ...(options.steps ?? {}) } as Record<string, number>;
  const [mitgliedsantraegeTargetId, setMitgliedsantraegeTargetId] = useState<string | null>(null);
  const mitglieder = useStepForm('mitglieder', {
    fields: ["anrede", "vorname", "nachname", "geburtsdatum", "strasse", "hausnummer", "plz", "ort", "email", "telefon", "mitgliedsart", "arbeitsgruppen", "zeitschrift", "kontoinhaber", "iban", "sepa_mandat"],
    steps: only(steps, ["anrede", "vorname", "nachname", "geburtsdatum", "strasse", "hausnummer", "plz", "ort", "email", "telefon", "mitgliedsart", "arbeitsgruppen", "zeitschrift", "kontoinhaber", "iban", "sepa_mandat"]) as Record<string, number>,
    initial: only(options.initial as FormValues | undefined, ["anrede", "vorname", "nachname", "geburtsdatum", "strasse", "hausnummer", "plz", "ort", "email", "telefon", "mitgliedsart", "arbeitsgruppen", "zeitschrift", "kontoinhaber", "iban", "sepa_mandat"]),
    messages: only(options.messages as Record<string, string> | undefined, ["anrede", "vorname", "nachname", "geburtsdatum", "strasse", "hausnummer", "plz", "ort", "email", "telefon", "mitgliedsart", "arbeitsgruppen", "zeitschrift", "kontoinhaber", "iban", "sepa_mandat"]),
  });
  const mitglieder2 = useStepForm('mitglieder', {
    fields: ["anrede", "vorname", "nachname", "geburtsdatum", "strasse", "hausnummer", "plz", "ort", "email"],
    steps: only(steps, ["anrede", "vorname", "nachname", "geburtsdatum", "strasse", "hausnummer", "plz", "ort", "email"]) as Record<string, number>,
    initial: only(options.initial as FormValues | undefined, ["anrede", "vorname", "nachname", "geburtsdatum", "strasse", "hausnummer", "plz", "ort", "email"]),
    messages: only(options.messages as Record<string, string> | undefined, ["anrede", "vorname", "nachname", "geburtsdatum", "strasse", "hausnummer", "plz", "ort", "email"]),
  });
  const mitgliedsantraege = useStepForm('mitgliedsantraege', {
    fields: [],
    steps: only(steps, []) as Record<string, number>,
    initial: only(options.initial as FormValues | undefined, []),
    messages: only(options.messages as Record<string, string> | undefined, []),
  });
  const [mitglieder2Entries, setMitglieder2Entries] = useState<ListEntry[]>(() => readJourneyExtra<ListEntry[]>('mitglied-aus-antrag-anlegen', 'list:mitglieder2') ?? []);
  useEffect(() => { writeJourneyExtra('mitglied-aus-antrag-anlegen', 'list:mitglieder2', mitglieder2Entries.length ? mitglieder2Entries : null); }, [mitglieder2Entries]);
  const forms: MitgliedAusAntragAnlegenForms = { mitglieder, mitglieder2, mitgliedsantraege };
  // the editor of a list is not a record of its own: the review and the success
  // page read the entries (PlanStep.review), never the half-filled editor
  const formList: StepForm[] = [mitglieder, mitgliedsantraege];
  const allForms: StepForm[] = [mitglieder, mitglieder2, mitgliedsantraege];
  // The owner's rules after the build (intent-policies.json): a fixed value
  // for a field this flow sets itself, a narrower or wider pick — read at
  // render time, so a change works on the running application.
  usePolicyVersion();
  const searches = {
    mitgliedsantraege: useRecordSearch(servicePort, 'mitgliedsantraege', withPickPolicy('mitgliedsantraege', {
      searchFields: ["vorname", "nachname", "email"] as never,
      filter: "r.v_mitglied is None",
      where: (r: JourneyRecord) => (isEmptyValue(r.fields["mitglied"])) && (options.where?.mitgliedsantraege?.(r) ?? true),
      toItem: options.items?.mitgliedsantraege as never,
      includeTaken: true,
    })),
  };
  // Whether a pick offers „Neu anlegen“ is the plan's call: off for the record
  // this flow changes, for multi picks, for a catalogue entity and for an
  // entity with its own flow. The page spreads `.select` and writes no `create=`.
  // what the person sees under the search field: the rule that narrows the
  // pick (the owner's, else the plan's) — and the link that changes it
  const hintFor = (key: string, entity: EntityKey, planned: PickWhere | null) => pickHint(key, planned,
    w => whereSentence(w, f => labelOf(entity, f), (f, v) => optionsOf(entity, f).find(o => o.key === String(v))?.label ?? String(v)),
    `#/verwaltung/anwendung?line=intent:mitglied-aus-antrag-anlegen:read:${entity}`);
  // a fixed value the flow sets itself, as a review row with the link that changes it
  const setting = (entity: EntityKey, field: string, value: unknown): SummaryItem => ({
    key: `setting:${entity}.${field}`, label: labelOf(entity, field),
    value: optionsOf(entity, field).find(o => o.key === String(value))?.label ?? String(value ?? ''),
    href: `#/verwaltung/anwendung?line=intent:mitglied-aus-antrag-anlegen:write:${entity}.${field}`,
  });
  const picks = {
    mitgliedsantraege: { ...searches.mitgliedsantraege, select: { ...searches.mitgliedsantraege.select, create: false as boolean, hint: hintFor('mitgliedsantraege', 'mitgliedsantraege', {"conditions": [{"field": "mitglied", "op": "empty"}], "mode": "all"} as PickWhere | null) } },
  };

  const mitglieder2Filled = hasValues(mitglieder2);
  // Lists — several records of one entity in one run („ein paar Termine“): the
  // editor form takes one entry at a time, `add()` validates it and puts it on
  // the list, the plan creates one record per entry (02.11.2026: the wish said
  // several, the flow made exactly one and nobody reported the difference)
  const lists = {
    mitglieder2: {
      entries: mitglieder2Entries,
      count: mitglieder2Entries.length,
      label: nounOne('mitglieder', entityLabel('mitglieder')),
      /** Validates the editor and takes its values as one more `mitglieder`; false when a required field is empty. */
      add: (): boolean => {
        if (!mitglieder2.validate()) return false;
        const rows = mitglieder2.summary().filter(r => r.value !== '—');
        const id = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
        // the snapshot is taken HERE, never inside the updater: React may run the updater in the
        // next render, after reset() below emptied the editor — and payload() reads the latest
        // values (EF-38), so every entry arrived without its dates (EF-41, Doodle KB 5)
        const values = mitglieder2.payload();
        const labels = { ...mitglieder2.labels };
        setMitglieder2Entries(list => [...list, { id, values, labels, rows }]);
        mitglieder2.reset();
        return true;
      },
      remove: (id: string) => setMitglieder2Entries(list => list.filter(e => e.id !== id)),
      /** Takes an entry back into the editor to change it. */
      edit: (id: string) => {
        const e = mitglieder2Entries.find(x => x.id === id);
        if (!e) return;
        setMitglieder2Entries(list => list.filter(x => x.id !== id));
        mitglieder2.reset(e.values, e.labels);
      },
    },
  };
  const plan: PlanStep[] = [
    {
      key: 'mitglieder', entity: 'mitglieder', form: mitglieder, label: nounOne('mitglieder', entityLabel('mitglieder')), primary: true,
      values: (): FormValues => ({
        status: policyFixedValue('mitglieder', 'status') ?? "beantragt",
      }),

      // the review shows what this step sets itself — changeable on „Deine Anwendung“, not here
      settings: () => [setting('mitglieder', 'status', policyFixedValue('mitglieder', 'status') ?? "beantragt")],

      // the planner's assumptions that first act here — shown once with „Passt“ / „ändern“
      notices: () => [{"assumed": "fortlaufende Zahlen", "id": "mitgliedsnummer-format", "question": "Welches Format hat die Mitgliedsnummer?"}, {"assumed": "die Gesch\u00e4ftsstelle", "id": "hausnummer-trennung", "question": "Wer trennt Stra\u00dfe und Hausnummer beim Anlegen?"}],
    },
    ...mitglieder2Entries.map((entry, i) => ({
      key: `mitglieder2:${entry.id}`, entity: 'mitglieder', label: `${nounOne('mitglieder', entityLabel('mitglieder'))} ${i + 1}`,
      needs: ['mitglieder'],
      link: { hauptmitglied: 'mitglieder' },
      values: (): FormValues => ({
        ...entry.values,
        mitgliedsart: policyFixedValue('mitglieder', 'mitgliedsart') ?? "familie",
        status: policyFixedValue('mitglieder', 'status') ?? "beantragt",
      }),
      // the review lists every entry („1. Termin: …“); „Ändern“ leads back to the list's step
      review: () => entry.rows.map(r => ({ ...r, key: `mitglieder2:${entry.id}:${r.key}`, label: `${i + 1}. ${r.label}`, step: steps[r.key] })),
    } as PlanStep)),
    {
      key: 'mitgliedsantraege', entity: 'mitgliedsantraege', form: mitgliedsantraege, label: nounOne('mitgliedsantraege', entityLabel('mitgliedsantraege')),
      updates: () => mitgliedsantraegeTargetId ?? undefined,
      // the review names the record this step changes; "Ändern" leads back to its pick
      target: () => mitgliedsantraegeTargetId
        ? { key: 'target:mitgliedsantraege', label: nounOne('mitgliedsantraege', entityLabel('mitgliedsantraege')), value: picks.mitgliedsantraege.labelOf(mitgliedsantraegeTargetId) ?? mitgliedsantraegeTargetId, step: steps.mitgliedsantraege }
        : undefined,      needs: ['mitglieder'],
      link: { mitglied: 'mitglieder' },
    },
  ];

  const submit = useJourneySubmit(servicePort, plan, { draftKey: 'mitglied-aus-antrag-anlegen', ...(options.check ? { check: options.check } : {}), onSuccess: (r) => {
    // EF-51: a created or changed parent record keeps its pair of doors in step (made, closed, reopened)
    for (const [k, rec] of Object.entries(r.records)) {
      const ent = plan.find(s => s.key === k)?.entity;
      if (ent && Object.values(DOOR_PARENTS).some(d => d.entity === ent)) void syncDoorsAfterWrite(ent, rec.id, rec.fields);
    }
  } });

  // A typed field the plan prefills from the picked record (`user:from_pick`),
  // still the person's to change: filled once, only while empty (PV-12)
  const prefillFrom = (pickKey: string, rec: JourneyRecord) => {
    void pickKey; void rec;
  };

  // Opened with `?<field>=<value>` for a field this flow asks — a dashboard
  // link that pre-picks the event, a form that hands the question on (J-2):
  // a typed field takes the value while it is empty (a draft wins), a pick
  // loads the record, takes it into the pick and selects it WITH its name.
  // `initial` with a bare record id gets its name the same way.
  const [linkedParams] = useState(() => new URLSearchParams(window.location.hash.split('?')[1] ?? ''));
  useEffect(() => {
    let on = true;
    const coerce = (form: StepForm, key: string, raw: string): unknown => {
      const kind = form.rules[key]?.kind;
      if (kind === 'number') { const n = Number(raw); return Number.isFinite(n) ? n : raw; }
      if (kind === 'bool') return raw === 'true' || raw === '1' || raw === 'ja';
      return raw;
    };
    { const v = linkedParams.get('anrede'); if (v !== null && isEmptyValue(mitglieder.get('anrede'))) (mitglieder.set as (k: string, v: unknown) => void)('anrede', coerce(mitglieder, 'anrede', v)); }
    { const v = linkedParams.get('vorname'); if (v !== null && isEmptyValue(mitglieder.get('vorname'))) (mitglieder.set as (k: string, v: unknown) => void)('vorname', coerce(mitglieder, 'vorname', v)); }
    { const v = linkedParams.get('nachname'); if (v !== null && isEmptyValue(mitglieder.get('nachname'))) (mitglieder.set as (k: string, v: unknown) => void)('nachname', coerce(mitglieder, 'nachname', v)); }
    { const v = linkedParams.get('geburtsdatum'); if (v !== null && isEmptyValue(mitglieder.get('geburtsdatum'))) (mitglieder.set as (k: string, v: unknown) => void)('geburtsdatum', coerce(mitglieder, 'geburtsdatum', v)); }
    { const v = linkedParams.get('strasse'); if (v !== null && isEmptyValue(mitglieder.get('strasse'))) (mitglieder.set as (k: string, v: unknown) => void)('strasse', coerce(mitglieder, 'strasse', v)); }
    { const v = linkedParams.get('hausnummer'); if (v !== null && isEmptyValue(mitglieder.get('hausnummer'))) (mitglieder.set as (k: string, v: unknown) => void)('hausnummer', coerce(mitglieder, 'hausnummer', v)); }
    { const v = linkedParams.get('plz'); if (v !== null && isEmptyValue(mitglieder.get('plz'))) (mitglieder.set as (k: string, v: unknown) => void)('plz', coerce(mitglieder, 'plz', v)); }
    { const v = linkedParams.get('ort'); if (v !== null && isEmptyValue(mitglieder.get('ort'))) (mitglieder.set as (k: string, v: unknown) => void)('ort', coerce(mitglieder, 'ort', v)); }
    { const v = linkedParams.get('email'); if (v !== null && isEmptyValue(mitglieder.get('email'))) (mitglieder.set as (k: string, v: unknown) => void)('email', coerce(mitglieder, 'email', v)); }
    { const v = linkedParams.get('telefon'); if (v !== null && isEmptyValue(mitglieder.get('telefon'))) (mitglieder.set as (k: string, v: unknown) => void)('telefon', coerce(mitglieder, 'telefon', v)); }
    { const v = linkedParams.get('mitgliedsart'); if (v !== null && isEmptyValue(mitglieder.get('mitgliedsart'))) (mitglieder.set as (k: string, v: unknown) => void)('mitgliedsart', coerce(mitglieder, 'mitgliedsart', v)); }
    { const v = linkedParams.get('arbeitsgruppen'); if (v !== null && isEmptyValue(mitglieder.get('arbeitsgruppen'))) (mitglieder.set as (k: string, v: unknown) => void)('arbeitsgruppen', coerce(mitglieder, 'arbeitsgruppen', v)); }
    { const v = linkedParams.get('zeitschrift'); if (v !== null && isEmptyValue(mitglieder.get('zeitschrift'))) (mitglieder.set as (k: string, v: unknown) => void)('zeitschrift', coerce(mitglieder, 'zeitschrift', v)); }
    { const v = linkedParams.get('kontoinhaber'); if (v !== null && isEmptyValue(mitglieder.get('kontoinhaber'))) (mitglieder.set as (k: string, v: unknown) => void)('kontoinhaber', coerce(mitglieder, 'kontoinhaber', v)); }
    { const v = linkedParams.get('iban'); if (v !== null && isEmptyValue(mitglieder.get('iban'))) (mitglieder.set as (k: string, v: unknown) => void)('iban', coerce(mitglieder, 'iban', v)); }
    { const v = linkedParams.get('sepa_mandat'); if (v !== null && isEmptyValue(mitglieder.get('sepa_mandat'))) (mitglieder.set as (k: string, v: unknown) => void)('sepa_mandat', coerce(mitglieder, 'sepa_mandat', v)); }
    return () => { on = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per link
  }, []);

  /** The record(s) this flow CHANGES: picked through {...flow.picks.<entity>.select} {...flow.pick('<entity>')};
   *  picking prefills the form with the record's current values, and the plan step updates that record. */
  const targets = {
    mitgliedsantraege: {
      selectedId: mitgliedsantraegeTargetId,
      onSelect: (id: string) => {
        setMitgliedsantraegeTargetId(id);
        const rec = picks.mitgliedsantraege.recordOf(id);
        if (rec) mitgliedsantraege.reset({ });
        // survives a reload: in the draft's side data, and as `?record=` in the address (J-8)
        writeJourneyExtra('mitglied-aus-antrag-anlegen', 'target:mitgliedsantraege', id);
        mirrorRecordParam(id);
      },
      get record(): JourneyRecord | undefined { return mitgliedsantraegeTargetId ? picks.mitgliedsantraege.recordOf(mitgliedsantraegeTargetId) : undefined; },
    },
  };
  // Opened for one record — `#/intents/mitglied-aus-antrag-anlegen?record=<id>`, the dashboard's
  // flowActionFor(): that record is the one to change. Loaded, taken into the
  // pick and selected — when this flow may change it at all (the pick's rule).
  // After a reload the pick comes back the same way: from the address, else
  // from the draft's side data (J-8).
  const [linkedId] = useState(() => new URLSearchParams(window.location.hash.split('?')[1] ?? '').get('record')
    ?? readJourneyExtra<string>('mitglied-aus-antrag-anlegen', 'target:mitgliedsantraege'));
  useEffect(() => {
    if (!linkedId) return;
    let on = true;
    void servicePort.get('mitgliedsantraege', linkedId).then(rec => {
      if (!on || !rec || !((r: JourneyRecord) => isEmptyValue(r.fields["mitglied"]))(rec)) return;
      reportReadFailure('mitglied-aus-antrag-anlegen:linked', null);
      picks.mitgliedsantraege.adopt(rec);
      targets.mitgliedsantraege.onSelect(rec.id);
      // the link named the record — start after the steps that pick it, without the start screen
      const after = Math.max(...Object.keys(targets).map(k => steps[k] ?? 1)) + 1;
      if (new URLSearchParams(window.location.hash.split('?')[1] ?? '').get('record') === linkedId) requestWizardStep(after);
    }).catch(() => { if (on) reportReadFailure('mitglied-aus-antrag-anlegen:linked', 'mitgliedsantraege'); });
    return () => { on = false; reportReadFailure('mitglied-aus-antrag-anlegen:linked', null); };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per link
  }, [linkedId]);
  /** Props for a single-record pick step: {...flow.picks.x.select} {...flow.pick('x')} */
  const pick = (field: MitgliedAusAntragAnlegenFieldKey) => {
    if (field in targets) {
      const t = targets[field as keyof typeof targets];
      return { selectedId: t.selectedId, onSelect: t.onSelect };
    }
    const owner = allForms.find(f => f.keys.includes(field)) ?? formList[0];
    const search = (picks as Record<string, { labelOf(id: string): string | undefined; recordOf?(id: string): JourneyRecord | undefined }>)[field];
    return {
      selectedId: (typeof owner.get(field) === 'string' ? (owner.get(field) as string) : null) || null,
      // `field as never` collapsed the conditional SetArgs<E, never> to never and
      // no argument was assignable any more (tsc, live 23.09.2026); widen `set`
      // itself instead — the label stays a required third argument.
      onSelect: (id: string) => {
        (owner.set as (k: string, v: unknown, l?: string) => void)(field, id, search?.labelOf(id));
        const rec = search?.recordOf?.(id);
        if (rec) prefillFrom(field, rec);
      },
    };
  };
  /** Props for a multi-record pick step: {...flow.picks.x.select} {...flow.pickMany('x')} */
  const pickMany = (field: MitgliedAusAntragAnlegenFieldKey) => {
    const owner = allForms.find(f => f.keys.includes(field)) ?? formList[0];
    const search = (picks as Record<string, { labelOf(id: string): string | undefined }>)[field];
    return owner.records(field, id => search?.labelOf(id));
  };
  /** Validate every field the wizard asks in step `n` — for StepNav.onNext. */
  const validateStep = (n: number): boolean =>
    formList.every(f => f.validate(f.keys.filter(k => steps[k] === n)))    // the list's step: a filled editor is taken as one more entry; at least one entry is needed
    && (steps['anrede'] !== n || (hasValues(mitglieder2) ? lists.mitglieder2.add() : mitglieder2Entries.length > 0 || mitglieder2.validate()))    && Object.entries(targets).every(([k, t]) => steps[k] !== n || !!t.selectedId);
  const reset = () => { submit.reset(); formList.forEach(f => f.reset()); mitglieder2.reset(); setMitglieder2Entries([]); setMitgliedsantraegeTargetId(null); writeJourneyExtra('mitglied-aus-antrag-anlegen', 'target:mitgliedsantraege', null); mirrorRecordParam(null); };

  return {
    slug: 'mitglied-aus-antrag-anlegen' as const,
    draftKey: 'mitglied-aus-antrag-anlegen' as const,    entity: 'mitglieder' as const,
    form: mitglieder,
    forms, formList, picks, submit, steps, targets, lists,    reviewStep: MITGLIEDAUSANTRAGANLEGEN_REVIEW_STEP,
    pick, pickMany, validateStep, reset,    // the door the hook reads through — for what it does not own: availability
    // (useOccupancy(flow.port, …)), a count (useRecordCount(flow.port, …)). A page
    // importing servicePort next to the hook fails gate 3 (fewo 05.10.2026: the
    // gate taught useOccupancy(servicePort, …) and forbade servicePort at once)
    // READ ONLY (list, count, get): the hook's submit plan is the one way this flow
    // writes — `flow.port.create` / `.update` do not exist, in the type or at runtime.
    port: flowReadPort,
  };
}

export type MitgliedAusAntragAnlegenFlow = ReturnType<typeof useMitgliedAusAntragAnlegenFlow>;
