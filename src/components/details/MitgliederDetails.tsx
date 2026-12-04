import type { Mitglieder, Mitgliedsantraege } from '@/types/app';
import { APP_IDS } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';
import {
  RecordSection, RecordField, RecordRelation, RecordAttachments,
} from '@/components/widgets/RecordView';
import { t, appLabel, fieldLabel } from '@/i18n';
import { SatelliteSection } from '@/components/SatelliteSection';
import { usePermissions } from '@/lib/permissions';
import { displayNameOf, displayPart } from '@/lib/journey/rules';

export interface MitgliederDetailsProps {
  /** Der Record — enriched oder roh; alle Felder werden hier gerendert. */
  record: Mitglieder;
  /** N:1-Ziel „Mitglieder": volle Liste (Hook-Array) — der Block löst Name + Schlüsselfelder selbst auf. */
  mitgliederList: Mitglieder[];
  /** Klick auf die Mitglieder-Relation → overlay.push auf dessen Detail. */
  onOpenMitglieder?: (record: Mitglieder) => void;
  /** 1:N „Mitgliedsanträge" (mitglied): VOLLE Liste — der Block filtert auf diesen Record. */
  mitgliedsantraegeList: Mitgliedsantraege[];
  /** Zeilen-Klick → overlay.push auf das Mitgliedsantraege-Detail (nie der Edit-Dialog). */
  onOpenMitgliedsantraege: (record: Mitgliedsantraege) => void;
  /** Kontextuelles „+": öffnet den Mitgliedsantraege-Dialog mit diesem Record vorgesetzt. */
  onAddMitgliedsantraege?: () => void;
}

export function MitgliederDetails({
  record,
  mitgliederList,
  onOpenMitglieder,
  mitgliedsantraegeList,
  onOpenMitgliedsantraege,
  onAddMitgliedsantraege,
}: MitgliederDetailsProps) {
  // attachments are a write to this record — read-only without the platform right
  const perms = usePermissions();
  const hauptmitgliedTarget = mitgliederList.find(r => r.record_id === extractRecordId(record.fields.hauptmitglied));
  return (
    <>
      <RecordSection title={t('details')} cols={2}>
        <RecordField label={fieldLabel('mitglieder', 'anrede')} value={record.fields.anrede} format="pill" />
        <RecordField label={fieldLabel('mitglieder', 'vorname')} value={record.fields.vorname} format="text" />
        <RecordField label={fieldLabel('mitglieder', 'nachname')} value={record.fields.nachname} format="text" />
        <RecordField label={fieldLabel('mitglieder', 'geburtsdatum')} value={record.fields.geburtsdatum} format="date" />
        <RecordField label={fieldLabel('mitglieder', 'strasse')} value={record.fields.strasse} format="text" />
        <RecordField label={fieldLabel('mitglieder', 'hausnummer')} value={record.fields.hausnummer} format="text" />
        <RecordField label={fieldLabel('mitglieder', 'plz')} value={record.fields.plz} format="text" />
        <RecordField label={fieldLabel('mitglieder', 'ort')} value={record.fields.ort} format="text" />
        <RecordField label={fieldLabel('mitglieder', 'email')} value={record.fields.email} format="email" />
        <RecordField label={fieldLabel('mitglieder', 'telefon')} value={record.fields.telefon} format="text" />
        <RecordField label={fieldLabel('mitglieder', 'mitgliedsart')} value={record.fields.mitgliedsart} format="pill" />
        <RecordField label={fieldLabel('mitglieder', 'mitgliedsnummer')} value={record.fields.mitgliedsnummer} format="text" />
        <RecordField label={fieldLabel('mitglieder', 'status')} value={record.fields.status} format="pill" />
        <RecordField label={fieldLabel('mitglieder', 'eintrittsdatum')} value={record.fields.eintrittsdatum} format="date" />
        <RecordField label={fieldLabel('mitglieder', 'arbeitsgruppen')} value={Array.isArray(record.fields.arbeitsgruppen) ? record.fields.arbeitsgruppen.map((v: unknown) => (v && typeof v === 'object' && 'label' in v) ? (v as {label: unknown}).label : v).join(', ') : null} format="text" />
        <RecordField label={fieldLabel('mitglieder', 'zeitschrift')} value={record.fields.zeitschrift} format="pill" />
        <RecordField label={fieldLabel('mitglieder', 'kontoinhaber')} value={record.fields.kontoinhaber} format="text" />
        <RecordField label={fieldLabel('mitglieder', 'iban')} value={record.fields.iban} format="text" />
        <RecordField label={fieldLabel('mitglieder', 'sepa_mandat')} value={record.fields.sepa_mandat} format="bool" />
      </RecordSection>

      {/* N:1 — verknüpfte Records: IMMER klickbar, nie eine Text-Sackgasse. */}
      <RecordSection title={t('relations')} cols={1}>
        <RecordRelation
          label={fieldLabel('mitglieder', 'hauptmitglied')}
          name={hauptmitgliedTarget ? (displayNameOf('mitglieder', hauptmitgliedTarget.fields as Record<string, unknown>) || '—') : '—'}
          meta={[hauptmitgliedTarget?.fields.email, hauptmitgliedTarget?.fields.telefon].filter(Boolean).join(' · ') || undefined}
          onClick={hauptmitgliedTarget && onOpenMitglieder ? () => onOpenMitglieder!(hauptmitgliedTarget!) : undefined}
        />
      </RecordSection>

      <SatelliteSection
        title={appLabel('mitgliedsantraege')}
        items={mitgliedsantraegeList.filter(r => extractRecordId(r.fields.mitglied) === record.record_id)}
        map={r => ({ name: displayNameOf('mitgliedsantraege', r.fields as Record<string, unknown>) || appLabel('mitgliedsantraege'), meta: displayPart(r.fields.geburtsdatum) })}
        onOpen={onOpenMitgliedsantraege}
        onAdd={onAddMitgliedsantraege}
        getKey={r => r.record_id}
      />

      <RecordAttachments appId={APP_IDS.MITGLIEDER} recordId={record.record_id} readOnly={!perms.canWrite('mitglieder')} />
    </>
  );
}
