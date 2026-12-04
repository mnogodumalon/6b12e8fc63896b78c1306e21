/**
 * Mitglied aus Antrag anlegen — 4-Schritt-Wizard.
 * Steps: 1) Offenen Antrag wählen → 2) Angaben prüfen (Straße/Hausnummer trennen) → 3) Familienmitglieder übernehmen (nur bei Familie) → 4) Prüfen & anlegen.
 * Reads: mitgliedsantraege. Writes: mitglieder (Hauptmitglied + weitere Familienmitglieder), mitgliedsantraege (Verknüpfung zum Mitglied).
 * Composes: IntentWizardShell, EntitySelectStep, Bound, ListEntries, SuggestionPicker, StepNav, SummaryStep, SuccessStep.
 */
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { IntentWizardShell, WizardStep } from '@/components/blocks/IntentWizardShell';
import { EntitySelectStep } from '@/components/blocks/EntitySelectStep';
import { Bound } from '@/components/blocks/Bound';
import { ListEntries } from '@/components/blocks/ListEntries';
import { SuggestionPicker } from '@/components/blocks/SuggestionPicker';
import { StepNav } from '@/components/blocks/StepNav';
import { SummaryStep } from '@/components/blocks/SummaryStep';
import { SuccessStep } from '@/components/blocks/SuccessStep';
import { fieldText, fieldLookup, fieldRef, suggestionLines } from '@/lib/journey';
import { useMitgliedAusAntragAnlegenFlow } from '@/lib/journey/flows/MitgliedAusAntragAnlegen';
import { tx } from '@/i18n';

// "Musterweg 12a" → { strasse: "Musterweg", hausnummer: "12a" }
function splitStrasse(raw: string): { strasse: string; hausnummer: string } | null {
  const m = raw.trim().match(/^(.*?\S)\s+(\d+\s?[a-zA-Z]?(?:\s?[-/]\s?\d+\s?[a-zA-Z]?)?)$/);
  if (!m) return null;
  return { strasse: m[1], hausnummer: m[2].replace(/\s+/g, '') };
}

