/**
 * MitgliederDialog — pre-generated create/edit dialog for Mitglieder.
 *
 * Props: open, onClose, onSubmit(fields) => Promise<void>, defaultValues?,
 * recordId? (pass when EDITING — enables the attachments section),
 * mitgliederList (full hook array — resolves the Mitglieder applookup),
 * enablePhotoScan?, enablePhotoLocation?.
 *
 * defaultValues is SHAPE-TOLERANT and its prop type is the EXPORTED
 * MitgliederDialogDefaults — NOT the entity field type: lookup fields accept
 * the bare KEY string (or LookupValue), applookup fields the bare record id
 * (or record URL); the dialog normalizes. Type prefill STATE with the export:
 *  ❌ useState<Partial<Mitglieder['fields']>>({ … })   // LookupValue fields reject string prefills (TS2322)
 *  ✓ useState<MitgliederDialogDefaults | undefined>(undefined)
 */
import { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import type { Mitglieder, LookupValue, CreateMitglieder } from '@/types/app';
import { APP_IDS, LOOKUP_OPTIONS } from '@/types/app';
import { extractRecordId, createRecordUrl, cleanFieldsForApi, getUserProfile } from '@/services/livingAppsService';
import {
  Dialog, DialogContent, DialogHeader,
  DialogTitle, DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { ComputedContext } from '@/config/form-enhancements/types';
import { applyFieldOrder, flattenFieldOrder, applyDefaults, evalComputed, numberInputProps, clampNumberValue, classifyComputed, extractApplookupRefs, mergeApplookupRefs, resolveApplookupRef, dialogLabel, dropHidden } from '@/config/form-enhancements/types';
import { formEnhancements, computedDeps, computedApplookupRefs } from '@/config/form-enhancements/Mitglieder';
import { AttachmentsSection } from '@/components/AttachmentsSection';
import { requiredMessage } from '@/lib/journey/messages';
import { displayNameOf } from '@/lib/journey/rules';
import { t, appLabel, fieldLabel, lookupLabel, localeTag, CURRENCY } from '@/i18n';
import { Textarea } from '@/components/ui/textarea';
import { Combobox } from '@/components/Combobox';
import { DatePicker } from '@/components/DatePicker';
import { Checkbox } from '@/components/ui/checkbox';
import { IconAlertCircle, IconCamera, IconChevronDown, IconCircleCheck, IconClipboard, IconFileText, IconLoader2, IconPhotoPlus, IconSparkles, IconUpload, IconX } from '@tabler/icons-react';
import { fileToDataUri, extractFromInput, extractPhotoMeta, reverseGeocode } from '@/lib/ai';
import { lookupKey, lookupKeys } from '@/lib/formatters';

/** Widened prefill type for MitgliederDialog.defaultValues — see file header. */
export type MitgliederDialogDefaults = Omit<Mitglieder['fields'], 'anrede' | 'mitgliedsart' | 'status' | 'arbeitsgruppen' | 'zeitschrift'> & {
    anrede?: LookupValue | string;
    mitgliedsart?: LookupValue | string;
    status?: LookupValue | string;
    arbeitsgruppen?: (LookupValue | string)[];
    zeitschrift?: LookupValue | string;
  };

interface MitgliederDialogProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (fields: Mitglieder['fields']) => Promise<void>;
  /** SHAPE-TOLERANT: lookup fields accept the bare key (string) or the
   *  LookupValue object; applookup fields the bare record id or the full
   *  record URL — the dialog normalizes both. */
  defaultValues?: MitgliederDialogDefaults;
  /** Record id when editing — enables the attachments section. Omit on create. */
  recordId?: string;
  mitgliederList: Mitglieder[];
  enablePhotoScan?: boolean;
  enablePhotoLocation?: boolean;
}

// defaultValues are SHAPE-TOLERANT: the dialog resolves bare lookup keys via
// its own options and bare record ids via the field's target app — consumers
// never carry the LookupValue/record-URL shape in their head.
const NORMALIZE_LOOKUPS: Record<string, readonly { key: string; label: string }[]> = {
  anrede: LOOKUP_OPTIONS['mitglieder']?.['anrede'] ?? [],
  mitgliedsart: LOOKUP_OPTIONS['mitglieder']?.['mitgliedsart'] ?? [],
  status: LOOKUP_OPTIONS['mitglieder']?.['status'] ?? [],
  arbeitsgruppen: LOOKUP_OPTIONS['mitglieder']?.['arbeitsgruppen'] ?? [],
  zeitschrift: LOOKUP_OPTIONS['mitglieder']?.['zeitschrift'] ?? [],
};
const NORMALIZE_APPLOOKUPS: Record<string, string> = {
  hauptmitglied: APP_IDS.MITGLIEDER,
};
function normalizeDefaults(values: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = { ...values };
  for (const [k, opts] of Object.entries(NORMALIZE_LOOKUPS)) {
    const v = out[k];
    if (typeof v === 'string') out[k] = opts.find(o => o.key === v) ?? { key: v, label: v };
    else if (Array.isArray(v)) out[k] = v.map(x => (typeof x === 'string' ? opts.find(o => o.key === x) ?? { key: x, label: x } : x));
  }
  for (const [k, appId] of Object.entries(NORMALIZE_APPLOOKUPS)) {
    const v = out[k];
    if (typeof v === 'string' && v !== '' && !v.startsWith('http')) out[k] = createRecordUrl(appId, v);
    else if (Array.isArray(v)) out[k] = v.map(x => (typeof x === 'string' && x !== '' && !x.startsWith('http') ? createRecordUrl(appId, x) : x));
  }
  return out;
}

export function MitgliederDialog({ open, onClose, onSubmit, defaultValues, recordId, mitgliederList, enablePhotoScan = true, enablePhotoLocation = true }: MitgliederDialogProps) {
  const [fields, setFields] = useState<Partial<Mitglieder['fields']>>({});
  const [saving, setSaving] = useState(false);
  const normalizedDefaults = useMemo<Record<string, unknown> | undefined>(
    () => (defaultValues ? normalizeDefaults(defaultValues as Record<string, unknown>) : undefined),
    [defaultValues],
  );
  // Dirty-tracking: in edit-mode the Speichern button is disabled until the
  // user actually changes something. JSON.stringify is good enough for our
  // fields (plain values + LookupValue objects + string arrays).
  const isDirty = useMemo(() => {
    if (!normalizedDefaults) return true;  // create-mode: always allow submit
    try {
      return JSON.stringify(fields) !== JSON.stringify(normalizedDefaults);
    } catch {
      return true;
    }
  }, [fields, normalizedDefaults]);
  // Fields the plan assigns to a tool (empty without a plan).
  const SYSTEM_ASSIGNED: string[] = ["mitgliedsnummer"];
  const PLAN_CREATE_PRESETS: Partial<CreateMitglieder> = {"status": "beantragt", "mitgliedsart": "familie"};
  const [showErrors, setShowErrors] = useState(false);
  const REQUIRED_FIELDS = ['anrede', 'vorname', 'nachname', 'geburtsdatum', 'strasse', 'hausnummer', 'plz', 'ort', 'email', 'mitgliedsart'] as const;
  const missingRequired = REQUIRED_FIELDS.filter(k => {
    const v = (fields as Record<string, unknown>)[k];
    return v == null || v === '' || (Array.isArray(v) && v.length === 0);
  });
  const [aiOpen, setAiOpen] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [scanSuccess, setScanSuccess] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const [usePersonalInfo, setUsePersonalInfo] = useState(() => {
    try { return localStorage.getItem('ai-use-personal-info') === 'true'; } catch { return false; }
  });
  const [showProfileInfo, setShowProfileInfo] = useState(false);
  const [profileData, setProfileData] = useState<Record<string, unknown> | null>(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [aiText, setAiText] = useState('');

  // Computed-field plumbing. Pure no-op when formEnhancements.computed is {}.
  // The number renderer uses computedValues only as a fallback when the user
  // hasn't typed anything — clearing the input always restores the computation.
  // computedContext exposes applookup list props so { kind: 'applookup', ... }
  // operands can resolve to numeric fields on the target record.
  const computedContext = useMemo<ComputedContext>(() => ({
    lookupLists: {
      'hauptmitglied': mitgliederList,
    },
  }), [mitgliederList, ]);
  const computedValues = useMemo<Record<string, number | null>>(() => {
    let out: Record<string, number | null> = {};
    const entries = Object.entries(formEnhancements.computed);
    for (let i = 0; i < 5; i++) {
      const merged: Record<string, unknown> = { ...(fields as Record<string, unknown>) };
      for (const [k, v] of Object.entries(out)) {
        if (v === null) continue;
        const cur = merged[k];
        if (cur === undefined || cur === null || cur === '') merged[k] = v;
      }
      const next: Record<string, number | null> = {};
      let changed = false;
      for (const [key, spec] of entries) {
        const v = evalComputed(spec, merged, computedContext);
        next[key] = v;
        if (v !== out[key]) changed = true;
      }
      out = next;
      if (!changed) break;
    }
    return out;
  }, [fields, computedContext]);

  useEffect(() => {
    if (open) {
      setFields(applyDefaults({ ...(recordId ? {} : normalizeDefaults(PLAN_CREATE_PRESETS)), ...(normalizedDefaults ?? {}) }, formEnhancements.defaults) as Partial<Mitglieder['fields']>);
      setPreview(null);
      setScanSuccess(false);
      setAiText('');
      setSubmitError(null);
    }
  }, [open, normalizedDefaults]);
  useEffect(() => {
    try { localStorage.setItem('ai-use-personal-info', String(usePersonalInfo)); } catch {}
  }, [usePersonalInfo]);
  async function handleShowProfileInfo() {
    if (showProfileInfo) { setShowProfileInfo(false); return; }
    setProfileLoading(true);
    try {
      const p = await getUserProfile();
      setProfileData(p);
    } catch {
      setProfileData(null);
    } finally {
      setProfileLoading(false);
      setShowProfileInfo(true);
    }
  }

  // Submit errors surface IN the dialog (it is modal — a banner in the page
  // body would be hidden behind it). A consumer onSubmit that THROWS (the
  // documented "throw to prevent closing" validation pattern) lands here:
  // the dialog stays open, nothing is saved, the message is visible.
  const [submitError, setSubmitError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (missingRequired.length > 0) {
      setShowErrors(true);
      return;
    }
    setSaving(true);
    setSubmitError(null);
    try {
      // Fill empty number slots from computed values; user-typed values always win.
      // CRITICAL: only backend-mapped keys may be backfilled. Virtual computeds
      // (sub-agent invents `_netto`, `_bestellung_gesamtbetrag` etc. for the
      // "Berechnungen" display) have no backend counterpart — writing them
      // triggers a 422 from the Living-Apps API ("field does not exist").
      const merged = { ...fields };
      for (const [key, val] of Object.entries(computedValues)) {
        if (val === null) continue;
        if (!backendFieldSet.has(key)) continue;
        const cur = (merged as Record<string, unknown>)[key];
        if (cur === undefined || cur === null || cur === '') {
          (merged as Record<string, unknown>)[key] = val;
        }
      }
      const clean = cleanFieldsForApi(merged, 'mitglieder');
      await onSubmit(clean as Mitglieder['fields']);
      onClose();
    } catch (err) {
      setSubmitError(err instanceof Error && err.message ? err.message : t('submit_error'));
    } finally {
      setSaving(false);
    }
  }

  async function handleAiExtract(file?: File) {
    if (!file && !aiText.trim()) return;
    setScanning(true);
    setScanSuccess(false);
    try {
      let uri: string | undefined;
      let gps: { latitude: number; longitude: number } | null = null;
      let geoAddr = '';
      const parts: string[] = [];
      if (file) {
        const [dataUri, meta] = await Promise.all([fileToDataUri(file), extractPhotoMeta(file)]);
        uri = dataUri;
        if (file.type.startsWith('image/')) setPreview(uri);
        gps = enablePhotoLocation ? meta?.gps ?? null : null;
        if (gps) {
          geoAddr = await reverseGeocode(gps.latitude, gps.longitude);
          parts.push(`Location coordinates: ${gps.latitude}, ${gps.longitude}`);
          if (geoAddr) parts.push(`Reverse-geocoded address: ${geoAddr}`);
        }
        if (meta?.dateTime) {
          parts.push(`Date taken: ${meta.dateTime.replace(/^(\d{4}):(\d{2}):(\d{2})/, '$1-$2-$3')}`);
        }
      }
      const contextParts: string[] = [];
      if (parts.length) {
        contextParts.push(`<photo-metadata>\nThe following metadata was extracted from the photo\'s EXIF data:\n${parts.join('\n')}\n</photo-metadata>`);
      }
      contextParts.push(`<available-records field="hauptmitglied" entity="Mitglieder">\n${JSON.stringify(mitgliederList.map(r => ({ record_id: r.record_id, ...r.fields })), null, 2)}\n</available-records>`);
      if (usePersonalInfo) {
        try {
          const profile = await getUserProfile();
          contextParts.push(`<user-profile>\nThe following is the logged-in user\'s personal information. Use this to pre-fill relevant fields like name, email, address, company etc. when appropriate:\n${JSON.stringify(profile, null, 2)}\n</user-profile>`);
        } catch (err) {
          console.warn('Failed to fetch user profile:', err);
        }
      }
      const photoContext = contextParts.length ? contextParts.join('\n') : undefined;
      const schema = `{\n  "hauptmitglied": string | null, // Display name from Mitglieder (see <available-records>)\n  "anrede": LookupValue | null, // Anrede (select one key: "frau" | "herr" | "divers") mapping: frau=Frau, herr=Herr, divers=Divers\n  "vorname": string | null, // Vorname\n  "nachname": string | null, // Nachname\n  "geburtsdatum": string | null, // YYYY-MM-DD\n  "strasse": string | null, // Straße\n  "hausnummer": string | null, // Hausnummer\n  "plz": string | null, // PLZ\n  "ort": string | null, // Ort\n  "email": string | null, // E-Mail\n  "telefon": string | null, // Telefon (optional)\n  "mitgliedsart": LookupValue | null, // Mitgliedsart (select one key: "einzel" | "ermaessigt" | "familie" | "foerder") mapping: einzel=Einzelmitglied (60 € pro Jahr), ermaessigt=Ermäßigt (30 € pro Jahr), familie=Familie (90 € pro Jahr), foerder=Fördermitglied (ab 100 € pro Jahr)\n  "mitgliedsnummer": string | null, // Mitgliedsnummer\n  "status": LookupValue | null, // Status (select one key: "beantragt" | "aktiv" | "beendet") mapping: beantragt=Beantragt, aktiv=Aktiv, beendet=Beendet\n  "eintrittsdatum": string | null, // YYYY-MM-DD\n  "arbeitsgruppen": LookupValue[] | null, // Arbeitsgruppen (select one or more keys: "amphibienschutz" | "streuobstwiesen" | "vogelzaehlung" | "umweltbildung" | "oeffentlichkeitsarbeit") mapping: amphibienschutz=Amphibienschutz, streuobstwiesen=Streuobstwiesen, vogelzaehlung=Vogelzählung, umweltbildung=Umweltbildung, oeffentlichkeitsarbeit=Öffentlichkeitsarbeit\n  "zeitschrift": LookupValue | null, // Mitgliederzeitschrift (select one key: "gedruckt" | "digital") mapping: gedruckt=Gedruckt, digital=Nur digital\n  "kontoinhaber": string | null, // Kontoinhaber\n  "iban": string | null, // IBAN\n  "sepa_mandat": boolean | null, // SEPA-Lastschriftmandat erteilt\n}`;
      const raw = await extractFromInput<Record<string, unknown>>(schema, {
        dataUri: uri,
        userText: aiText.trim() || undefined,
        photoContext,
        intent: DIALOG_INTENT,
      });
      setFields(prev => {
        const merged = { ...prev } as Record<string, unknown>;
        function matchName(name: string, candidates: string[]): boolean {
          const n = name.toLowerCase().trim();
          return candidates.some(c => c.toLowerCase().includes(n) || n.includes(c.toLowerCase()));
        }
        const applookupKeys = new Set<string>(["hauptmitglied"]);
        for (const [k, v] of Object.entries(raw)) {
          if (applookupKeys.has(k)) continue;
          if (v != null) merged[k] = v;
        }
        const hauptmitgliedName = raw['hauptmitglied'] as string | null;
        if (hauptmitgliedName) {
          const hauptmitgliedMatch = mitgliederList.find(r => matchName(hauptmitgliedName!, [[r.fields.vorname ?? '', r.fields.nachname ?? ''].filter(Boolean).join(' ')]));
          if (hauptmitgliedMatch) merged['hauptmitglied'] = createRecordUrl(APP_IDS.MITGLIEDER, hauptmitgliedMatch.record_id);
        }
        return merged as Partial<Mitglieder['fields']>;
      });
      setAiText('');
      setScanSuccess(true);
      setTimeout(() => setScanSuccess(false), 3000);
    } catch (err) {
      console.error(`${t('scan_error')}:`, err);
      alert(err instanceof Error ? err.message : String(err));
    } finally {
      setScanning(false);
    }
  }

  function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (f) handleAiExtract(f);
    e.target.value = '';
  }

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragOver(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragOver(false);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file && (file.type.startsWith('image/') || file.type === 'application/pdf')) {
      handleAiExtract(file);
    }
  }, []);

  // EDIT is a record, not a prefill: openCreate(defaults) used to read „bearbeiten“
  // (acceptance 4, L-42) because the title keyed on defaultValues
  const DIALOG_INTENT = recordId
    ? (formEnhancements.title?.edit ?? t('edit_entity', { entity: appLabel('mitglieder') }))
    : (formEnhancements.title?.create ?? t('new_entity', { entity: appLabel('mitglieder') }));
  // the dialog's word for a field — the config may rename it (S-3)
  const labelFor = (k: string) => dialogLabel(formEnhancements, k, fieldLabel('mitglieder', k));

  const fieldBlocks: Record<string, React.ReactNode> = {
    'hauptmitglied': (
      <div key="hauptmitglied" className="space-y-1.5">
        <Label htmlFor="hauptmitglied">{labelFor('hauptmitglied')}</Label>
        <Combobox
          id="hauptmitglied"
          placeholder="Welches Hauptmitglied?"
          items={mitgliederList.map(r => ({
            id: r.record_id,
            label: displayNameOf('mitglieder', r.fields as Record<string, unknown>) || r.record_id,
          }))}
          value={extractRecordId(fields.hauptmitglied)}
          onChange={id => setFields(f => ({ ...f, hauptmitglied: id ? createRecordUrl(APP_IDS.MITGLIEDER, id) : undefined }))}
        />
      </div>
    ),
    'anrede': (
      <div key="anrede" className="space-y-1.5">
        <Label htmlFor="anrede">{labelFor('anrede')} <span className="text-destructive" aria-hidden="true">*</span></Label>
        <div role="radiogroup" className="flex flex-wrap gap-1.5">
          <button
            type="button"
            role="radio"
            aria-checked={lookupKey(fields.anrede) === 'frau'}
            onClick={() => setFields(f => ({ ...f, anrede: (lookupKey(f.anrede) === 'frau' ? undefined : 'frau') as any }))}
            className={`inline-flex items-center justify-center min-h-9 max-sm:min-h-11 max-sm:px-4 rounded-full border px-3 py-1.5 text-sm font-medium transition-colors ${
              lookupKey(fields.anrede) === 'frau'
                ? 'bg-foreground text-background border-foreground'
                : 'bg-background text-foreground border-input hover:bg-accent'
            }`}
          >
            {lookupLabel('mitglieder', 'anrede', 'frau') ?? 'Frau'}
          </button>
          <button
            type="button"
            role="radio"
            aria-checked={lookupKey(fields.anrede) === 'herr'}
            onClick={() => setFields(f => ({ ...f, anrede: (lookupKey(f.anrede) === 'herr' ? undefined : 'herr') as any }))}
            className={`inline-flex items-center justify-center min-h-9 max-sm:min-h-11 max-sm:px-4 rounded-full border px-3 py-1.5 text-sm font-medium transition-colors ${
              lookupKey(fields.anrede) === 'herr'
                ? 'bg-foreground text-background border-foreground'
                : 'bg-background text-foreground border-input hover:bg-accent'
            }`}
          >
            {lookupLabel('mitglieder', 'anrede', 'herr') ?? 'Herr'}
          </button>
          <button
            type="button"
            role="radio"
            aria-checked={lookupKey(fields.anrede) === 'divers'}
            onClick={() => setFields(f => ({ ...f, anrede: (lookupKey(f.anrede) === 'divers' ? undefined : 'divers') as any }))}
            className={`inline-flex items-center justify-center min-h-9 max-sm:min-h-11 max-sm:px-4 rounded-full border px-3 py-1.5 text-sm font-medium transition-colors ${
              lookupKey(fields.anrede) === 'divers'
                ? 'bg-foreground text-background border-foreground'
                : 'bg-background text-foreground border-input hover:bg-accent'
            }`}
          >
            {lookupLabel('mitglieder', 'anrede', 'divers') ?? 'Divers'}
          </button>
        </div>
        {showErrors && !fields.anrede && (
          <p className="text-xs text-destructive mt-1" role="alert">{requiredMessage('mitglieder', 'anrede')}</p>
        )}
      </div>
    ),
    'vorname': (
      <div key="vorname" className="space-y-1.5">
        <Label htmlFor="vorname">{labelFor('vorname')} <span className="text-destructive" aria-hidden="true">*</span></Label>
        <Input
          id="vorname"
          placeholder="z. B. Anna"
          value={fields.vorname ?? ''}
          onChange={e => setFields(f => ({ ...f, vorname: e.target.value }))}
          required
        />
        {showErrors && !fields.vorname && (
          <p className="text-xs text-destructive mt-1" role="alert">{requiredMessage('mitglieder', 'vorname')}</p>
        )}
      </div>
    ),
    'nachname': (
      <div key="nachname" className="space-y-1.5">
        <Label htmlFor="nachname">{labelFor('nachname')} <span className="text-destructive" aria-hidden="true">*</span></Label>
        <Input
          id="nachname"
          placeholder="z. B. Müller"
          value={fields.nachname ?? ''}
          onChange={e => setFields(f => ({ ...f, nachname: e.target.value }))}
          required
        />
        {showErrors && !fields.nachname && (
          <p className="text-xs text-destructive mt-1" role="alert">{requiredMessage('mitglieder', 'nachname')}</p>
        )}
      </div>
    ),
    'geburtsdatum': (
      <div key="geburtsdatum" className="space-y-1.5">
        <Label htmlFor="geburtsdatum">{labelFor('geburtsdatum')} <span className="text-destructive" aria-hidden="true">*</span></Label>
        <DatePicker
          id="geburtsdatum"
          placeholder="Wann wurde das Mitglied geboren?"
          mode="date"
          value={fields.geburtsdatum ?? null}
          onChange={v => setFields(f => ({ ...f, geburtsdatum: v ?? undefined }))}
          required
        />
        {showErrors && !fields.geburtsdatum && (
          <p className="text-xs text-destructive mt-1" role="alert">{requiredMessage('mitglieder', 'geburtsdatum')}</p>
        )}
      </div>
    ),
    'strasse': (
      <div key="strasse" className="space-y-1.5">
        <Label htmlFor="strasse">{labelFor('strasse')} <span className="text-destructive" aria-hidden="true">*</span></Label>
        <Input
          id="strasse"
          placeholder="z. B. Birkenweg"
          value={fields.strasse ?? ''}
          onChange={e => setFields(f => ({ ...f, strasse: e.target.value }))}
          required
        />
        {showErrors && !fields.strasse && (
          <p className="text-xs text-destructive mt-1" role="alert">{requiredMessage('mitglieder', 'strasse')}</p>
        )}
      </div>
    ),
    'hausnummer': (
      <div key="hausnummer" className="space-y-1.5">
        <Label htmlFor="hausnummer">{labelFor('hausnummer')} <span className="text-destructive" aria-hidden="true">*</span></Label>
        <Input
          id="hausnummer"
          placeholder="z. B. 12a"
          value={fields.hausnummer ?? ''}
          onChange={e => setFields(f => ({ ...f, hausnummer: e.target.value }))}
          required
        />
        {showErrors && !fields.hausnummer && (
          <p className="text-xs text-destructive mt-1" role="alert">{requiredMessage('mitglieder', 'hausnummer')}</p>
        )}
      </div>
    ),
    'plz': (
      <div key="plz" className="space-y-1.5">
        <Label htmlFor="plz">{labelFor('plz')} <span className="text-destructive" aria-hidden="true">*</span></Label>
        <Input
          id="plz"
          placeholder="z. B. 79098"
          value={fields.plz ?? ''}
          onChange={e => setFields(f => ({ ...f, plz: e.target.value }))}
          required
        />
        {showErrors && !fields.plz && (
          <p className="text-xs text-destructive mt-1" role="alert">{requiredMessage('mitglieder', 'plz')}</p>
        )}
      </div>
    ),
    'ort': (
      <div key="ort" className="space-y-1.5">
        <Label htmlFor="ort">{labelFor('ort')} <span className="text-destructive" aria-hidden="true">*</span></Label>
        <Input
          id="ort"
          placeholder="z. B. Freiburg"
          value={fields.ort ?? ''}
          onChange={e => setFields(f => ({ ...f, ort: e.target.value }))}
          required
        />
        {showErrors && !fields.ort && (
          <p className="text-xs text-destructive mt-1" role="alert">{requiredMessage('mitglieder', 'ort')}</p>
        )}
      </div>
    ),
    'email': (
      <div key="email" className="space-y-1.5">
        <Label htmlFor="email">{labelFor('email')} <span className="text-destructive" aria-hidden="true">*</span></Label>
        <Input
          id="email"
          type="email"
          inputMode="email"
          placeholder="z. B. anna@beispiel.de"
          value={fields.email ?? ''}
          onChange={e => setFields(f => ({ ...f, email: e.target.value }))}
          required
        />
        {showErrors && !fields.email && (
          <p className="text-xs text-destructive mt-1" role="alert">{requiredMessage('mitglieder', 'email')}</p>
        )}
      </div>
    ),
    'telefon': (
      <div key="telefon" className="space-y-1.5">
        <Label htmlFor="telefon">{labelFor('telefon')}</Label>
        <Input
          id="telefon"
          type="tel"
          inputMode="tel"
          placeholder=""
          value={fields.telefon ?? ''}
          onChange={e => setFields(f => ({ ...f, telefon: e.target.value }))}
        />
      </div>
    ),
    'mitgliedsart': (
      <div key="mitgliedsart" className="space-y-1.5">
        <Label htmlFor="mitgliedsart">{labelFor('mitgliedsart')} <span className="text-destructive" aria-hidden="true">*</span></Label>
        <div role="radiogroup" className="flex flex-wrap gap-1.5">
          <button
            type="button"
            role="radio"
            aria-checked={lookupKey(fields.mitgliedsart) === 'einzel'}
            onClick={() => setFields(f => ({ ...f, mitgliedsart: (lookupKey(f.mitgliedsart) === 'einzel' ? undefined : 'einzel') as any }))}
            className={`inline-flex items-center justify-center min-h-9 max-sm:min-h-11 max-sm:px-4 rounded-full border px-3 py-1.5 text-sm font-medium transition-colors ${
              lookupKey(fields.mitgliedsart) === 'einzel'
                ? 'bg-foreground text-background border-foreground'
                : 'bg-background text-foreground border-input hover:bg-accent'
            }`}
          >
            {lookupLabel('mitglieder', 'mitgliedsart', 'einzel') ?? 'Einzelmitglied (60 € pro Jahr)'}
          </button>
          <button
            type="button"
            role="radio"
            aria-checked={lookupKey(fields.mitgliedsart) === 'ermaessigt'}
            onClick={() => setFields(f => ({ ...f, mitgliedsart: (lookupKey(f.mitgliedsart) === 'ermaessigt' ? undefined : 'ermaessigt') as any }))}
            className={`inline-flex items-center justify-center min-h-9 max-sm:min-h-11 max-sm:px-4 rounded-full border px-3 py-1.5 text-sm font-medium transition-colors ${
              lookupKey(fields.mitgliedsart) === 'ermaessigt'
                ? 'bg-foreground text-background border-foreground'
                : 'bg-background text-foreground border-input hover:bg-accent'
            }`}
          >
            {lookupLabel('mitglieder', 'mitgliedsart', 'ermaessigt') ?? 'Ermäßigt (30 € pro Jahr)'}
          </button>
          <button
            type="button"
            role="radio"
            aria-checked={lookupKey(fields.mitgliedsart) === 'familie'}
            onClick={() => setFields(f => ({ ...f, mitgliedsart: (lookupKey(f.mitgliedsart) === 'familie' ? undefined : 'familie') as any }))}
            className={`inline-flex items-center justify-center min-h-9 max-sm:min-h-11 max-sm:px-4 rounded-full border px-3 py-1.5 text-sm font-medium transition-colors ${
              lookupKey(fields.mitgliedsart) === 'familie'
                ? 'bg-foreground text-background border-foreground'
                : 'bg-background text-foreground border-input hover:bg-accent'
            }`}
          >
            {lookupLabel('mitglieder', 'mitgliedsart', 'familie') ?? 'Familie (90 € pro Jahr)'}
          </button>
          <button
            type="button"
            role="radio"
            aria-checked={lookupKey(fields.mitgliedsart) === 'foerder'}
            onClick={() => setFields(f => ({ ...f, mitgliedsart: (lookupKey(f.mitgliedsart) === 'foerder' ? undefined : 'foerder') as any }))}
            className={`inline-flex items-center justify-center min-h-9 max-sm:min-h-11 max-sm:px-4 rounded-full border px-3 py-1.5 text-sm font-medium transition-colors ${
              lookupKey(fields.mitgliedsart) === 'foerder'
                ? 'bg-foreground text-background border-foreground'
                : 'bg-background text-foreground border-input hover:bg-accent'
            }`}
          >
            {lookupLabel('mitglieder', 'mitgliedsart', 'foerder') ?? 'Fördermitglied (ab 100 € pro Jahr)'}
          </button>
        </div>
        {showErrors && !fields.mitgliedsart && (
          <p className="text-xs text-destructive mt-1" role="alert">{requiredMessage('mitglieder', 'mitgliedsart')}</p>
        )}
      </div>
    ),
    'mitgliedsnummer': (
      <div key="mitgliedsnummer" className="space-y-1.5">
        <Label htmlFor="mitgliedsnummer">{labelFor('mitgliedsnummer')}</Label>
        <Input
          id="mitgliedsnummer"
          placeholder="z. B. M-2026-001"
          value={fields.mitgliedsnummer ?? ''}
          onChange={e => setFields(f => ({ ...f, mitgliedsnummer: e.target.value }))}
        />
      </div>
    ),
    'status': (
      <div key="status" className="space-y-1.5">
        <Label htmlFor="status">{labelFor('status')}</Label>
        <div role="radiogroup" className="flex flex-wrap gap-1.5">
          <button
            type="button"
            role="radio"
            aria-checked={lookupKey(fields.status) === 'beantragt'}
            onClick={() => setFields(f => ({ ...f, status: (lookupKey(f.status) === 'beantragt' ? undefined : 'beantragt') as any }))}
            className={`inline-flex items-center justify-center min-h-9 max-sm:min-h-11 max-sm:px-4 rounded-full border px-3 py-1.5 text-sm font-medium transition-colors ${
              lookupKey(fields.status) === 'beantragt'
                ? 'bg-foreground text-background border-foreground'
                : 'bg-background text-foreground border-input hover:bg-accent'
            }`}
          >
            {lookupLabel('mitglieder', 'status', 'beantragt') ?? 'Beantragt'}
          </button>
          <button
            type="button"
            role="radio"
            aria-checked={lookupKey(fields.status) === 'aktiv'}
            onClick={() => setFields(f => ({ ...f, status: (lookupKey(f.status) === 'aktiv' ? undefined : 'aktiv') as any }))}
            className={`inline-flex items-center justify-center min-h-9 max-sm:min-h-11 max-sm:px-4 rounded-full border px-3 py-1.5 text-sm font-medium transition-colors ${
              lookupKey(fields.status) === 'aktiv'
                ? 'bg-foreground text-background border-foreground'
                : 'bg-background text-foreground border-input hover:bg-accent'
            }`}
          >
            {lookupLabel('mitglieder', 'status', 'aktiv') ?? 'Aktiv'}
          </button>
          <button
            type="button"
            role="radio"
            aria-checked={lookupKey(fields.status) === 'beendet'}
            onClick={() => setFields(f => ({ ...f, status: (lookupKey(f.status) === 'beendet' ? undefined : 'beendet') as any }))}
            className={`inline-flex items-center justify-center min-h-9 max-sm:min-h-11 max-sm:px-4 rounded-full border px-3 py-1.5 text-sm font-medium transition-colors ${
              lookupKey(fields.status) === 'beendet'
                ? 'bg-foreground text-background border-foreground'
                : 'bg-background text-foreground border-input hover:bg-accent'
            }`}
          >
            {lookupLabel('mitglieder', 'status', 'beendet') ?? 'Beendet'}
          </button>
        </div>
      </div>
    ),
    'eintrittsdatum': (
      <div key="eintrittsdatum" className="space-y-1.5">
        <Label htmlFor="eintrittsdatum">{labelFor('eintrittsdatum')}</Label>
        <DatePicker
          id="eintrittsdatum"
          placeholder="Wann beginnt die Mitgliedschaft?"
          mode="date"
          value={fields.eintrittsdatum ?? null}
          onChange={v => setFields(f => ({ ...f, eintrittsdatum: v ?? undefined }))}
        />
      </div>
    ),
    'arbeitsgruppen': (
      <div key="arbeitsgruppen" className="space-y-1.5">
        <Label htmlFor="arbeitsgruppen">{labelFor('arbeitsgruppen')}</Label>
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <Checkbox
              id="arbeitsgruppen_amphibienschutz"
              checked={lookupKeys(fields.arbeitsgruppen).includes('amphibienschutz')}
              onCheckedChange={(checked) => {
                setFields(f => {
                  const current = lookupKeys(f.arbeitsgruppen);
                  const next = checked ? [...current, 'amphibienschutz'] : current.filter(k => k !== 'amphibienschutz');
                  return { ...f, arbeitsgruppen: next.length ? next as any : undefined };
                });
              }}
            />
            <Label htmlFor="arbeitsgruppen_amphibienschutz" className="font-normal">{lookupLabel('mitglieder', 'arbeitsgruppen', 'amphibienschutz') ?? 'Amphibienschutz'}</Label>
          </div>
          <div className="flex items-center gap-2">
            <Checkbox
              id="arbeitsgruppen_streuobstwiesen"
              checked={lookupKeys(fields.arbeitsgruppen).includes('streuobstwiesen')}
              onCheckedChange={(checked) => {
                setFields(f => {
                  const current = lookupKeys(f.arbeitsgruppen);
                  const next = checked ? [...current, 'streuobstwiesen'] : current.filter(k => k !== 'streuobstwiesen');
                  return { ...f, arbeitsgruppen: next.length ? next as any : undefined };
                });
              }}
            />
            <Label htmlFor="arbeitsgruppen_streuobstwiesen" className="font-normal">{lookupLabel('mitglieder', 'arbeitsgruppen', 'streuobstwiesen') ?? 'Streuobstwiesen'}</Label>
          </div>
          <div className="flex items-center gap-2">
            <Checkbox
              id="arbeitsgruppen_vogelzaehlung"
              checked={lookupKeys(fields.arbeitsgruppen).includes('vogelzaehlung')}
              onCheckedChange={(checked) => {
                setFields(f => {
                  const current = lookupKeys(f.arbeitsgruppen);
                  const next = checked ? [...current, 'vogelzaehlung'] : current.filter(k => k !== 'vogelzaehlung');
                  return { ...f, arbeitsgruppen: next.length ? next as any : undefined };
                });
              }}
            />
            <Label htmlFor="arbeitsgruppen_vogelzaehlung" className="font-normal">{lookupLabel('mitglieder', 'arbeitsgruppen', 'vogelzaehlung') ?? 'Vogelzählung'}</Label>
          </div>
          <div className="flex items-center gap-2">
            <Checkbox
              id="arbeitsgruppen_umweltbildung"
              checked={lookupKeys(fields.arbeitsgruppen).includes('umweltbildung')}
              onCheckedChange={(checked) => {
                setFields(f => {
                  const current = lookupKeys(f.arbeitsgruppen);
                  const next = checked ? [...current, 'umweltbildung'] : current.filter(k => k !== 'umweltbildung');
                  return { ...f, arbeitsgruppen: next.length ? next as any : undefined };
                });
              }}
            />
            <Label htmlFor="arbeitsgruppen_umweltbildung" className="font-normal">{lookupLabel('mitglieder', 'arbeitsgruppen', 'umweltbildung') ?? 'Umweltbildung'}</Label>
          </div>
          <div className="flex items-center gap-2">
            <Checkbox
              id="arbeitsgruppen_oeffentlichkeitsarbeit"
              checked={lookupKeys(fields.arbeitsgruppen).includes('oeffentlichkeitsarbeit')}
              onCheckedChange={(checked) => {
                setFields(f => {
                  const current = lookupKeys(f.arbeitsgruppen);
                  const next = checked ? [...current, 'oeffentlichkeitsarbeit'] : current.filter(k => k !== 'oeffentlichkeitsarbeit');
                  return { ...f, arbeitsgruppen: next.length ? next as any : undefined };
                });
              }}
            />
            <Label htmlFor="arbeitsgruppen_oeffentlichkeitsarbeit" className="font-normal">{lookupLabel('mitglieder', 'arbeitsgruppen', 'oeffentlichkeitsarbeit') ?? 'Öffentlichkeitsarbeit'}</Label>
          </div>
        </div>
      </div>
    ),
    'zeitschrift': (
      <div key="zeitschrift" className="space-y-1.5">
        <Label htmlFor="zeitschrift">{labelFor('zeitschrift')}</Label>
        <div role="radiogroup" className="flex flex-wrap gap-1.5">
          <button
            type="button"
            role="radio"
            aria-checked={lookupKey(fields.zeitschrift) === 'gedruckt'}
            onClick={() => setFields(f => ({ ...f, zeitschrift: (lookupKey(f.zeitschrift) === 'gedruckt' ? undefined : 'gedruckt') as any }))}
            className={`inline-flex items-center justify-center min-h-9 max-sm:min-h-11 max-sm:px-4 rounded-full border px-3 py-1.5 text-sm font-medium transition-colors ${
              lookupKey(fields.zeitschrift) === 'gedruckt'
                ? 'bg-foreground text-background border-foreground'
                : 'bg-background text-foreground border-input hover:bg-accent'
            }`}
          >
            {lookupLabel('mitglieder', 'zeitschrift', 'gedruckt') ?? 'Gedruckt'}
          </button>
          <button
            type="button"
            role="radio"
            aria-checked={lookupKey(fields.zeitschrift) === 'digital'}
            onClick={() => setFields(f => ({ ...f, zeitschrift: (lookupKey(f.zeitschrift) === 'digital' ? undefined : 'digital') as any }))}
            className={`inline-flex items-center justify-center min-h-9 max-sm:min-h-11 max-sm:px-4 rounded-full border px-3 py-1.5 text-sm font-medium transition-colors ${
              lookupKey(fields.zeitschrift) === 'digital'
                ? 'bg-foreground text-background border-foreground'
                : 'bg-background text-foreground border-input hover:bg-accent'
            }`}
          >
            {lookupLabel('mitglieder', 'zeitschrift', 'digital') ?? 'Nur digital'}
          </button>
        </div>
      </div>
    ),
    'kontoinhaber': (
      <div key="kontoinhaber" className="space-y-1.5">
        <Label htmlFor="kontoinhaber">{labelFor('kontoinhaber')}</Label>
        <Input
          id="kontoinhaber"
          placeholder="z. B. Anna Müller"
          value={fields.kontoinhaber ?? ''}
          onChange={e => setFields(f => ({ ...f, kontoinhaber: e.target.value }))}
        />
      </div>
    ),
    'iban': (
      <div key="iban" className="space-y-1.5">
        <Label htmlFor="iban">{labelFor('iban')}</Label>
        <Input
          id="iban"
          placeholder="z. B. DE89 3704 0044 0532 0130 00"
          value={fields.iban ?? ''}
          onChange={e => setFields(f => ({ ...f, iban: e.target.value }))}
        />
      </div>
    ),
    'sepa_mandat': (
      <div key="sepa_mandat" className="space-y-1.5">
        <Label htmlFor="sepa_mandat">{labelFor('sepa_mandat')}</Label>
        <div className="flex items-center gap-2 pt-1">
          <Checkbox
            id="sepa_mandat"
            checked={!!fields.sepa_mandat}
            onCheckedChange={(v) => setFields(f => ({ ...f, sepa_mandat: !!v }))}
          />
          <Label htmlFor="sepa_mandat" className="font-normal">{labelFor('sepa_mandat')}</Label>
        </div>
      </div>
    ),
  };
  // Fields this dialog never shows: the config's `hidden` and the fields the
  // OVERVIEW changes with its own button (plan.dashboard.writes, how: button —
  // a control, not a form value; S-3). A required field stays visible.
  const DASHBOARD_BUTTON_FIELDS: string[] = [];
  const ALWAYS_SHOWN: string[] = ['anrede', 'vorname', 'nachname', 'geburtsdatum', 'strasse', 'hausnummer', 'plz', 'ort', 'email', 'mitgliedsart'];
  // the values the plan's create flow sets itself (fixed:…): preset on create and
  // not asked — the dialog is the record's door, the flow's rule still holds (S-12)
  const HIDDEN = new Set<string>([...(formEnhancements.hidden ?? []), ...DASHBOARD_BUTTON_FIELDS, ...(recordId ? [] : Object.keys(PLAN_CREATE_PRESETS))].filter(k => !ALWAYS_SHOWN.includes(k)));
  const orderedFields = dropHidden(applyFieldOrder(Object.keys(fieldBlocks), formEnhancements.fieldOrder), HIDDEN);
  const orderedFieldsKey = orderedFields.map((it) => typeof it === 'string' ? it : it.row.join('+')).join(',');

  // Render-Modell für Computed-Felder:
  //
  //   • BACKEND-FELDER mit computed-Eintrag (z.B. gesamtpreis bei einer
  //     Katzenpension) bleiben als normales Eingabe-Feld stehen. Der Number-
  //     Input nutzt den computed-Wert als Vorschlag, der User kann jederzeit
  //     überschreiben (clearing → restore computed).
  //   • VIRTUELLE computed-Keys (Eintrag in formEnhancements.computed, ABER
  //     kein passendes Backend-Feld in orderedFields) erscheinen NICHT als
  //     Input, sondern unten als kompakte 'Berechnungen'-Übersicht oder als
  //     Inline-Hint unter dem letzten beitragenden Input.
  const FIELD_LABELS: Record<string, string> = {"hauptmitglied": "Hauptmitglied (nur bei weiteren Familienmitgliedern)", "anrede": "Anrede", "vorname": "Vorname", "nachname": "Nachname", "geburtsdatum": "Geburtsdatum", "strasse": "Straße", "hausnummer": "Hausnummer", "plz": "PLZ", "ort": "Ort", "email": "E-Mail", "telefon": "Telefon (optional)", "mitgliedsart": "Mitgliedsart", "mitgliedsnummer": "Mitgliedsnummer", "status": "Status", "eintrittsdatum": "Eintrittsdatum", "arbeitsgruppen": "Arbeitsgruppen", "zeitschrift": "Mitgliederzeitschrift", "kontoinhaber": "Kontoinhaber", "iban": "IBAN", "sepa_mandat": "SEPA-Lastschriftmandat erteilt"};
  const CURRENCY_KEYS = new Set<string>([]);
  // Applookup-Referenz-Labels: pro applookup-Feld in dieser Form (ownKey)
  // eine Map { lookupKey: label } für ALLE Felder des Target-Schemas. Wird
  // beim Render-Walk gefiltert auf die in der computed-Formel tatsächlich
  // referenzierten lookupKeys (siehe applookupRefs unten).
  const APPLOOKUP_LABELS: Record<string, Record<string, string>> = {"hauptmitglied": {"hauptmitglied": "Hauptmitglied (nur bei weiteren Familienmitgliedern)", "anrede": "Anrede", "vorname": "Vorname", "nachname": "Nachname", "geburtsdatum": "Geburtsdatum", "strasse": "Straße", "hausnummer": "Hausnummer", "plz": "PLZ", "ort": "Ort", "email": "E-Mail", "telefon": "Telefon (optional)", "mitgliedsart": "Mitgliedsart", "mitgliedsnummer": "Mitgliedsnummer", "status": "Status", "eintrittsdatum": "Eintrittsdatum", "arbeitsgruppen": "Arbeitsgruppen", "zeitschrift": "Mitgliederzeitschrift", "kontoinhaber": "Kontoinhaber", "iban": "IBAN", "sepa_mandat": "SEPA-Lastschriftmandat erteilt"}};
  const inputFields = useMemo(() => flattenFieldOrder(orderedFields), [orderedFieldsKey]);
  const backendFieldSet = useMemo(() => new Set(inputFields), [inputFields.join(',')]);
  const virtualComputed = useMemo(
    () => Object.fromEntries(
      Object.entries(formEnhancements.computed).filter(([k]) => !backendFieldSet.has(k)),
    ),
    [backendFieldSet],
  );
  const virtualFormEnhancements = useMemo(
    () => ({ ...formEnhancements, computed: virtualComputed }),
    [virtualComputed],
  );
  const computedLayout = useMemo(
    () => classifyComputed(virtualFormEnhancements, inputFields, computedDeps),
    [virtualFormEnhancements, inputFields.join(',')],
  );
  // Applookup-Referenzen: pro ownKey (Lookup-Feld im Form) die Liste der
  // lookupKeys, die in irgendeiner computed-Formel referenziert werden.
  // MODUS-1: aus dem Spec-Tree extrahiert. MODUS-2: aus dem Build-Time-
  // Export computedApplookupRefs (parse-formulas hat Regex-Pairs gesammelt).
  // Pro (ownKey, lookupKey)-Paar nur einmal; pro ownKey können aber mehrere
  // lookupKeys gleichzeitig auftauchen (z.B. einzelpreis UND karten10_preis
  // beim Yoga-Kurs), und alle werden separat als Inline-Hint gerendert.
  const applookupRefs = useMemo(
    () => mergeApplookupRefs(
      extractApplookupRefs(formEnhancements.computed),
      computedApplookupRefs,
    ),
    [],
  );
  function summaryLabel(k: string): string {
    if (FIELD_LABELS[k]) return FIELD_LABELS[k];
    // Leading underscore(s) als Virtual-Marker abstreifen; Unterstriche zu
    // Leerzeichen, jedes Wort kapitalisieren. Umlaute kommen vom Sub-Agent
    // direkt im Key (z. B. `_buchung_dauer_nächte`) — JS/TS/Vite unterstützen
    // Unicode-Identifier nativ, daher keine ASCII-Transliteration nötig.
    return k.replace(/^_+/, '')
      .split('_')
      .map(w => w.charAt(0).toUpperCase() + w.slice(1))
      .join(' ');
  }
  function formatSummaryValue(k: string, v: unknown): string {
    if (v === undefined || v === null || v === '' || (typeof v === 'number' && !Number.isFinite(v))) return '—';
    const n = typeof v === 'number' ? v : Number(v);
    if (!Number.isFinite(n)) return String(v);
    // Backend-Feld mit €-Label ODER virtueller Computed-Key, dessen Name nach Geld aussieht.
    const looksLikeCurrency = CURRENCY_KEYS.has(k) || /(?:kosten|preis|betrag|gesamt|netto|brutto|summe|mwst|rabatt|anzahlung|umsatz|saldo)/i.test(k);
    if (looksLikeCurrency) {
      return n.toLocaleString(localeTag(), { style: 'currency', currency: CURRENCY, minimumFractionDigits: 2, maximumFractionDigits: 2 });
    }
    return n.toLocaleString(localeTag(), { maximumFractionDigits: 2 });
  }

  return (
    <>
    <Dialog open={open} onOpenChange={v => !v && onClose()}>
      <DialogContent className="max-w-lg max-h-[92vh] flex flex-col overflow-hidden p-0 gap-0 max-sm:[&>button]:size-10 max-sm:[&>button]:grid max-sm:[&>button]:place-items-center max-sm:[&>button]:rounded-full max-sm:[&>button]:border max-sm:[&>button]:border-input max-sm:[&>button]:bg-background max-sm:[&>button]:opacity-100 max-sm:[&>button>svg]:size-5">
        <DialogHeader className="px-6 pt-5 pb-3 border-b flex flex-row items-center gap-3 space-y-0">
          <DialogTitle className="flex-1 truncate text-left">{DIALOG_INTENT}</DialogTitle>
          {enablePhotoScan && (
            <button
              type="button"
              onClick={() => setAiOpen(o => !o)}
              aria-expanded={aiOpen}
              aria-controls="ai-fill-panel"
              className={`shrink-0 inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 max-sm:py-2.5 max-sm:px-4 text-xs font-semibold transition-all mr-7 max-sm:mr-12 shadow-sm ${
                aiOpen
                  ? 'bg-primary text-primary-foreground ring-2 ring-primary/30'
                  : 'bg-primary/10 text-primary border border-primary/30 hover:bg-primary/15 hover:border-primary/50'
              }`}
            >
              <IconSparkles className={`h-3.5 w-3.5 ${aiOpen ? '' : 'text-primary'}`} />
              <span className="hidden sm:inline">{t('smart_fill')}</span>
              <IconChevronDown className={`h-3 w-3 transition-transform ${aiOpen ? 'rotate-180' : ''}`} />
            </button>
          )}
        </DialogHeader>
        {enablePhotoScan && aiOpen && (
          <div id="ai-fill-panel" className="border-b bg-muted/20 px-6 py-4 space-y-3">
            <p className="text-xs text-muted-foreground">{t('scan_header_sub')}</p>
            <div className="flex items-start gap-2 pl-0.5">
              <Checkbox
                id="ai-use-personal-info"
                checked={usePersonalInfo}
                onCheckedChange={(v) => setUsePersonalInfo(!!v)}
                className="mt-0.5"
              />
              <span className="text-xs text-muted-foreground leading-snug">
                <Label htmlFor="ai-use-personal-info" className="text-xs font-normal text-muted-foreground cursor-pointer inline">
                  {t('useinfo_label')}
                </Label>
                {' '}
                <button type="button" onClick={handleShowProfileInfo} className="text-xs text-primary hover:underline whitespace-nowrap">
                  {profileLoading ? t('useinfo_loading') : `(${t('useinfo_more')})`}
                </button>
              </span>
            </div>
            {showProfileInfo && (
              <div className="rounded-md border bg-muted/50 p-2 text-xs max-h-40 overflow-y-auto">
                <p className="font-medium mb-1">{t('profile_preamble')}</p>
                {profileData ? Object.values(profileData).map((v, i) => (
                  <span key={i}>{i > 0 && ", "}{typeof v === "object" ? JSON.stringify(v) : String(v)}</span>
                )) : (
                  <span className="text-muted-foreground">{t('useinfo_error')}</span>
                )}
              </div>
            )}

            <input ref={fileInputRef} type="file" accept="image/*,application/pdf" className="hidden" onChange={handleFileSelect} />
            <input ref={cameraInputRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={handleFileSelect} />

            <div
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              onClick={() => !scanning && fileInputRef.current?.click()}
              className={`
                relative rounded-xl border-2 border-dashed transition-all duration-200 cursor-pointer
                ${scanning
                  ? 'border-primary/40 bg-primary/5'
                  : scanSuccess
                    ? 'border-green-500/40 bg-green-50/50'
                    : dragOver
                      ? 'border-primary bg-primary/10 scale-[1.01]'
                      : 'border-muted-foreground/25 hover:border-primary/50 hover:bg-muted/50'
                }
              `}
            >
              {scanning ? (
                <div className="flex flex-col items-center justify-center py-8 gap-3">
                  <div className="h-14 w-14 rounded-full bg-primary/10 flex items-center justify-center">
                    <IconLoader2 className="h-7 w-7 text-primary animate-spin" />
                  </div>
                  <div className="text-center">
                    <p className="text-sm font-medium">{t('scan_analyzing')}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">{t('scan_analyzing_sub')}</p>
                  </div>
                </div>
              ) : scanSuccess ? (
                <div className="flex flex-col items-center justify-center py-8 gap-3">
                  <div className="h-14 w-14 rounded-full bg-green-100 flex items-center justify-center">
                    <IconCircleCheck className="h-7 w-7 text-green-600" />
                  </div>
                  <div className="text-center">
                    <p className="text-sm font-medium text-green-700">{t('scan_success')}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">{t('scan_success_sub')}</p>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-8 gap-3">
                  <div className="h-14 w-14 rounded-full bg-primary/8 flex items-center justify-center">
                    <IconPhotoPlus className="h-7 w-7 text-primary/70" />
                  </div>
                  <div className="text-center">
                    <p className="text-sm font-medium">{t('scan_upload')}</p>
                  </div>
                </div>
              )}

              {preview && !scanning && (
                <div className="absolute top-2 right-2">
                  <div className="relative group">
                    <img src={preview} alt="" className="h-10 w-10 rounded-md object-cover border shadow-sm" />
                    <button
                      type="button"
                      onClick={e => { e.stopPropagation(); setPreview(null); }}
                      className="absolute -top-1.5 -right-1.5 h-4 w-4 rounded-full bg-muted-foreground/80 text-white flex items-center justify-center"
                    >
                      <IconX className="h-2.5 w-2.5" />
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div className="grid grid-cols-3 gap-2">
              <Button type="button" variant="outline" size="sm" className="h-10 text-xs" disabled={scanning}
                onClick={e => { e.stopPropagation(); cameraInputRef.current?.click(); }}>
                <IconCamera className="h-3.5 w-3.5 mr-1" />{t('scan_camera_btn')}
              </Button>
              <Button type="button" variant="outline" size="sm" className="h-10 text-xs" disabled={scanning}
                onClick={e => { e.stopPropagation(); fileInputRef.current?.click(); }}>
                <IconUpload className="h-3.5 w-3.5 mr-1" />{t('scan_file_btn')}
              </Button>
              <Button type="button" variant="outline" size="sm" className="h-10 text-xs" disabled={scanning}
                onClick={e => {
                  e.stopPropagation();
                  if (fileInputRef.current) {
                    fileInputRef.current.accept = 'application/pdf,.pdf';
                    fileInputRef.current.click();
                    setTimeout(() => { if (fileInputRef.current) fileInputRef.current.accept = 'image/*,application/pdf'; }, 100);
                  }
                }}>
                <IconFileText className="h-3.5 w-3.5 mr-1" />{t('scan_doc_btn')}
              </Button>
            </div>

            <div className="relative">
              <Textarea
                placeholder={t('scan_text_placeholder')}
                value={aiText}
                onChange={e => {
                  setAiText(e.target.value);
                  const el = e.target;
                  el.style.height = 'auto';
                  el.style.height = Math.min(Math.max(el.scrollHeight, 56), 96) + 'px';
                }}
                onKeyDown={e => {
                  if (e.key === 'Enter' && (e.ctrlKey || e.metaKey) && aiText.trim() && !scanning) {
                    e.preventDefault();
                    handleAiExtract();
                  }
                }}
                disabled={scanning}
                rows={2}
                className="pr-12 resize-none text-sm overflow-y-auto"
              />
              <button
                type="button"
                className="absolute right-2 top-2 h-8 w-8 inline-flex items-center justify-center rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                disabled={scanning}
                onClick={async () => {
                  try {
                    const text = await navigator.clipboard.readText();
                    if (text) setAiText(prev => prev ? prev + '\n' + text : text);
                  } catch {}
                }}
                title={t('paste')}
              >
                <IconClipboard className="h-4 w-4" />
              </button>
            </div>
            {aiText.trim() && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="w-full h-9 text-xs"
                disabled={scanning}
                onClick={() => handleAiExtract()}
              >
                <IconSparkles className="h-3.5 w-3.5 mr-1.5" />{t('scan_text_analyze')}
              </Button>
            )}
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-1 flex-col min-h-0 min-w-0 max-sm:[&_input]:h-11">
          <div className="flex-1 overflow-y-auto overflow-x-hidden px-6 py-4 space-y-4 min-w-0">
            {(() => {
              const renderField = (k: string) => {
                const inlineHints = computedLayout.anchors[k] ?? [];
                const refs = applookupRefs[k] ?? [];
                // A field the plan gives to a TOOL. On CREATE it is not shown
                // at all — the value does not exist yet and typing one only
                // gets overwritten. On EDIT it stays a normal input with a
                // note: when a tool could not compose its value (a missing
                // ingredient), this is the only place to repair the record.
                if (SYSTEM_ASSIGNED.includes(k) && !recordId) {
                  return (
                    <div key={k} className="space-y-1.5 min-w-0">
                      <Label>{labelFor(k)}</Label>
                      <p className="text-sm text-muted-foreground">{t('assigned_by_system')}</p>
                    </div>
                  );
                }
                return (
                  <div key={k} className="space-y-1.5 min-w-0">
                    {fieldBlocks[k]}
                    {SYSTEM_ASSIGNED.includes(k) && (
                      <p className="text-xs text-muted-foreground">{t('assigned_by_system')}</p>
                    )}
                    {refs.map(({ lookupKey }) => {
                      // Show the live numeric value the formula will pull from
                      // the selected lookup target (e.g. "Monatspreis: 34,90 €"
                      // under the Tarif combobox). Hidden while no lookup is
                      // selected or the target field is non-numeric.
                      const v = resolveApplookupRef(k, lookupKey, fields as Record<string, unknown>, computedContext);
                      if (v === null) return null;
                      const lbl = APPLOOKUP_LABELS[k]?.[lookupKey] ?? lookupKey;
                      const text = formatSummaryValue(lookupKey, v);
                      return (
                        <div key={`alh-${k}-${lookupKey}`} className="flex items-center gap-1.5 pl-3 text-xs text-muted-foreground">
                          <span className="text-primary/70">→</span>
                          <span>{lbl}</span>
                          <span className="ml-auto font-medium tabular-nums text-foreground">{text}</span>
                        </div>
                      );
                    })}
                    {inlineHints.map((cKey) => {
                      const v = computedValues[cKey];
                      const text = formatSummaryValue(cKey, v);
                      if (text === '—') return null;
                      return (
                        <div key={cKey} className="flex items-center gap-1.5 pl-3 text-xs text-muted-foreground">
                          <span className="text-primary/70">→</span>
                          <span>{summaryLabel(cKey)}</span>
                          <span className="ml-auto font-medium tabular-nums text-foreground">{text}</span>
                        </div>
                      );
                    })}
                  </div>
                );
              };
              return orderedFields.map((item, idx) => {
                if (typeof item === 'string') return renderField(item);
                const cols = item.cols ?? `repeat(${item.row.length}, minmax(0, 1fr))`;
                return (
                  <div key={`row-${idx}`} className="grid gap-3" style={{ gridTemplateColumns: cols }}>
                    {item.row.map(renderField)}
                  </div>
                );
              });
            })()}
            {(computedLayout.aggregates.length > 0 || computedLayout.finalTotal) && (
              <div className="mt-6 pt-4 border-t border-border space-y-1.5">
                {computedLayout.aggregates.length > 0 && (
                  <dl className="space-y-1.5 pb-2">
                    {computedLayout.aggregates.map((k) => {
                      const userVal = (fields as Record<string, unknown>)[k];
                      const computed = computedValues[k];
                      const v = userVal !== undefined && userVal !== null && userVal !== '' ? userVal : computed;
                      return (
                        <div key={k} className="flex justify-between items-baseline gap-3">
                          <dt className="text-sm text-muted-foreground truncate">{summaryLabel(k)}</dt>
                          <dd className="text-sm font-medium tabular-nums whitespace-nowrap">{formatSummaryValue(k, v)}</dd>
                        </div>
                      );
                    })}
                  </dl>
                )}
                {computedLayout.finalTotal && (() => {
                  const k = computedLayout.finalTotal;
                  const userVal = (fields as Record<string, unknown>)[k];
                  const computed = computedValues[k];
                  const v = userVal !== undefined && userVal !== null && userVal !== '' ? userVal : computed;
                  // Innere Border nur wenn aggregates existieren — sonst hätten wir
                  // zwei direkt aufeinanderfolgende Striche (Outer + Inner) mit nur
                  // einer Aggregat-Zeile dazwischen → zu viel visuelles Rauschen.
                  const sep = computedLayout.aggregates.length > 0 ? 'pt-3 border-t border-border' : 'pt-1';
                  return (
                    <div className={`flex justify-between items-baseline gap-3 ${sep}`}>
                      <span className="text-base font-semibold text-foreground">{summaryLabel(k)}</span>
                      <span className="text-lg font-bold tabular-nums whitespace-nowrap text-foreground">{formatSummaryValue(k, v)}</span>
                    </div>
                  );
                })()}
              </div>
            )}
            {showErrors && missingRequired.length > 0 && (
              <p className="text-xs text-destructive flex items-center gap-1.5" role="alert">
                <IconAlertCircle className="h-3.5 w-3.5 shrink-0" />
                {t('missing_required')}
              </p>
            )}
            {recordId && (
              <div className="pt-2 border-t border-border">
                <AttachmentsSection appId={APP_IDS.MITGLIEDER} recordId={recordId} />
              </div>
            )}
          </div>
          {submitError && (
            <div className="flex items-start gap-2 border-t border-destructive/20 bg-destructive/10 px-6 py-2.5 text-sm text-destructive" role="alert">
              <IconAlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
              <span className="min-w-0 break-words">{submitError}</span>
            </div>
          )}
          <DialogFooter className="sticky bottom-0 border-t bg-background/95 backdrop-blur px-6 py-3 gap-2 max-sm:flex-row">
            <Button type="button" variant="outline" onClick={onClose} className="max-sm:h-12 max-sm:flex-1 max-sm:text-base">{t('cancel')}</Button>
            <Button
              type="submit"
              className="max-sm:h-12 max-sm:flex-1 max-sm:text-base"
              disabled={saving || !isDirty || (showErrors && missingRequired.length > 0)}
            >
              {saving ? t('saving') : defaultValues ? t('save') : t('create')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
    </>
  );
}