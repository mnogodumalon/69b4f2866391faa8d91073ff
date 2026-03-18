import { useState, useMemo } from 'react';
import { useDashboardData } from '@/hooks/useDashboardData';
import { enrichWartungPruefung, enrichWerkzeugausleihe } from '@/lib/enrich';
import type { EnrichedWartungPruefung, EnrichedWerkzeugausleihe } from '@/types/enriched';
import type { Werkzeugkatalog } from '@/types/app';
import { APP_IDS, LOOKUP_OPTIONS } from '@/types/app';
import { LivingAppsService, extractRecordId, createRecordUrl } from '@/services/livingAppsService';
import { formatDate, formatCurrency } from '@/lib/formatters';
import { Skeleton } from '@/components/ui/skeleton';
import { AlertCircle, Wrench, Package, ClipboardCheck, Users, Plus, Pencil, Trash2, ArrowRight, Calendar, AlertTriangle, CheckCircle2, XCircle, Clock, Search, Filter } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { StatCard } from '@/components/StatCard';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { WerkzeugkatalogDialog } from '@/components/dialogs/WerkzeugkatalogDialog';
import { WerkzeugausleiheDialog } from '@/components/dialogs/WerkzeugausleiheDialog';
import { WartungPruefungDialog } from '@/components/dialogs/WartungPruefungDialog';
import { AI_PHOTO_SCAN } from '@/config/ai-features';

function getZustandColor(key?: string) {
  switch (key) {
    case 'neuwertig': return 'bg-emerald-100 text-emerald-800';
    case 'gut': return 'bg-green-100 text-green-800';
    case 'gebrauchsspuren': return 'bg-yellow-100 text-yellow-800';
    case 'reparaturbeduertig': return 'bg-orange-100 text-orange-800';
    case 'ausser_betrieb': return 'bg-red-100 text-red-800';
    default: return 'bg-muted text-muted-foreground';
  }
}

function getErgebnisIcon(key?: string) {
  switch (key) {
    case 'bestanden': return <CheckCircle2 size={14} className="text-emerald-600 shrink-0" />;
    case 'bedingt_bestanden': return <AlertTriangle size={14} className="text-yellow-600 shrink-0" />;
    case 'nicht_bestanden': return <XCircle size={14} className="text-red-600 shrink-0" />;
    case 'ausser_betrieb': return <Clock size={14} className="text-muted-foreground shrink-0" />;
    default: return null;
  }
}

function isOverdue(dateStr?: string): boolean {
  if (!dateStr) return false;
  return new Date(dateStr) < new Date();
}

function isDueSoon(dateStr?: string, days = 30): boolean {
  if (!dateStr) return false;
  const date = new Date(dateStr);
  const now = new Date();
  const diff = (date.getTime() - now.getTime()) / (1000 * 60 * 60 * 24);
  return diff >= 0 && diff <= days;
}

