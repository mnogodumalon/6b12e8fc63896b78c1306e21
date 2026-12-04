/**
 * Mitglied aktivieren — 3-Schritt-Wizard.
 * Steps: 1) Mitglied im Status „beantragt“ wählen → 2) Angaben prüfen → 3) Bestätigen (Status aktiv, Eintrittsdatum heute).
 * Reads: mitglieder. Writes: mitglieder (update: status, eintrittsdatum).
 * Composes: IntentWizardShell, EntitySelectStep, StepNav, SummaryStep, SuccessStep.
 */
import { useRef, useState } from 'react';
import { format } from 'date-fns';
import { IconAlertTriangle } from '@tabler/icons-react';
import { IntentWizardShell, WizardStep } from '@/components/blocks/IntentWizardShell';
import { EntitySelectStep } from '@/components/blocks/EntitySelectStep';
import { StepNav } from '@/components/blocks/StepNav';
import { SummaryStep } from '@/components/blocks/SummaryStep';
import { SuccessStep } from '@/components/blocks/SuccessStep';
import { fieldText, fieldLookup, fieldDate } from '@/lib/journey';
import { useMitgliedAktivierenFlow } from '@/lib/journey/flows/MitgliedAktivieren';
import { tx } from '@/i18n';

export default function MitgliedAktivierenPage() {
  const [step, setStep] = useState(1);
  const pickedId = useRef<string | null>(null);

  const flow = useMitgliedAktivierenFlow({
    steps: { mitglieder: 1 },
    items: {
      mitglieder: (r, _ctx) => ({
        id: r.id,
        title: `${fieldText(r, 'vorname')} ${fieldText(r, 'nachname')}`.trim(),
        subtitle: [fieldLookup(r, 'mitgliedsart')?.label, fieldText(r, 'mitgliedsnummer')].filter(Boolean).join(' · '),
      }),
    },
    where: {
      mitglieder: r => fieldLookup(r, 'status')?.key === 'beantragt',
    },
    check: async ({ port }) => {
      const id = pickedId.current;
      if (!id) return null;
      const fresh = await port.get('mitglieder', id);
      if (!fresh || !fieldText(fresh, 'mitgliedsnummer')) {
        return tx('Das Mitglied hat noch keine Mitgliedsnummer und kann nicht aktiviert werden.');
      }
      return null;
    },
  });

  const record = flow.targets.mitglieder?.record ?? null;
  pickedId.current = record?.id ?? null;
  const nummer = record ? fieldText(record, 'mitgliedsnummer') : '';
  const today = format(new Date(), 'dd.MM.yyyy');

  const rows: Array<{ label: string; value: string }> = record
    ? [
        { label: tx('Name'), value: `${fieldText(record, 'vorname')} ${fieldText(record, 'nachname')}`.trim() },
        { label: tx('Mitgliedsnummer'), value: nummer || '—' },
        { label: tx('Mitgliedsart'), value: fieldLookup(record, 'mitgliedsart')?.label ?? '—' },
        { label: tx('Aktueller Status'), value: fieldLookup(record, 'status')?.label ?? '—' },
        { label: tx('Eintrittsdatum'), value: fieldDate(record, 'eintrittsdatum') ?? '—' },
      ]
    : [];

  return (
    <IntentWizardShell
      title={tx('Mitglied aktivieren')}
      currentStep={step}
      onStepChange={setStep}
      forms={flow.formList}
      draftKey={flow.draftKey}
      intro={{
        description: tx('Ein geprüftes Mitglied auf aktiv setzen und das Eintrittsdatum eintragen.'),
        needs: [tx('Ein Mitglied im Status „beantragt“'), tx('Die vergebene Mitgliedsnummer')],
      }}
    >
      <WizardStep label={tx('Mitglied')} description={tx('Welches beantragte Mitglied soll aktiviert werden?')}>
        <EntitySelectStep
          {...flow.picks.mitglieder.select}
          {...flow.pick('mitglieder')}
          searchPlaceholder={tx('Vor- oder Nachname …')}
          emptyText={tx('Kein Mitglied im Status „beantragt“ gefunden.')}
        />
      </WizardStep>

      <WizardStep label={tx('Angaben prüfen')} description={tx('Stimmen die Daten? Ohne Mitgliedsnummer ist keine Aktivierung möglich.')} needs={['mitglieder']}>
        <div className="space-y-4">
          <dl className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card">
            {rows.map(row => (
              <div key={row.label} className="flex flex-wrap items-baseline justify-between gap-2 px-4 py-3">
                <dt className="text-sm text-muted-foreground">{row.label}</dt>
                <dd className="min-w-0 truncate text-sm font-medium text-foreground">{row.value}</dd>
              </div>
            ))}
          </dl>
          {record && !nummer && (
            <div className="flex items-start gap-2 rounded-xl bg-amber-100 p-3 text-sm text-amber-800">
              <IconAlertTriangle size={18} className="mt-0.5 shrink-0" />
              <span>{tx('Das Mitglied hat noch keine Mitgliedsnummer und kann nicht aktiviert werden.')}</span>
            </div>
          )}
          <StepNav
            onBack={() => setStep(1)}
            onNext={() => (nummer ? flow.validateStep(2) : tx('Das Mitglied hat noch keine Mitgliedsnummer und kann nicht aktiviert werden.'))}
            nextStepLabel={tx('Bestätigen')}
          />
        </div>
      </WizardStep>

      <WizardStep label={tx('Aktivieren')} description={tx('Status wird aktiv, Eintrittsdatum ist heute.')}>
        {!flow.submit.done && (
          <SummaryStep
            forms={flow.formList}
            submit={flow.submit}
            items={[
              { key: 'neuer_status', label: tx('Neuer Status'), value: tx('Aktiv') },
              { key: 'neues_eintrittsdatum', label: tx('Eintrittsdatum'), value: today },
            ]}
            whatHappensNext={tx('Das Mitglied ist sofort aktiv; die Aktivierung lässt sich danach noch zurücknehmen.')}
          />
        )}
      </WizardStep>

      {flow.submit.result && (
        <SuccessStep
          result={flow.submit.result}
          forms={flow.formList}
          submit={flow.submit}
          undo={flow.undo}
          next={[
            { label: tx('Weiteres Mitglied aus Antrag anlegen'), href: '#/intents/mitglied-aus-antrag-anlegen' },
            { label: tx('Zum Dashboard'), href: '#/' },
          ]}
        />
      )}
    </IntentWizardShell>
  );
}
