import type { Mitgliedsantraege, Mitglieder } from '@/types/app';
import { APP_IDS } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';
import {
  RecordSection, RecordField, RecordRelation, RecordAttachments,
} from '@/components/widgets/RecordView';
import { t, appLabel, fieldLabel } from '@/i18n';
import { MediaThumbnail } from '@/components/widgets/MediaViewer';
import { usePermissions } from '@/lib/permissions';
import { displayNameOf } from '@/lib/journey/rules';

export interface MitgliedsantraegeDetailsProps {
  /** Der Record — enriched oder roh; alle Felder werden hier gerendert. */
  record: Mitgliedsantraege;
  /** N:1-Ziel „Mitglieder": volle Liste (Hook-Array) — der Block löst Name + Schlüsselfelder selbst auf. */
  mitgliederList: Mitglieder[];
  /** Klick auf die Mitglieder-Relation → overlay.push auf dessen Detail. */
  onOpenMitglieder?: (record: Mitglieder) => void;
}

export function MitgliedsantraegeDetails({
  record,
  mitgliederList,
  onOpenMitglieder,
}: MitgliedsantraegeDetailsProps) {
  // attachments are a write to this record — read-only without the platform right
  const perms = usePermissions();
  const mitgliedTarget = mitgliederList.find(r => r.record_id === extractRecordId(record.fields.mitglied));
  return (
    <>
      <RecordSection title={t('details')} cols={2}>
        <RecordField label={fieldLabel('mitgliedsantraege', 'mitgliedsart')} value={record.fields.mitgliedsart} format="pill" />
        <RecordField label={fieldLabel('mitgliedsantraege', 'nachweis')} className="md:col-span-2">
          {record.fields.nachweis ? (
            <MediaThumbnail src={record.fields.nachweis as string} fit="contain" className="max-h-64 w-full rounded-lg" />
          ) : '—'}
        </RecordField>
        <RecordField label={fieldLabel('mitgliedsantraege', 'foerderbetrag')} value={record.fields.foerderbetrag} format="text" />
        <RecordField label={fieldLabel('mitgliedsantraege', 'anrede')} value={record.fields.anrede} format="pill" />
        <RecordField label={fieldLabel('mitgliedsantraege', 'vorname')} value={record.fields.vorname} format="text" />
        <RecordField label={fieldLabel('mitgliedsantraege', 'nachname')} value={record.fields.nachname} format="text" />
        <RecordField label={fieldLabel('mitgliedsantraege', 'geburtsdatum')} value={record.fields.geburtsdatum} format="date" />
        <RecordField label={fieldLabel('mitgliedsantraege', 'strasse')} value={record.fields.strasse} format="text" />
        <RecordField label={fieldLabel('mitgliedsantraege', 'plz')} value={record.fields.plz} format="text" />
        <RecordField label={fieldLabel('mitgliedsantraege', 'ort')} value={record.fields.ort} format="text" />
        <RecordField label={fieldLabel('mitgliedsantraege', 'email')} value={record.fields.email} format="email" />
        <RecordField label={fieldLabel('mitgliedsantraege', 'telefon')} value={record.fields.telefon} format="text" />
        <RecordField label={fieldLabel('mitgliedsantraege', 'erziehungsberechtigter_zustimmung')} value={record.fields.erziehungsberechtigter_zustimmung} format="bool" />
        <RecordField label={fieldLabel('mitgliedsantraege', 'erziehungsberechtigter_vorname')} value={record.fields.erziehungsberechtigter_vorname} format="text" />
        <RecordField label={fieldLabel('mitgliedsantraege', 'erziehungsberechtigter_nachname')} value={record.fields.erziehungsberechtigter_nachname} format="text" />
        <RecordField label={fieldLabel('mitgliedsantraege', 'erziehungsberechtigter_email')} value={record.fields.erziehungsberechtigter_email} format="email" />
        <RecordField label={fieldLabel('mitgliedsantraege', 'familie_1_vorname')} value={record.fields.familie_1_vorname} format="text" />
        <RecordField label={fieldLabel('mitgliedsantraege', 'familie_1_nachname')} value={record.fields.familie_1_nachname} format="text" />
        <RecordField label={fieldLabel('mitgliedsantraege', 'familie_1_geburtsdatum')} value={record.fields.familie_1_geburtsdatum} format="date" />
        <RecordField label={fieldLabel('mitgliedsantraege', 'familie_2_vorname')} value={record.fields.familie_2_vorname} format="text" />
        <RecordField label={fieldLabel('mitgliedsantraege', 'familie_2_nachname')} value={record.fields.familie_2_nachname} format="text" />
        <RecordField label={fieldLabel('mitgliedsantraege', 'familie_2_geburtsdatum')} value={record.fields.familie_2_geburtsdatum} format="date" />
        <RecordField label={fieldLabel('mitgliedsantraege', 'familie_3_vorname')} value={record.fields.familie_3_vorname} format="text" />
        <RecordField label={fieldLabel('mitgliedsantraege', 'familie_3_nachname')} value={record.fields.familie_3_nachname} format="text" />
        <RecordField label={fieldLabel('mitgliedsantraege', 'familie_3_geburtsdatum')} value={record.fields.familie_3_geburtsdatum} format="date" />
        <RecordField label={fieldLabel('mitgliedsantraege', 'familie_weitere')} value={record.fields.familie_weitere} format="longtext" className="md:col-span-2" />
        <RecordField label={fieldLabel('mitgliedsantraege', 'arbeitsgruppen')} value={Array.isArray(record.fields.arbeitsgruppen) ? record.fields.arbeitsgruppen.map((v: unknown) => (v && typeof v === 'object' && 'label' in v) ? (v as {label: unknown}).label : v).join(', ') : null} format="text" />
        <RecordField label={fieldLabel('mitgliedsantraege', 'zeitschrift')} value={record.fields.zeitschrift} format="pill" />
        <RecordField label={fieldLabel('mitgliedsantraege', 'spende')} value={record.fields.spende} format="text" />
        <RecordField label={fieldLabel('mitgliedsantraege', 'kontoinhaber')} value={record.fields.kontoinhaber} format="text" />
        <RecordField label={fieldLabel('mitgliedsantraege', 'iban')} value={record.fields.iban} format="text" />
        <RecordField label={fieldLabel('mitgliedsantraege', 'sepa_zustimmung')} value={record.fields.sepa_zustimmung} format="bool" />
        <RecordField label={fieldLabel('mitgliedsantraege', 'jahresbeitrag')} value={record.fields.jahresbeitrag} format="text" />
        <RecordField label={fieldLabel('mitgliedsantraege', 'satzung_akzeptiert')} value={record.fields.satzung_akzeptiert} format="bool" />
        <RecordField label={fieldLabel('mitgliedsantraege', 'datenschutz_akzeptiert')} value={record.fields.datenschutz_akzeptiert} format="bool" />
      </RecordSection>

      {/* N:1 — verknüpfte Records: IMMER klickbar, nie eine Text-Sackgasse. */}
      <RecordSection title={t('relations')} cols={1}>
        <RecordRelation
          label={fieldLabel('mitgliedsantraege', 'mitglied')}
          name={mitgliedTarget ? (displayNameOf('mitglieder', mitgliedTarget.fields as Record<string, unknown>) || '—') : '—'}
          meta={[mitgliedTarget?.fields.email, mitgliedTarget?.fields.telefon].filter(Boolean).join(' · ') || undefined}
          onClick={mitgliedTarget && onOpenMitglieder ? () => onOpenMitglieder!(mitgliedTarget!) : undefined}
        />
      </RecordSection>

      <RecordAttachments appId={APP_IDS.MITGLIEDSANTRAEGE} recordId={record.record_id} readOnly={!perms.canWrite('mitgliedsantraege')} />
    </>
  );
}
