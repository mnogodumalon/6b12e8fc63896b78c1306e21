import type { EnrichedMitglieder, EnrichedMitgliedsantraege } from '@/types/enriched';
import type { Mitglieder, Mitgliedsantraege } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';
import { displayPart } from '@/lib/journey/rules';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function resolveDisplay(url: unknown, map: Map<string, any>, ...fields: string[]): string {
  if (!url) return '';
  const id = extractRecordId(url);
  if (!id) return '';
  const r = map.get(id);
  if (!r) return '';
  return fields.map(f => displayPart(r.fields[f])).filter(Boolean).join(' ').trim();
}

interface MitgliederMaps {
  mitgliederMap: Map<string, Mitglieder>;
}

export function enrichMitglieder(
  mitglieder: Mitglieder[],
  maps: MitgliederMaps
): EnrichedMitglieder[] {
  return mitglieder.map(r => ({
    ...r,
    hauptmitgliedName: resolveDisplay(r.fields.hauptmitglied, maps.mitgliederMap, 'vorname', 'nachname'),
  }));
}

interface MitgliedsantraegeMaps {
  mitgliederMap: Map<string, Mitglieder>;
}

export function enrichMitgliedsantraege(
  mitgliedsantraege: Mitgliedsantraege[],
  maps: MitgliedsantraegeMaps
): EnrichedMitgliedsantraege[] {
  return mitgliedsantraege.map(r => ({
    ...r,
    mitgliedName: resolveDisplay(r.fields.mitglied, maps.mitgliederMap, 'vorname', 'nachname'),
  }));
}
