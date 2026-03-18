import { useState, useEffect, useMemo, useCallback } from 'react';
import type { WartungPruefung, Mitarbeiterverwaltung, Werkzeugausleihe, Werkzeugkatalog } from '@/types/app';
import { LivingAppsService } from '@/services/livingAppsService';

export function useDashboardData() {
  const [wartungPruefung, setWartungPruefung] = useState<WartungPruefung[]>([]);
  const [mitarbeiterverwaltung, setMitarbeiterverwaltung] = useState<Mitarbeiterverwaltung[]>([]);
  const [werkzeugausleihe, setWerkzeugausleihe] = useState<Werkzeugausleihe[]>([]);
  const [werkzeugkatalog, setWerkzeugkatalog] = useState<Werkzeugkatalog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const fetchAll = useCallback(async () => {
    setError(null);
    try {
      const [wartungPruefungData, mitarbeiterverwaltungData, werkzeugausleiheData, werkzeugkatalogData] = await Promise.all([
        LivingAppsService.getWartungPruefung(),
        LivingAppsService.getMitarbeiterverwaltung(),
        LivingAppsService.getWerkzeugausleihe(),
        LivingAppsService.getWerkzeugkatalog(),
      ]);
      setWartungPruefung(wartungPruefungData);
      setMitarbeiterverwaltung(mitarbeiterverwaltungData);
      setWerkzeugausleihe(werkzeugausleiheData);
      setWerkzeugkatalog(werkzeugkatalogData);
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Fehler beim Laden der Daten'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  const mitarbeiterverwaltungMap = useMemo(() => {
    const m = new Map<string, Mitarbeiterverwaltung>();
    mitarbeiterverwaltung.forEach(r => m.set(r.record_id, r));
    return m;
  }, [mitarbeiterverwaltung]);

  const werkzeugkatalogMap = useMemo(() => {
    const m = new Map<string, Werkzeugkatalog>();
    werkzeugkatalog.forEach(r => m.set(r.record_id, r));
    return m;
  }, [werkzeugkatalog]);

  return { wartungPruefung, setWartungPruefung, mitarbeiterverwaltung, setMitarbeiterverwaltung, werkzeugausleihe, setWerkzeugausleihe, werkzeugkatalog, setWerkzeugkatalog, loading, error, fetchAll, mitarbeiterverwaltungMap, werkzeugkatalogMap };
}