export default function MitgliedAusAntragAnlegenPage() {
  const [step, setStep] = useState(1);
  const [splitNote, setSplitNote] = useState<string | null>(null);

  const flow = useMitgliedAusAntragAnlegenFlow({
    steps: {
      mitgliedsantraege: 1,
      anrede: 2, vorname: 2, nachname: 2, geburtsdatum: 2, strasse: 2, hausnummer: 2, plz: 2, ort: 2,
      email: 2, telefon: 2, mitgliedsart: 2, arbeitsgruppen: 2, zeitschrift: 2, kontoinhaber: 2, iban: 2, sepa_mandat: 2,
    },
    items: {
      mitgliedsantraege: r => ({
        id: r.id,
        title: `${fieldText(r, 'vorname')} ${fieldText(r, 'nachname')}`.trim(),
        subtitle: [fieldLookup(r, 'mitgliedsart')?.label, fieldText(r, 'email')].filter(Boolean).join(' · '),
      }),
    },
    where: {
      mitgliedsantraege: r => !fieldRef(r, 'mitglied'),
    },
  });

  const member = flow.forms.mitglieder;
  const isFamilie = member.get('mitgliedsart') === 'familie';

  const trenne = () => {
    const parts = splitStrasse(String(member.get('strasse') ?? ''));
    if (!parts) {
      setSplitNote(tx('Keine Hausnummer am Ende gefunden — bitte Straße und Hausnummer selbst eintragen.'));
      return;
    }
    member.set('strasse', parts.strasse);
    member.set('hausnummer', parts.hausnummer);
    setSplitNote(null);
  };

  // "Anna Muster, 12.03.2010" → Vorname, Nachname, Geburtsdatum (best effort; the fields stay editable)
  const nimmVorschlag = (line: string) => {
    const f = flow.forms.mitglieder2;
    const date = line.match(/(\d{1,2})\.(\d{1,2})\.(\d{4})/);
    const names = line.replace(/\d{1,2}\.\d{1,2}\.\d{4}/, '').replace(/[,;()]/g, ' ').trim().split(/\s+/).filter(Boolean);
    f.set('vorname', names[0] ?? line);
    if (names.length > 1) f.set('nachname', names.slice(1).join(' '));
    if (date) f.set('geburtsdatum', `${date[3]}-${date[2].padStart(2, '0')}-${date[1].padStart(2, '0')}`);
  };

  return (
    <IntentWizardShell
      title={tx('Mitglied aus Antrag anlegen')}
      currentStep={step}
      onStepChange={setStep}
      forms={flow.formList}
      draftKey={flow.draftKey}
      intro={{
        description: tx('Einen eingegangenen Mitgliedsantrag prüfen und daraus das Mitglied anlegen.'),
        needs: [tx('Einen offenen Mitgliedsantrag')],
      }}
    >
      <WizardStep label={tx('Antrag')} description={tx('Welcher offene Antrag soll zum Mitglied werden?')}>
        <EntitySelectStep
          {...flow.picks.mitgliedsantraege.select}
          {...flow.pick('mitgliedsantraege')}
          searchPlaceholder={tx('Name oder E-Mail …')}
          emptyText={tx('Es gibt keinen Antrag, zu dem noch kein Mitglied angelegt wurde.')}
        />
      </WizardStep>

      <WizardStep
        label={tx('Angaben')}
        needs={['mitgliedsantraege']}
        description={tx('Angaben aus dem Antrag prüfen, bei Bedarf korrigieren und Straße und Hausnummer trennen.')}
      >
        <div className="space-y-4">
          <Bound form={member} name="anrede" />
          <div className="grid gap-4 sm:grid-cols-2">
            <Bound form={member} name="vorname" />
            <Bound form={member} name="nachname" />
          </div>
          <Bound form={member} name="geburtsdatum" />
          <div className="grid gap-4 sm:grid-cols-[2fr_1fr]">
            <Bound form={member} name="strasse" />
            <Bound form={member} name="hausnummer" />
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Button type="button" variant="outline" onClick={trenne}>
              {tx('Hausnummer von Straße trennen')}
            </Button>
            {splitNote && <p className="text-sm text-muted-foreground">{splitNote}</p>}
          </div>
          <div className="grid gap-4 sm:grid-cols-[1fr_2fr]">
            <Bound form={member} name="plz" />
            <Bound form={member} name="ort" />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Bound form={member} name="email" />
            <Bound form={member} name="telefon" />
          </div>
          <Bound form={member} name="mitgliedsart" />
          <Bound form={member} name="arbeitsgruppen" />
          <Bound form={member} name="zeitschrift" />
          <div className="grid gap-4 sm:grid-cols-2">
            <Bound form={member} name="kontoinhaber" />
            <Bound form={member} name="iban" />
          </div>
          <Bound form={member} name="sepa_mandat" />
          <StepNav
            onBack={() => setStep(1)}
            onNext={() => flow.validateStep(2)}
            nextStepLabel={isFamilie ? tx('Familienmitglieder') : tx('Prüfen')}
          />
        </div>
      </WizardStep>

      <WizardStep
        label={tx('Familie')}
        enabledIf={isFamilie}
        needs={['mitgliedsantraege']}
        description={tx('Jedes weitere Familienmitglied wird als eigenes Mitglied angelegt und mit dem Hauptmitglied verknüpft.')}
      >
        <div className="space-y-4">
          <ListEntries list={flow.lists.mitglieder2} addLabel={tx('Familienmitglied hinzufügen')}>
            <SuggestionPicker
              suggestions={suggestionLines(flow.targets.mitgliedsantraege.record?.fields.familie_weitere)}
              value={flow.forms.mitglieder2.get('vorname')}
              onPick={nimmVorschlag}
              label={tx('Aus dem Antrag übernehmen')}
              emptyText={tx('Im Antrag stehen keine weiteren Familienmitglieder.')}
            />
            <Bound form={flow.forms.mitglieder2} name="anrede" />
            <div className="grid gap-4 sm:grid-cols-2">
              <Bound form={flow.forms.mitglieder2} name="vorname" />
              <Bound form={flow.forms.mitglieder2} name="nachname" />
            </div>
            <Bound form={flow.forms.mitglieder2} name="geburtsdatum" />
            <div className="grid gap-4 sm:grid-cols-[2fr_1fr]">
              <Bound form={flow.forms.mitglieder2} name="strasse" />
              <Bound form={flow.forms.mitglieder2} name="hausnummer" />
            </div>
            <div className="grid gap-4 sm:grid-cols-[1fr_2fr]">
              <Bound form={flow.forms.mitglieder2} name="plz" />
              <Bound form={flow.forms.mitglieder2} name="ort" />
            </div>
            <Bound form={flow.forms.mitglieder2} name="email" />
          </ListEntries>
          <StepNav onBack={() => setStep(2)} onNext={() => flow.validateStep(3)} nextStepLabel={tx('Prüfen')} />
        </div>
      </WizardStep>

      <WizardStep label={tx('Prüfen')} description={tx('Alles richtig? Dann wird das Mitglied angelegt.')}>
        {!flow.submit.done && (
          <SummaryStep
            forms={flow.formList}
            submit={flow.submit}
            items={[{ key: 'status', label: tx('Status'), value: tx('Beantragt') }]}
            whatHappensNext={tx('Das Mitglied wird angelegt und im Antrag verknüpft. Aktiviert wird es im nächsten Schritt.')}
          />
        )}
      </WizardStep>

      {flow.submit.result && (
        <SuccessStep
          result={flow.submit.result}
          forms={flow.formList}
          submit={flow.submit}
          next={[
            { label: tx('Mitglied aktivieren'), href: '#/intents/mitglied-aktivieren' },
            { label: tx('Zum Dashboard'), href: '#/' },
          ]}
        />
      )}
    </IntentWizardShell>
  );
}
