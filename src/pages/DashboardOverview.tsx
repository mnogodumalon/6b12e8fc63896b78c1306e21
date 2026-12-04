import { useMemo, useState } from 'react';
import { format } from 'date-fns';
import { IconInbox, IconUserCheck, IconIdBadge2, IconPlus } from '@tabler/icons-react';
import type { DashboardData } from '@/hooks/useDashboardData';
import { useEntityCrud } from '@/components/EntityCrud';
import { flowActionFor, countOf } from '@/config/plan';
import { LOOKUP_OPTIONS } from '@/types/app';
import { lookupKey, formatDate, formatCurrency } from '@/lib/formatters';
import { tx, appLabel, dateFnsLocale } from '@/i18n';
import { useClock, gruss, namen, undoToast } from '@/lib/polish';
import { DashboardGrid } from '@/components/DashboardGrid';
import { StatStrip, StatStripItem } from '@/components/StatCard';
import { WorkList } from '@/components/WorkList';
import { Button } from '@/components/ui/button';
import { KanbanWidget, type KanbanCard } from '@/components/widgets/KanbanWidget';

export default function DashboardOverview({ data }: { data: DashboardData }) {
  const crud = useEntityCrud(data, {
    footer: (top) => {
      if (top.type === 'mitgliedsantraege' && !top.record.fields.mitglied) {
        const go = flowActionFor('mitgliedsantraege', 'mitglied', top.record.record_id);
        return go ? { label: tx('Mitglied aus Antrag anlegen'), onClick: go } : undefined;
      }
      if (top.type === 'mitglieder' && lookupKey(top.record.fields.status) === 'beantragt') {
        const go = flowActionFor('mitglieder', 'status', top.record.record_id, 'aktiv');
        return go ? { label: tx('Mitglied aktivieren'), onClick: go } : undefined;
      }
      return undefined;
    },
  });
  const enrichedMitglieder = crud.enriched.mitglieder;
  const enrichedAntraege = crud.enriched.mitgliedsantraege;
  const clock = useClock();
  const [onlyNoNumber, setOnlyNoNumber] = useState(false);

  const todayKey = format(clock, 'yyyy-MM-dd');

  const offeneAntraege = useMemo(
    () => enrichedAntraege
      .filter(a => !a.fields.mitglied)
      .sort((a, b) => (a.createdat || '').localeCompare(b.createdat || '')),
    [enrichedAntraege],
  );
  const ohneNummer = useMemo(
    () => enrichedMitglieder.filter(m => !m.fields.mitgliedsnummer?.trim() && lookupKey(m.fields.status) !== 'beendet'),
    [enrichedMitglieder],
  );
  const aktive = enrichedMitglieder.filter(m => lookupKey(m.fields.status) === 'aktiv').length;
  const beitragOffen = offeneAntraege.reduce((s, a) => s + (a.fields.jahresbeitrag ?? 0), 0);

  const columns = (LOOKUP_OPTIONS['mitglieder']?.['status'] ?? []).map(o => ({ key: o.key, label: o.label }));
  const visible = onlyNoNumber ? ohneNummer : enrichedMitglieder;
  const cards: KanbanCard[] = visible
    .map(m => {
      const name = `${m.fields.vorname ?? ''} ${m.fields.nachname ?? ''}`.trim() || '—';
      const nr = m.fields.mitgliedsnummer?.trim();
      return {
        id: m.record_id,
        column: lookupKey(m.fields.status) ?? 'beantragt',
        title: name,
        subtitle: (
          <span>
            {nr ? tx`Nr. ${nr}` : tx('Keine Nummer')}
            {m.fields.mitgliedsart?.label ? ` · ${m.fields.mitgliedsart.label.split(' (')[0]}` : ''}
            {m.hauptmitgliedName ? ` · ${tx('Familie von')} ${m.hauptmitgliedName}` : ''}
          </span>
        ),
        tone: nr ? undefined : ('warning' as const),
      };
    })
    .sort((a, b) => String(a.title).localeCompare(String(b.title)));

  const openMitglied = (id: string) => {
    const r = data.mitglieder.find(x => x.record_id === id);
    if (r) crud.mitglieder.openDetail(r);
  };

  const ctx = offeneAntraege.length > 0
    ? tx`${namen(offeneAntraege.map(a => a.fields.vorname ?? a.fields.nachname ?? ''))} warten auf deine Prüfung.`
    : ohneNummer.length > 0
      ? tx`${namen(ohneNummer.map(m => m.fields.vorname ?? m.fields.nachname ?? ''))} brauchen noch eine Mitgliedsnummer.`
      : tx('Alle Anträge sind bearbeitet — nichts wartet auf dich.');

  void todayKey;
  const dateLocale = dateFnsLocale();
  void dateLocale;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight">{gruss(clock)}</h1>
          <p className="text-sm text-muted-foreground">{ctx}</p>
        </div>
        {crud.mitglieder.canWrite && (
          <Button onClick={() => crud.mitglieder.openCreate({ status: 'beantragt' })}>
            <IconPlus size={16} className="shrink-0" />
            <span>{tx('Mitglied erfassen')}</span>
          </Button>
        )}
      </div>

      <DashboardGrid
        variant="wide"
        kpis={
          <StatStrip>
            <StatStripItem
              title={tx('Offene Anträge')}
              value={offeneAntraege.length}
              icon={<IconInbox size={18} className="text-muted-foreground" />}
              tone={offeneAntraege.length > 0 ? 'primary' : 'default'}
            />
            <StatStripItem
              title={tx('Beitrag offener Anträge')}
              value={formatCurrency(beitragOffen)}
              icon={<IconIdBadge2 size={18} className="text-muted-foreground" />}
            />
            <StatStripItem
              title={tx('Ohne Mitgliedsnummer')}
              value={ohneNummer.length}
              icon={<IconUserCheck size={18} className="text-muted-foreground" />}
              tone={ohneNummer.length > 0 ? 'warning' : 'default'}
              onClick={() => setOnlyNoNumber(v => !v)}
              active={onlyNoNumber}
            />
            <StatStripItem
              title={tx('Aktive Mitglieder')}
              value={aktive}
              icon={<IconUserCheck size={18} className="text-muted-foreground" />}
            />
          </StatStrip>
        }
        primary={
          <KanbanWidget
            cards={cards}
            columns={columns}
            defaultCollapsed={['beendet']}
            onCardClick={c => openMitglied(c.id)}
            onCardMove={(id, col) => {
              if (col !== 'aktiv') return tx('Den Status ändert die Geschäftsstelle über „Mitglied aktivieren“.');
              const go = flowActionFor('mitglieder', 'status', id, 'aktiv');
              if (go) { go(); undoToast(tx('Aktivierung gestartet')); }
              return tx('Im Ablauf bestätigen');
            }}
            onAddCard={crud.mitglieder.canWrite ? col => crud.mitglieder.openCreate({ status: col }) : undefined}
          />
        }
        aside={
          <>
            <WorkList
              title={tx('Anträge zur Prüfung')}
              items={offeneAntraege.map(a => {
                const go = flowActionFor('mitgliedsantraege', 'mitglied', a.record_id);
                return {
                  id: a.record_id,
                  title: `${a.fields.vorname ?? ''} ${a.fields.nachname ?? ''}`.trim() || '—',
                  secondLine: (
                    <>
                      <span className="font-medium text-primary">{a.fields.mitgliedsart?.label?.split(' (')[0] ?? tx('Antrag')}</span>
                      <span className="text-muted-foreground"> · {formatDate(a.createdat)}</span>
                    </>
                  ),
                  action: go ? { label: tx('Anlegen'), onClick: go } : undefined,
                };
              })}
              onItemClick={id => {
                const r = data.mitgliedsantraege.find(x => x.record_id === id);
                if (r) crud.mitgliedsantraege.openDetail(r);
              }}
              empty={{ text: tx('Keine neuen Anträge — sobald jemand online beantragt, erscheint der Antrag hier.') }}
            />
            <WorkList
              title={tx('Ohne Mitgliedsnummer')}
              items={ohneNummer.map(m => {
                const go = lookupKey(m.fields.status) === 'beantragt' ? flowActionFor('mitglieder', 'status', m.record_id, 'aktiv') : null;
                return {
                  id: m.record_id,
                  title: `${m.fields.vorname ?? ''} ${m.fields.nachname ?? ''}`.trim() || '—',
                  secondLine: (
                    <>
                      <span className="font-medium text-amber-600">{m.fields.status?.label ?? ''}</span>
                      {m.hauptmitgliedName ? <span className="text-muted-foreground"> · {tx('Familie von')} {m.hauptmitgliedName}</span> : null}
                    </>
                  ),
                  action: go ? { label: tx('Aktivieren'), onClick: go } : undefined,
                };
              })}
              onItemClick={openMitglied}
              empty={{ text: tx('Alle Mitglieder haben eine Nummer.') }}
            />
          </>
        }
      />
      {crud.surfaces}
    </div>
  );
}

void countOf;
void appLabel;