export default function DashboardOverview() {
  const {
    wartungPruefung, mitarbeiterverwaltung, werkzeugausleihe, werkzeugkatalog,
    mitarbeiterverwaltungMap, werkzeugkatalogMap,
    loading, error, fetchAll,
  } = useDashboardData();

  const enrichedWartungPruefung = enrichWartungPruefung(wartungPruefung, { werkzeugkatalogMap });
  const enrichedWerkzeugausleihe = enrichWerkzeugausleihe(werkzeugausleihe, { werkzeugkatalogMap, mitarbeiterverwaltungMap });

  // State - all hooks before early returns!
  const [searchQuery, setSearchQuery] = useState('');
  const [filterKategorie, setFilterKategorie] = useState<string>('all');
  const [activeTab, setActiveTab] = useState<'katalog' | 'ausleihe' | 'wartung'>('katalog');

  // Werkzeugkatalog dialog state
  const [werkzeugDialogOpen, setWerkzeugDialogOpen] = useState(false);
  const [editWerkzeug, setEditWerkzeug] = useState<Werkzeugkatalog | null>(null);
  const [deleteWerkzeug, setDeleteWerkzeug] = useState<Werkzeugkatalog | null>(null);

  // Ausleihe dialog state
  const [ausleiheDialogOpen, setAusleiheDialogOpen] = useState(false);
  const [editAusleihe, setEditAusleihe] = useState<EnrichedWerkzeugausleihe | null>(null);
  const [deleteAusleihe, setDeleteAusleihe] = useState<EnrichedWerkzeugausleihe | null>(null);
  const [quickLendWerkzeugId, setQuickLendWerkzeugId] = useState<string | null>(null);

  // Wartung dialog state
  const [wartungDialogOpen, setWartungDialogOpen] = useState(false);
  const [editWartung, setEditWartung] = useState<EnrichedWartungPruefung | null>(null);
  const [deleteWartung, setDeleteWartung] = useState<EnrichedWartungPruefung | null>(null);
  const [quickWartungWerkzeugId, setQuickWartungWerkzeugId] = useState<string | null>(null);

  // Compute stats
  const activeLoans = useMemo(() =>
    enrichedWerkzeugausleihe.filter(l => !l.fields.tatsaechliche_rueckgabe),
    [enrichedWerkzeugausleihe]
  );
  const overdueLoans = useMemo(() =>
    activeLoans.filter(l => isOverdue(l.fields.geplante_rueckgabe)),
    [activeLoans]
  );
  const lentWerkzeugIds = useMemo(() =>
    new Set(activeLoans.map(l => extractRecordId(l.fields.werkzeug)).filter(Boolean)),
    [activeLoans]
  );
  const dueMaintenanceCount = useMemo(() =>
    werkzeugkatalog.filter(w => isOverdue(w.fields.naechste_pruefung) || isDueSoon(w.fields.naechste_pruefung)).length,
    [werkzeugkatalog]
  );

  // Filtered tool list
  const filteredWerkzeuge = useMemo(() => {
    let list = werkzeugkatalog;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      list = list.filter(w =>
        w.fields.bezeichnung?.toLowerCase().includes(q) ||
        w.fields.inventarnummer?.toLowerCase().includes(q) ||
        w.fields.hersteller?.toLowerCase().includes(q) ||
        w.fields.modell?.toLowerCase().includes(q)
      );
    }
    if (filterKategorie !== 'all') {
      list = list.filter(w => w.fields.kategorie?.key === filterKategorie);
    }
    return list;
  }, [werkzeugkatalog, searchQuery, filterKategorie]);

  if (loading) return <DashboardSkeleton />;
  if (error) return <DashboardError error={error} onRetry={fetchAll} />;

  const kategorien = LOOKUP_OPTIONS.werkzeugkatalog?.kategorie ?? [];

  // CRUD handlers
  async function handleWerkzeugSubmit(fields: Werkzeugkatalog['fields']) {
    if (editWerkzeug) {
      await LivingAppsService.updateWerkzeugkatalogEntry(editWerkzeug.record_id, fields);
    } else {
      await LivingAppsService.createWerkzeugkatalogEntry(fields);
    }
    setEditWerkzeug(null);
    fetchAll();
  }

  async function handleWerkzeugDelete() {
    if (!deleteWerkzeug) return;
    await LivingAppsService.deleteWerkzeugkatalogEntry(deleteWerkzeug.record_id);
    setDeleteWerkzeug(null);
    fetchAll();
  }

  async function handleAusleiheSubmit(fields: EnrichedWerkzeugausleihe['fields']) {
    if (editAusleihe) {
      await LivingAppsService.updateWerkzeugausleiheEntry(editAusleihe.record_id, fields);
    } else {
      await LivingAppsService.createWerkzeugausleiheEntry(fields);
    }
    setEditAusleihe(null);
    setQuickLendWerkzeugId(null);
    fetchAll();
  }

  async function handleAusleiheDelete() {
    if (!deleteAusleihe) return;
    await LivingAppsService.deleteWerkzeugausleiheEntry(deleteAusleihe.record_id);
    setDeleteAusleihe(null);
    fetchAll();
  }

  async function handleWartungSubmit(fields: EnrichedWartungPruefung['fields']) {
    if (editWartung) {
      await LivingAppsService.updateWartungPruefungEntry(editWartung.record_id, fields);
    } else {
      await LivingAppsService.createWartungPruefungEntry(fields);
    }
    setEditWartung(null);
    setQuickWartungWerkzeugId(null);
    fetchAll();
  }

  async function handleWartungDelete() {
    if (!deleteWartung) return;
    await LivingAppsService.deleteWartungPruefungEntry(deleteWartung.record_id);
    setDeleteWartung(null);
    fetchAll();
  }

  // Build defaultValues for Ausleihe quick-lend
  const ausleiheDefaultValues = quickLendWerkzeugId
    ? { werkzeug: createRecordUrl(APP_IDS.WERKZEUGKATALOG, quickLendWerkzeugId) }
    : editAusleihe?.fields;

  // Build defaultValues for Wartung quick-add
  const wartungDefaultValues = quickWartungWerkzeugId
    ? { werkzeug_wartung: createRecordUrl(APP_IDS.WERKZEUGKATALOG, quickWartungWerkzeugId) }
    : editWartung?.fields;

  return (
    <div className="space-y-6">
      {/* KPI row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard
          title="Werkzeuge"
          value={String(werkzeugkatalog.length)}
          description="Im Katalog"
          icon={<Package size={18} className="text-muted-foreground" />}
        />
        <StatCard
          title="Ausgeliehen"
          value={String(activeLoans.length)}
          description={overdueLoans.length > 0 ? `${overdueLoans.length} überfällig` : 'Aktive Ausleihen'}
          icon={<ArrowRight size={18} className={overdueLoans.length > 0 ? 'text-destructive' : 'text-muted-foreground'} />}
        />
        <StatCard
          title="Wartung fällig"
          value={String(dueMaintenanceCount)}
          description="Prüftermine"
          icon={<AlertTriangle size={18} className={dueMaintenanceCount > 0 ? 'text-yellow-600' : 'text-muted-foreground'} />}
        />
        <StatCard
          title="Mitarbeiter"
          value={String(mitarbeiterverwaltung.length)}
          description="Registriert"
          icon={<Users size={18} className="text-muted-foreground" />}
        />
      </div>

      {/* Tabs */}
      <div className="flex gap-1 p-1 bg-muted rounded-xl w-full overflow-x-auto">
        {(['katalog', 'ausleihe', 'wartung'] as const).map(tab => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`flex-1 min-w-[90px] px-4 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
              activeTab === tab
                ? 'bg-background text-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            {tab === 'katalog' ? 'Werkzeugkatalog' : tab === 'ausleihe' ? 'Ausleihe' : 'Wartung & Prüfung'}
          </button>
        ))}
      </div>

      {/* === WERKZEUGKATALOG TAB === */}
      {activeTab === 'katalog' && (
        <div className="space-y-4">
          {/* Search + filter + add */}
          <div className="flex flex-wrap gap-2 items-center">
            <div className="relative flex-1 min-w-[180px]">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground shrink-0" />
              <Input
                placeholder="Suchen…"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                className="pl-8"
              />
            </div>
            <select
              value={filterKategorie}
              onChange={e => setFilterKategorie(e.target.value)}
              className="h-9 rounded-lg border border-input bg-background px-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            >
              <option value="all">Alle Kategorien</option>
              {kategorien.map(k => (
                <option key={k.key} value={k.key}>{k.label}</option>
              ))}
            </select>
            <Button size="sm" onClick={() => { setEditWerkzeug(null); setWerkzeugDialogOpen(true); }}>
              <Plus size={15} className="shrink-0" />
              <span className="hidden sm:inline ml-1">Werkzeug</span>
            </Button>
          </div>

          {filteredWerkzeuge.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 gap-3">
              <Package size={48} className="text-muted-foreground" />
              <p className="text-muted-foreground text-sm">Keine Werkzeuge gefunden</p>
              <Button size="sm" variant="outline" onClick={() => { setEditWerkzeug(null); setWerkzeugDialogOpen(true); }}>
                <Plus size={14} className="shrink-0 mr-1" /> Erstes Werkzeug anlegen
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
              {filteredWerkzeuge.map(w => {
                const isLent = lentWerkzeugIds.has(w.record_id);
                const maintenanceOverdue = isOverdue(w.fields.naechste_pruefung);
                const maintenanceSoon = !maintenanceOverdue && isDueSoon(w.fields.naechste_pruefung);
                const activeLoansForTool = enrichedWerkzeugausleihe.filter(
                  l => extractRecordId(l.fields.werkzeug) === w.record_id && !l.fields.tatsaechliche_rueckgabe
                );
                return (
                  <div key={w.record_id} className="bg-card rounded-2xl border border-border overflow-hidden hover:shadow-md transition-shadow">
                    {/* Card header */}
                    <div className="p-4 pb-3">
                      <div className="flex items-start justify-between gap-2 min-w-0">
                        <div className="min-w-0">
                          <h3 className="font-semibold text-foreground truncate leading-tight">
                            {w.fields.bezeichnung || '—'}
                          </h3>
                          <p className="text-xs text-muted-foreground mt-0.5 truncate">
                            {[w.fields.hersteller, w.fields.modell].filter(Boolean).join(' · ')}
                          </p>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          {isLent && (
                            <Badge variant="secondary" className="text-xs bg-blue-100 text-blue-700 whitespace-nowrap">
                              Ausgeliehen
                            </Badge>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-1.5 mt-2">
                        {w.fields.kategorie && (
                          <Badge variant="outline" className="text-xs">
                            {w.fields.kategorie.label}
                          </Badge>
                        )}
                        {w.fields.zustand && (
                          <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${getZustandColor(w.fields.zustand.key)}`}>
                            {w.fields.zustand.label}
                          </span>
                        )}
                        {w.fields.inventarnummer && (
                          <span className="text-xs text-muted-foreground font-mono">#{w.fields.inventarnummer}</span>
                        )}
                      </div>
                    </div>

                    {/* Info row */}
                    <div className="px-4 pb-3 space-y-1">
                      {w.fields.standort && (
                        <p className="text-xs text-muted-foreground truncate">
                          Standort: <span className="text-foreground">{w.fields.standort}</span>
                        </p>
                      )}
                      {(maintenanceOverdue || maintenanceSoon) && (
                        <div className={`flex items-center gap-1 text-xs font-medium ${maintenanceOverdue ? 'text-red-600' : 'text-yellow-600'}`}>
                          <AlertTriangle size={12} className="shrink-0" />
                          <span className="truncate">
                            {maintenanceOverdue ? 'Prüfung überfällig' : 'Prüfung bald fällig'}: {formatDate(w.fields.naechste_pruefung)}
                          </span>
                        </div>
                      )}
                      {isLent && activeLoansForTool.length > 0 && (
                        <p className="text-xs text-blue-700 truncate">
                          Bei: {activeLoansForTool[0].mitarbeiterName || '—'}
                          {activeLoansForTool[0].fields.verwendungszweck && ` · ${activeLoansForTool[0].fields.verwendungszweck}`}
                        </p>
                      )}
                    </div>

                    {/* Actions */}
                    <div className="border-t border-border px-3 py-2 flex flex-wrap gap-1 bg-muted/30">
                      <button
                        onClick={() => {
                          setQuickLendWerkzeugId(w.record_id);
                          setEditAusleihe(null);
                          setAusleiheDialogOpen(true);
                        }}
                        className="flex-1 min-w-[80px] flex items-center justify-center gap-1 text-xs py-1.5 px-2 rounded-lg text-primary hover:bg-primary/10 transition-colors font-medium"
                      >
                        <ArrowRight size={13} className="shrink-0" />
                        <span>Ausleihen</span>
                      </button>
                      <button
                        onClick={() => {
                          setQuickWartungWerkzeugId(w.record_id);
                          setEditWartung(null);
                          setWartungDialogOpen(true);
                        }}
                        className="flex-1 min-w-[80px] flex items-center justify-center gap-1 text-xs py-1.5 px-2 rounded-lg text-muted-foreground hover:bg-muted transition-colors"
                      >
                        <ClipboardCheck size={13} className="shrink-0" />
                        <span>Wartung</span>
                      </button>
                      <button
                        onClick={() => { setEditWerkzeug(w); setWerkzeugDialogOpen(true); }}
                        className="flex items-center justify-center p-1.5 rounded-lg text-muted-foreground hover:bg-muted transition-colors"
                      >
                        <Pencil size={13} className="shrink-0" />
                      </button>
                      <button
                        onClick={() => setDeleteWerkzeug(w)}
                        className="flex items-center justify-center p-1.5 rounded-lg text-muted-foreground hover:bg-destructive/10 hover:text-destructive transition-colors"
                      >
                        <Trash2 size={13} className="shrink-0" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* === AUSLEIHE TAB === */}
      {activeTab === 'ausleihe' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div>
              <h2 className="font-semibold text-foreground">Aktive Ausleihen</h2>
              {overdueLoans.length > 0 && (
                <p className="text-xs text-destructive mt-0.5">{overdueLoans.length} Ausleihe(n) überfällig</p>
              )}
            </div>
            <Button size="sm" onClick={() => { setEditAusleihe(null); setQuickLendWerkzeugId(null); setAusleiheDialogOpen(true); }}>
              <Plus size={15} className="shrink-0" />
              <span className="hidden sm:inline ml-1">Ausleihe</span>
            </Button>
          </div>

          {enrichedWerkzeugausleihe.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 gap-3">
              <ArrowRight size={48} className="text-muted-foreground" />
              <p className="text-muted-foreground text-sm">Keine Ausleihen vorhanden</p>
              <Button size="sm" variant="outline" onClick={() => { setEditAusleihe(null); setQuickLendWerkzeugId(null); setAusleiheDialogOpen(true); }}>
                <Plus size={14} className="shrink-0 mr-1" /> Ausleihe erfassen
              </Button>
            </div>
          ) : (
            <div className="space-y-3">
              {/* Active loans */}
              {activeLoans.length > 0 && (
                <div>
                  <h3 className="text-sm font-medium text-muted-foreground mb-2">Nicht zurückgegeben ({activeLoans.length})</h3>
                  <div className="space-y-2">
                    {activeLoans.map(loan => {
                      const overdue = isOverdue(loan.fields.geplante_rueckgabe);
                      return (
                        <div key={loan.record_id} className={`rounded-xl border overflow-hidden ${overdue ? 'border-destructive/30 bg-red-50/50' : 'border-border bg-card'}`}>
                          <div className="p-3 flex items-start gap-3">
                            <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${overdue ? 'bg-red-100' : 'bg-blue-100'}`}>
                              <Wrench size={15} className={overdue ? 'text-red-600' : 'text-blue-600'} />
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-start justify-between gap-2">
                                <div className="min-w-0">
                                  <p className="font-medium text-sm text-foreground truncate">{loan.werkzeugName || '—'}</p>
                                  <p className="text-xs text-muted-foreground truncate">
                                    {loan.mitarbeiterName || '—'}
                                    {loan.fields.verwendungszweck && ` · ${loan.fields.verwendungszweck}`}
                                  </p>
                                </div>
                                <div className="flex items-center gap-1 shrink-0">
                                  <button
                                    onClick={() => { setEditAusleihe(loan); setQuickLendWerkzeugId(null); setAusleiheDialogOpen(true); }}
                                    className="p-1 rounded text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                                  >
                                    <Pencil size={13} />
                                  </button>
                                  <button
                                    onClick={() => setDeleteAusleihe(loan)}
                                    className="p-1 rounded text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
                                  >
                                    <Trash2 size={13} />
                                  </button>
                                </div>
                              </div>
                              <div className="flex flex-wrap items-center gap-2 mt-1.5">
                                <span className="text-xs text-muted-foreground flex items-center gap-0.5">
                                  <Calendar size={11} className="shrink-0" />
                                  Seit: {formatDate(loan.fields.ausleihdatum)}
                                </span>
                                {loan.fields.geplante_rueckgabe && (
                                  <span className={`text-xs flex items-center gap-0.5 ${overdue ? 'text-destructive font-medium' : 'text-muted-foreground'}`}>
                                    <Clock size={11} className="shrink-0" />
                                    {overdue ? 'Überfällig: ' : 'Geplant: '}{formatDate(loan.fields.geplante_rueckgabe)}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Returned loans */}
              {enrichedWerkzeugausleihe.filter(l => l.fields.tatsaechliche_rueckgabe).length > 0 && (
                <div>
                  <h3 className="text-sm font-medium text-muted-foreground mb-2">
                    Zurückgegeben ({enrichedWerkzeugausleihe.filter(l => l.fields.tatsaechliche_rueckgabe).length})
                  </h3>
                  <div className="overflow-x-auto rounded-xl border border-border">
                    <table className="w-full text-sm">
                      <thead className="bg-muted/50">
                        <tr>
                          <th className="text-left px-3 py-2 text-xs font-medium text-muted-foreground">Werkzeug</th>
                          <th className="text-left px-3 py-2 text-xs font-medium text-muted-foreground">Mitarbeiter</th>
                          <th className="text-left px-3 py-2 text-xs font-medium text-muted-foreground hidden sm:table-cell">Rückgabe</th>
                          <th className="text-left px-3 py-2 text-xs font-medium text-muted-foreground hidden md:table-cell">Zustand</th>
                          <th className="px-3 py-2"></th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {enrichedWerkzeugausleihe.filter(l => l.fields.tatsaechliche_rueckgabe).map(loan => (
                          <tr key={loan.record_id} className="bg-card hover:bg-muted/30 transition-colors">
                            <td className="px-3 py-2 font-medium truncate max-w-[120px]">{loan.werkzeugName || '—'}</td>
                            <td className="px-3 py-2 text-muted-foreground truncate max-w-[120px]">{loan.mitarbeiterName || '—'}</td>
                            <td className="px-3 py-2 text-muted-foreground hidden sm:table-cell whitespace-nowrap">{formatDate(loan.fields.tatsaechliche_rueckgabe)}</td>
                            <td className="px-3 py-2 hidden md:table-cell">
                              {loan.fields.zustand_rueckgabe && (
                                <span className="text-xs">{loan.fields.zustand_rueckgabe.label}</span>
                              )}
                            </td>
                            <td className="px-3 py-2">
                              <div className="flex items-center gap-1 justify-end">
                                <button
                                  onClick={() => { setEditAusleihe(loan); setQuickLendWerkzeugId(null); setAusleiheDialogOpen(true); }}
                                  className="p-1 rounded text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                                >
                                  <Pencil size={13} />
                                </button>
                                <button
                                  onClick={() => setDeleteAusleihe(loan)}
                                  className="p-1 rounded text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
                                >
                                  <Trash2 size={13} />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* === WARTUNG TAB === */}
      {activeTab === 'wartung' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div>
              <h2 className="font-semibold text-foreground">Wartung & Prüfung</h2>
              {dueMaintenanceCount > 0 && (
                <p className="text-xs text-yellow-600 mt-0.5">{dueMaintenanceCount} Werkzeug(e) mit fälliger Prüfung</p>
              )}
            </div>
            <Button size="sm" onClick={() => { setEditWartung(null); setQuickWartungWerkzeugId(null); setWartungDialogOpen(true); }}>
              <Plus size={15} className="shrink-0" />
              <span className="hidden sm:inline ml-1">Wartung</span>
            </Button>
          </div>

          {/* Due maintenance alerts */}
          {dueMaintenanceCount > 0 && (
            <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-3 space-y-2">
              <p className="text-xs font-medium text-yellow-800 flex items-center gap-1.5">
                <AlertTriangle size={13} className="shrink-0" />
                Prüftermine im Blick
              </p>
              {werkzeugkatalog
                .filter(w => isOverdue(w.fields.naechste_pruefung) || isDueSoon(w.fields.naechste_pruefung))
                .map(w => (
                  <div key={w.record_id} className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <span className="text-xs font-medium text-foreground truncate block">{w.fields.bezeichnung}</span>
                      <span className={`text-xs ${isOverdue(w.fields.naechste_pruefung) ? 'text-red-600 font-medium' : 'text-yellow-700'}`}>
                        {isOverdue(w.fields.naechste_pruefung) ? 'Überfällig seit ' : 'Fällig am '}{formatDate(w.fields.naechste_pruefung)}
                      </span>
                    </div>
                    <button
                      onClick={() => {
                        setQuickWartungWerkzeugId(w.record_id);
                        setEditWartung(null);
                        setWartungDialogOpen(true);
                      }}
                      className="shrink-0 text-xs px-2 py-1 rounded-lg bg-yellow-100 text-yellow-800 hover:bg-yellow-200 transition-colors font-medium whitespace-nowrap"
                    >
                      Wartung erfassen
                    </button>
                  </div>
                ))
              }
            </div>
          )}

          {/* Wartung records */}
          {enrichedWartungPruefung.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 gap-3">
              <ClipboardCheck size={48} className="text-muted-foreground" />
              <p className="text-muted-foreground text-sm">Keine Wartungseinträge vorhanden</p>
              <Button size="sm" variant="outline" onClick={() => { setEditWartung(null); setQuickWartungWerkzeugId(null); setWartungDialogOpen(true); }}>
                <Plus size={14} className="shrink-0 mr-1" /> Ersten Wartungseintrag anlegen
              </Button>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-border">
              <table className="w-full text-sm">
                <thead className="bg-muted/50">
                  <tr>
                    <th className="text-left px-3 py-2 text-xs font-medium text-muted-foreground">Werkzeug</th>
                    <th className="text-left px-3 py-2 text-xs font-medium text-muted-foreground hidden sm:table-cell">Datum</th>
                    <th className="text-left px-3 py-2 text-xs font-medium text-muted-foreground">Art</th>
                    <th className="text-left px-3 py-2 text-xs font-medium text-muted-foreground">Ergebnis</th>
                    <th className="text-left px-3 py-2 text-xs font-medium text-muted-foreground hidden md:table-cell">Prüfer</th>
                    <th className="text-left px-3 py-2 text-xs font-medium text-muted-foreground hidden lg:table-cell">Kosten</th>
                    <th className="px-3 py-2"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {enrichedWartungPruefung
                    .slice()
                    .sort((a, b) => (b.fields.datum_massnahme || '').localeCompare(a.fields.datum_massnahme || ''))
                    .map(w => (
                      <tr key={w.record_id} className="bg-card hover:bg-muted/30 transition-colors">
                        <td className="px-3 py-2 font-medium truncate max-w-[120px]">{w.werkzeug_wartungName || '—'}</td>
                        <td className="px-3 py-2 text-muted-foreground hidden sm:table-cell whitespace-nowrap">{formatDate(w.fields.datum_massnahme)}</td>
                        <td className="px-3 py-2 text-muted-foreground truncate max-w-[100px]">
                          {w.fields.art_massnahme?.label || '—'}
                        </td>
                        <td className="px-3 py-2">
                          <div className="flex items-center gap-1">
                            {getErgebnisIcon(w.fields.ergebnis?.key)}
                            <span className="text-xs truncate max-w-[80px]">{w.fields.ergebnis?.label || '—'}</span>
                          </div>
                        </td>
                        <td className="px-3 py-2 text-muted-foreground hidden md:table-cell truncate max-w-[100px]">
                          {[w.fields.pruefer_vorname, w.fields.pruefer_nachname].filter(Boolean).join(' ') || '—'}
                        </td>
                        <td className="px-3 py-2 text-muted-foreground hidden lg:table-cell whitespace-nowrap">
                          {w.fields.kosten != null ? formatCurrency(w.fields.kosten) : '—'}
                        </td>
                        <td className="px-3 py-2">
                          <div className="flex items-center gap-1 justify-end">
                            <button
                              onClick={() => { setEditWartung(w); setQuickWartungWerkzeugId(null); setWartungDialogOpen(true); }}
                              className="p-1 rounded text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                            >
                              <Pencil size={13} />
                            </button>
                            <button
                              onClick={() => setDeleteWartung(w)}
                              className="p-1 rounded text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Dialogs */}
      <WerkzeugkatalogDialog
        open={werkzeugDialogOpen}
        onClose={() => { setWerkzeugDialogOpen(false); setEditWerkzeug(null); }}
        onSubmit={handleWerkzeugSubmit}
        defaultValues={editWerkzeug?.fields}
        enablePhotoScan={AI_PHOTO_SCAN['Werkzeugkatalog']}
      />

      <WerkzeugausleiheDialog
        open={ausleiheDialogOpen}
        onClose={() => { setAusleiheDialogOpen(false); setEditAusleihe(null); setQuickLendWerkzeugId(null); }}
        onSubmit={handleAusleiheSubmit}
        defaultValues={ausleiheDefaultValues}
        werkzeugkatalogList={werkzeugkatalog}
        mitarbeiterverwaltungList={mitarbeiterverwaltung}
        enablePhotoScan={AI_PHOTO_SCAN['Werkzeugausleihe']}
      />

      <WartungPruefungDialog
        open={wartungDialogOpen}
        onClose={() => { setWartungDialogOpen(false); setEditWartung(null); setQuickWartungWerkzeugId(null); }}
        onSubmit={handleWartungSubmit}
        defaultValues={wartungDefaultValues}
        werkzeugkatalogList={werkzeugkatalog}
        enablePhotoScan={AI_PHOTO_SCAN['WartungPruefung']}
      />

      <ConfirmDialog
        open={!!deleteWerkzeug}
        title="Werkzeug löschen"
        description={`"${deleteWerkzeug?.fields.bezeichnung || 'Dieses Werkzeug'}" wirklich löschen?`}
        onConfirm={handleWerkzeugDelete}
        onClose={() => setDeleteWerkzeug(null)}
      />

      <ConfirmDialog
        open={!!deleteAusleihe}
        title="Ausleihe löschen"
        description="Diesen Ausleiheeintrag wirklich löschen?"
        onConfirm={handleAusleiheDelete}
        onClose={() => setDeleteAusleihe(null)}
      />

      <ConfirmDialog
        open={!!deleteWartung}
        title="Wartungseintrag löschen"
        description="Diesen Wartungseintrag wirklich löschen?"
        onConfirm={handleWartungDelete}
        onClose={() => setDeleteWartung(null)}
      />
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-24 rounded-2xl" />)}
      </div>
      <Skeleton className="h-12 rounded-xl" />
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
        {[...Array(6)].map((_, i) => <Skeleton key={i} className="h-44 rounded-2xl" />)}
      </div>
    </div>
  );
}

function DashboardError({ error, onRetry }: { error: Error; onRetry: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center py-24 gap-4">
      <div className="w-12 h-12 rounded-2xl bg-destructive/10 flex items-center justify-center">
        <AlertCircle size={22} className="text-destructive" />
      </div>
      <div className="text-center">
        <h3 className="font-semibold text-foreground mb-1">Fehler beim Laden</h3>
        <p className="text-sm text-muted-foreground max-w-xs">{error.message}</p>
      </div>
      <Button variant="outline" size="sm" onClick={onRetry}>Erneut versuchen</Button>
    </div>
  );
}
