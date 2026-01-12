import { useState, useEffect } from 'react';
import { format, isAfter, isBefore, startOfDay } from 'date-fns';
import { de } from 'date-fns/locale';
import {
  CheckCircle2,
  Circle,
  AlertCircle,
  Clock,
  Plus,
  Filter,
  TrendingUp,
  ListTodo,
  Target,
  Calendar
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';

import type { Aufgaben, Kategorien, Schnellerfassung } from '@/types/app';
import { LivingAppsService, extractRecordId, createRecordUrl } from '@/services/livingAppsService';
import { APP_IDS } from '@/types/app';

// Farb-Mappings für Prioritäten
const PRIORITY_COLORS = {
  sehr_hoch: '#ef4444', // red-500
  hoch: '#f97316',      // orange-500
  mittel: '#eab308',    // yellow-500
  niedrig: '#22c55e',   // green-500
};

const PRIORITY_LABELS = {
  sehr_hoch: 'Sehr hoch',
  hoch: 'Hoch',
  mittel: 'Mittel',
  niedrig: 'Niedrig',
};

// Farb-Mappings für Kategorien
const KATEGORIE_COLORS = {
  rot: '#ef4444',
  blau: '#3b82f6',
  gruen: '#22c55e',
  gelb: '#eab308',
  orange: '#f97316',
  lila: '#a855f7',
  grau: '#6b7280',
};

export default function Dashboard() {
  // State Management
  const [aufgaben, setAufgaben] = useState<Aufgaben[]>([]);
  const [kategorien, setKategorien] = useState<Kategorien[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filterPriority, setFilterPriority] = useState<string>('all');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Quick-Add Form State
  const [quickForm, setQuickForm] = useState<Schnellerfassung['fields']>({
    schnell_titel: '',
    schnell_kategorie: undefined,
    schnell_faelligkeitsdatum: undefined,
    schnell_prioritaet: 'mittel',
    schnell_notiz: '',
  });

  // Daten laden
  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      setError(null);
      const [aufgabenData, kategorienData] = await Promise.all([
        LivingAppsService.getAufgaben(),
        LivingAppsService.getKategorien(),
      ]);
      setAufgaben(aufgabenData);
      setKategorien(kategorienData);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Fehler beim Laden der Daten');
    } finally {
      setLoading(false);
    }
  };

  // Quick-Add Handler
  const handleQuickAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickForm.schnell_titel?.trim()) {
      alert('Bitte geben Sie einen Titel ein');
      return;
    }

    try {
      setSubmitting(true);
      await LivingAppsService.createSchnellerfassungEntry(quickForm);

      // Reset Form
      setQuickForm({
        schnell_titel: '',
        schnell_kategorie: undefined,
        schnell_faelligkeitsdatum: undefined,
        schnell_prioritaet: 'mittel',
        schnell_notiz: '',
      });

      setDialogOpen(false);

      // Reload data to show new entry
      await loadData();
    } catch (err) {
      alert('Fehler beim Erstellen der Aufgabe: ' + (err instanceof Error ? err.message : 'Unbekannter Fehler'));
    } finally {
      setSubmitting(false);
    }
  };

  // Toggle Aufgabe erledigt
  const toggleAufgabe = async (aufgabe: Aufgaben) => {
    try {
      await LivingAppsService.updateAufgabenEntry(aufgabe.record_id, {
        aufgabe_erledigt: !aufgabe.fields.aufgabe_erledigt,
      });
      await loadData();
    } catch (err) {
      alert('Fehler beim Aktualisieren: ' + (err instanceof Error ? err.message : 'Unbekannter Fehler'));
    }
  };

  // KPI Berechnungen
  const today = startOfDay(new Date());
  const offeneAufgaben = aufgaben.filter(a => !a.fields.aufgabe_erledigt);
  const erledigteAufgaben = aufgaben.filter(a => a.fields.aufgabe_erledigt);
  const ueberfaelligeAufgaben = offeneAufgaben.filter(a => {
    if (!a.fields.aufgabe_faelligkeitsdatum) return false;
    return isBefore(new Date(a.fields.aufgabe_faelligkeitsdatum), today);
  });
  const heuteAufgaben = offeneAufgaben.filter(a => {
    if (!a.fields.aufgabe_faelligkeitsdatum) return false;
    const datum = startOfDay(new Date(a.fields.aufgabe_faelligkeitsdatum));
    return datum.getTime() === today.getTime();
  });
  const sehrHochAufgaben = offeneAufgaben.filter(a => a.fields.aufgabe_prioritaet === 'sehr_hoch');

  // Chart Daten: Aufgaben nach Priorität
  const priorityData = [
    { name: 'Sehr hoch', count: offeneAufgaben.filter(a => a.fields.aufgabe_prioritaet === 'sehr_hoch').length, fill: PRIORITY_COLORS.sehr_hoch },
    { name: 'Hoch', count: offeneAufgaben.filter(a => a.fields.aufgabe_prioritaet === 'hoch').length, fill: PRIORITY_COLORS.hoch },
    { name: 'Mittel', count: offeneAufgaben.filter(a => a.fields.aufgabe_prioritaet === 'mittel').length, fill: PRIORITY_COLORS.mittel },
    { name: 'Niedrig', count: offeneAufgaben.filter(a => a.fields.aufgabe_prioritaet === 'niedrig').length, fill: PRIORITY_COLORS.niedrig },
  ].filter(d => d.count > 0);

  // Chart Daten: Aufgaben nach Kategorie
  const kategorieData = kategorien.map(kat => ({
    name: kat.fields.kategorie_name || 'Unbenannt',
    count: offeneAufgaben.filter(a => {
      const katId = extractRecordId(a.fields.aufgabe_kategorie);
      return katId === kat.record_id;
    }).length,
    fill: kat.fields.kategorie_farbe ? KATEGORIE_COLORS[kat.fields.kategorie_farbe] : '#6b7280',
  })).filter(d => d.count > 0);

  // Filter anwenden
  const filteredAufgaben = offeneAufgaben.filter(aufgabe => {
    if (filterPriority !== 'all' && aufgabe.fields.aufgabe_prioritaet !== filterPriority) {
      return false;
    }
    if (filterStatus === 'overdue' && !ueberfaelligeAufgaben.includes(aufgabe)) {
      return false;
    }
    if (filterStatus === 'today' && !heuteAufgaben.includes(aufgabe)) {
      return false;
    }
    return true;
  });

  // Loading State
  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-4 md:p-8">
        <div className="max-w-7xl mx-auto space-y-6">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <Skeleton className="h-12 w-64" />
            <Skeleton className="h-10 w-40" />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map(i => (
              <Skeleton key={i} className="h-32" />
            ))}
          </div>
          <Skeleton className="h-96" />
        </div>
      </div>
    );
  }

  // Error State
  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-4 md:p-8">
        <div className="max-w-7xl mx-auto">
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>Fehler beim Laden</AlertTitle>
            <AlertDescription>
              {error}
              <Button onClick={loadData} variant="outline" size="sm" className="ml-4">
                Erneut versuchen
              </Button>
            </AlertDescription>
          </Alert>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-4 md:p-8">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-3xl md:text-4xl font-bold text-slate-900">Aufgabenverwaltung</h1>
            <p className="text-slate-600 mt-1">Übersicht über alle Aufgaben und Kategorien</p>
          </div>

          {/* Quick-Add Dialog */}
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button size="lg" className="gap-2">
                <Plus className="h-5 w-5" />
                Schnellerfassung
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-md">
              <DialogHeader>
                <DialogTitle>Neue Aufgabe erstellen</DialogTitle>
                <DialogDescription>
                  Erfassen Sie schnell eine neue Aufgabe
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleQuickAdd} className="space-y-4">
                <div>
                  <Label htmlFor="titel">Aufgabe *</Label>
                  <Input
                    id="titel"
                    value={quickForm.schnell_titel || ''}
                    onChange={e => setQuickForm({ ...quickForm, schnell_titel: e.target.value })}
                    placeholder="z.B. Meeting vorbereiten"
                    required
                  />
                </div>

                <div>
                  <Label htmlFor="kategorie">Kategorie</Label>
                  <Select
                    value={quickForm.schnell_kategorie ? extractRecordId(quickForm.schnell_kategorie) || undefined : undefined}
                    onValueChange={value => setQuickForm({
                      ...quickForm,
                      schnell_kategorie: createRecordUrl(APP_IDS.KATEGORIEN, value)
                    })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Auswählen (optional)" />
                    </SelectTrigger>
                    <SelectContent>
                      {kategorien.map(kat => (
                        <SelectItem key={kat.record_id} value={kat.record_id}>
                          <span className="flex items-center gap-2">
                            {kat.fields.kategorie_farbe && (
                              <span
                                className="w-3 h-3 rounded-full"
                                style={{ backgroundColor: KATEGORIE_COLORS[kat.fields.kategorie_farbe] }}
                              />
                            )}
                            {kat.fields.kategorie_name || 'Unbenannt'}
                          </span>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="faelligkeitsdatum">Fälligkeitsdatum</Label>
                  <Input
                    id="faelligkeitsdatum"
                    type="date"
                    value={quickForm.schnell_faelligkeitsdatum || ''}
                    onChange={e => setQuickForm({ ...quickForm, schnell_faelligkeitsdatum: e.target.value })}
                  />
                </div>

                <div>
                  <Label htmlFor="prioritaet">Priorität</Label>
                  <Select
                    value={quickForm.schnell_prioritaet || 'mittel'}
                    onValueChange={value => setQuickForm({
                      ...quickForm,
                      schnell_prioritaet: value as Schnellerfassung['fields']['schnell_prioritaet']
                    })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="niedrig">Niedrig</SelectItem>
                      <SelectItem value="mittel">Mittel</SelectItem>
                      <SelectItem value="hoch">Hoch</SelectItem>
                      <SelectItem value="sehr_hoch">Sehr hoch</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="notiz">Notiz</Label>
                  <Textarea
                    id="notiz"
                    value={quickForm.schnell_notiz || ''}
                    onChange={e => setQuickForm({ ...quickForm, schnell_notiz: e.target.value })}
                    placeholder="Zusätzliche Informationen..."
                    rows={3}
                  />
                </div>

                <div className="flex gap-2 justify-end">
                  <Button type="button" variant="outline" onClick={() => setDialogOpen(false)} disabled={submitting}>
                    Abbrechen
                  </Button>
                  <Button type="submit" disabled={submitting}>
                    {submitting ? 'Erstellt...' : 'Erstellen'}
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="border-l-4 border-l-blue-500">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-slate-600">Offene Aufgaben</CardTitle>
              <ListTodo className="h-5 w-5 text-blue-500" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-slate-900">{offeneAufgaben.length}</div>
              <p className="text-xs text-slate-500 mt-1">
                {erledigteAufgaben.length} erledigt
              </p>
            </CardContent>
          </Card>

          <Card className="border-l-4 border-l-red-500">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-slate-600">Überfällig</CardTitle>
              <AlertCircle className="h-5 w-5 text-red-500" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-slate-900">{ueberfaelligeAufgaben.length}</div>
              <p className="text-xs text-slate-500 mt-1">
                Benötigen Aufmerksamkeit
              </p>
            </CardContent>
          </Card>

          <Card className="border-l-4 border-l-green-500">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-slate-600">Heute fällig</CardTitle>
              <Calendar className="h-5 w-5 text-green-500" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-slate-900">{heuteAufgaben.length}</div>
              <p className="text-xs text-slate-500 mt-1">
                Für heute geplant
              </p>
            </CardContent>
          </Card>

          <Card className="border-l-4 border-l-orange-500">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-slate-600">Hohe Priorität</CardTitle>
              <Target className="h-5 w-5 text-orange-500" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-slate-900">{sehrHochAufgaben.length}</div>
              <p className="text-xs text-slate-500 mt-1">
                Sehr hohe Priorität
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Charts */}
        {(priorityData.length > 0 || kategorieData.length > 0) && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Prioritäten Chart */}
            {priorityData.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <TrendingUp className="h-5 w-5" />
                    Aufgaben nach Priorität
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={250}>
                    <BarChart data={priorityData}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="name" />
                      <YAxis />
                      <Tooltip />
                      <Bar dataKey="count" radius={[8, 8, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            )}

            {/* Kategorien Chart */}
            {kategorieData.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Target className="h-5 w-5" />
                    Aufgaben nach Kategorie
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={250}>
                    <PieChart>
                      <Pie
                        data={kategorieData}
                        cx="50%"
                        cy="50%"
                        labelLine={false}
                        label={({ name, percent }) => `${name} (${(percent * 100).toFixed(0)}%)`}
                        outerRadius={80}
                        dataKey="count"
                      >
                        {kategorieData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.fill} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            )}
          </div>
        )}

        {/* Aufgaben Liste */}
        <Card>
          <CardHeader>
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <CardTitle className="text-xl">Offene Aufgaben</CardTitle>

              {/* Filter */}
              <div className="flex flex-wrap items-center gap-2">
                <Filter className="h-4 w-4 text-slate-500" />
                <Select value={filterStatus} onValueChange={setFilterStatus}>
                  <SelectTrigger className="w-[150px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Alle Aufgaben</SelectItem>
                    <SelectItem value="today">Heute fällig</SelectItem>
                    <SelectItem value="overdue">Überfällig</SelectItem>
                  </SelectContent>
                </Select>

                <Select value={filterPriority} onValueChange={setFilterPriority}>
                  <SelectTrigger className="w-[150px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Alle Prioritäten</SelectItem>
                    <SelectItem value="sehr_hoch">Sehr hoch</SelectItem>
                    <SelectItem value="hoch">Hoch</SelectItem>
                    <SelectItem value="mittel">Mittel</SelectItem>
                    <SelectItem value="niedrig">Niedrig</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {filteredAufgaben.length === 0 ? (
              <div className="text-center py-12">
                <CheckCircle2 className="h-12 w-12 text-green-500 mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-slate-900 mb-2">Keine Aufgaben gefunden</h3>
                <p className="text-slate-600">
                  {offeneAufgaben.length === 0
                    ? 'Alle Aufgaben sind erledigt! 🎉'
                    : 'Keine Aufgaben entsprechen den Filterkriterien.'}
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {filteredAufgaben.map(aufgabe => {
                  const kategorieId = extractRecordId(aufgabe.fields.aufgabe_kategorie);
                  const kategorie = kategorieId ? kategorien.find(k => k.record_id === kategorieId) : null;
                  const isOverdue = aufgabe.fields.aufgabe_faelligkeitsdatum
                    ? isBefore(new Date(aufgabe.fields.aufgabe_faelligkeitsdatum), today)
                    : false;

                  return (
                    <div
                      key={aufgabe.record_id}
                      className="flex items-start gap-3 p-4 rounded-lg border bg-white hover:shadow-md transition-shadow"
                    >
                      <button
                        onClick={() => toggleAufgabe(aufgabe)}
                        className="mt-1 flex-shrink-0 hover:scale-110 transition-transform"
                      >
                        {aufgabe.fields.aufgabe_erledigt ? (
                          <CheckCircle2 className="h-5 w-5 text-green-500" />
                        ) : (
                          <Circle className="h-5 w-5 text-slate-400" />
                        )}
                      </button>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <h3 className="font-semibold text-slate-900">
                              {aufgabe.fields.aufgabe_titel || 'Unbenannt'}
                            </h3>
                            {aufgabe.fields.aufgabe_beschreibung && (
                              <p className="text-sm text-slate-600 mt-1 line-clamp-2">
                                {aufgabe.fields.aufgabe_beschreibung}
                              </p>
                            )}
                          </div>

                          <div className="flex items-center gap-2 flex-shrink-0">
                            {aufgabe.fields.aufgabe_prioritaet && (
                              <Badge
                                style={{
                                  backgroundColor: PRIORITY_COLORS[aufgabe.fields.aufgabe_prioritaet],
                                  color: 'white'
                                }}
                              >
                                {PRIORITY_LABELS[aufgabe.fields.aufgabe_prioritaet]}
                              </Badge>
                            )}
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-3 mt-2 text-sm text-slate-600">
                          {kategorie && (
                            <span className="flex items-center gap-1">
                              {kategorie.fields.kategorie_farbe && (
                                <span
                                  className="w-3 h-3 rounded-full"
                                  style={{ backgroundColor: KATEGORIE_COLORS[kategorie.fields.kategorie_farbe] }}
                                />
                              )}
                              {kategorie.fields.kategorie_name}
                            </span>
                          )}

                          {aufgabe.fields.aufgabe_faelligkeitsdatum && (
                            <span className={`flex items-center gap-1 ${isOverdue ? 'text-red-600 font-semibold' : ''}`}>
                              <Clock className="h-3 w-3" />
                              {format(new Date(aufgabe.fields.aufgabe_faelligkeitsdatum), 'dd.MM.yyyy', { locale: de })}
                              {isOverdue && ' (Überfällig)'}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
