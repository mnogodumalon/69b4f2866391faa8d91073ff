import type { EnrichedWartungPruefung, EnrichedWerkzeugausleihe } from '@/types/enriched';
import type { Mitarbeiterverwaltung, WartungPruefung, Werkzeugausleihe, Werkzeugkatalog } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function resolveDisplay(url: unknown, map: Map<string, any>, ...fields: string[]): string {
  if (!url) return '';
  const id = extractRecordId(url);
  if (!id) return '';
  const r = map.get(id);
  if (!r) return '';
  return fields.map(f => String(r.fields[f] ?? '')).join(' ').trim();
}

interface WartungPruefungMaps {
  werkzeugkatalogMap: Map<string, Werkzeugkatalog>;
}

export function enrichWartungPruefung(
  wartungPruefung: WartungPruefung[],
  maps: WartungPruefungMaps
): EnrichedWartungPruefung[] {
  return wartungPruefung.map(r => ({
    ...r,
    werkzeug_wartungName: resolveDisplay(r.fields.werkzeug_wartung, maps.werkzeugkatalogMap, 'bezeichnung'),
  }));
}

interface WerkzeugausleiheMaps {
  werkzeugkatalogMap: Map<string, Werkzeugkatalog>;
  mitarbeiterverwaltungMap: Map<string, Mitarbeiterverwaltung>;
}

export function enrichWerkzeugausleihe(
  werkzeugausleihe: Werkzeugausleihe[],
  maps: WerkzeugausleiheMaps
): EnrichedWerkzeugausleihe[] {
  return werkzeugausleihe.map(r => ({
    ...r,
    werkzeugName: resolveDisplay(r.fields.werkzeug, maps.werkzeugkatalogMap, 'bezeichnung'),
    mitarbeiterName: resolveDisplay(r.fields.mitarbeiter, maps.mitarbeiterverwaltungMap, 'vorname', 'nachname'),
  }));
}
