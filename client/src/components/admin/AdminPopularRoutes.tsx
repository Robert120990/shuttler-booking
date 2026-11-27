import { useState, useEffect, useMemo } from 'react';
import {
  Route,
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  ArrowLeftRight,
  RotateCcw,
  Save,
  Loader2,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  Eye,
  Sparkles,
  MapPin,
  Search,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../ui/Card';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { settingsApi, citiesApi, shuttlesApi } from '../../api/endpoints';
import { useContactStore, DEFAULT_POPULAR_ROUTES } from '../../stores/contactStore';
import type { City, Shuttle, PopularRoute } from '../../types';

const MAX_POPULAR_ROUTES = 12;

/**
 * Normalize text by removing diacritics and lowercasing for accent-insensitive search matching.
 */
function normalizeText(value?: string | null): string {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

/**
 * Safely parse stored popular_routes JSON value without discarding an explicit empty array.
 */
function parseStoredRoutes(rawValue: unknown): PopularRoute[] {
  if (typeof rawValue !== 'string') {
    return [...DEFAULT_POPULAR_ROUTES];
  }
  const trimmed = rawValue.trim();
  if (!trimmed) {
    return [...DEFAULT_POPULAR_ROUTES];
  }
  try {
    const parsed = JSON.parse(trimmed);
    if (!Array.isArray(parsed)) {
      return [...DEFAULT_POPULAR_ROUTES];
    }
    return parsed
      .filter((item) => item && typeof item === 'object')
      .map((item) => ({
        from: String((item as any).from ?? '').trim(),
        to: String((item as any).to ?? '').trim(),
      }))
      .filter((item) => item.from && item.to)
      .slice(0, MAX_POPULAR_ROUTES);
  } catch {
    return [...DEFAULT_POPULAR_ROUTES];
  }
}

/**
 * Check whether an entity flag indicates availability.
 */
function isEntityAvailable(flag: unknown): boolean {
  return flag !== 0 && flag !== false && String(flag) !== '0';
}

export const AdminPopularRoutes = () => {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [routes, setRoutes] = useState<PopularRoute[]>(DEFAULT_POPULAR_ROUTES);
  const [cities, setCities] = useState<City[]>([]);
  const [shuttles, setShuttles] = useState<Shuttle[]>([]);
  const [selectedShuttleId, setSelectedShuttleId] = useState('');
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const { updateContactState } = useContactStore();

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [settingsRes, citiesRes, shuttlesRes] = await Promise.all([
        settingsApi.getAll(),
        citiesApi.getAll(),
        shuttlesApi.getAll(),
      ]);

      if (settingsRes.data) {
        const parsedRoutes = parseStoredRoutes(settingsRes.data.popular_routes);
        setRoutes(parsedRoutes);
        updateContactState({ popular_routes: parsedRoutes });
      }
      setCities(citiesRes.data || []);
      setShuttles(shuttlesRes.data || []);
    } catch (error) {
      console.error('Error loading popular routes data:', error);
      setFeedback({ type: 'error', message: 'No se pudo cargar la configuración de rutas populares.' });
    } finally {
      setLoading(false);
    }
  };

  const activeCities = useMemo(() => {
    return cities
      .filter((city) => isEntityAvailable(city.is_available))
      .sort((a, b) => (a.name || '').localeCompare(b.name || ''));
  }, [cities]);

  const activeShuttles = useMemo(() => {
    return shuttles
      .filter((shuttle) => isEntityAvailable(shuttle.is_available))
      .sort((a, b) => (a.name || '').localeCompare(b.name || ''));
  }, [shuttles]);

  // Precompute shuttle match counts per configured route using the same filter rule as HomePage
  const routeMatchCounts = useMemo(() => {
    return routes.map((route) => {
      const orig = normalizeText(route.from);
      const dest = normalizeText(route.to);
      if (!orig || !dest) return 0;

      return activeShuttles.filter((s) => {
        const hasOriginMeta = Boolean(s.origin_name || s.origin_slug);
        const matchOrigin = hasOriginMeta
          ? normalizeText(s.origin_name).includes(orig) || normalizeText(s.origin_slug).includes(orig)
          : normalizeText(s.name).includes(orig);
        const hasDestMeta = Boolean(s.destination_name || s.destination_slug);
        const matchDest = hasDestMeta
          ? normalizeText(s.destination_name).includes(dest) || normalizeText(s.destination_slug).includes(dest)
          : normalizeText(s.name).includes(dest);
        return Boolean(matchOrigin && matchDest);
      }).length;
    });
  }, [routes, activeShuttles]);

  const handleUpdateRoute = (index: number, field: 'from' | 'to', value: string) => {
    setRoutes((prev) =>
      prev.map((item, idx) => (idx === index ? { ...item, [field]: value } : item))
    );
  };

  const handleSwapRoute = (index: number) => {
    setRoutes((prev) =>
      prev.map((item, idx) => (idx === index ? { from: item.to, to: item.from } : item))
    );
  };

  const handleMoveRoute = (index: number, direction: -1 | 1) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= routes.length) return;
    setRoutes((prev) => {
      const copy = [...prev];
      const [moved] = copy.splice(index, 1);
      copy.splice(targetIndex, 0, moved);
      return copy;
    });
  };

  const handleRemoveRoute = (index: number) => {
    setRoutes((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleAddEmptyRoute = () => {
    if (routes.length >= MAX_POPULAR_ROUTES) {
      setFeedback({
        type: 'error',
        message: `Puedes configurar un máximo de ${MAX_POPULAR_ROUTES} rutas populares.`,
      });
      return;
    }
    setRoutes((prev) => [...prev, { from: '', to: '' }]);
  };

  const handleAddFromShuttle = () => {
    if (!selectedShuttleId) return;
    const shuttle = activeShuttles.find((s) => s.id === selectedShuttleId);
    if (!shuttle) return;

    const from = (shuttle.origin_name || '').trim();
    const to = (shuttle.destination_name || '').trim();
    if (!from || !to) {
      setFeedback({
        type: 'error',
        message: 'El shuttle seleccionado no tiene ciudad de origen o destino definida.',
      });
      return;
    }

    const exists = routes.some(
      (r) => r.from.trim().toLowerCase() === from.toLowerCase() && r.to.trim().toLowerCase() === to.toLowerCase()
    );
    if (exists) {
      setFeedback({
        type: 'error',
        message: `La ruta "${from} ⇄ ${to}" ya está en la lista.`,
      });
      return;
    }

    if (routes.length >= MAX_POPULAR_ROUTES) {
      setFeedback({
        type: 'error',
        message: `Puedes configurar un máximo de ${MAX_POPULAR_ROUTES} rutas populares.`,
      });
      return;
    }

    setRoutes((prev) => [...prev, { from, to }]);
    setSelectedShuttleId('');
    setFeedback(null);
  };

  const handleRestoreDefaults = () => {
    setRoutes([...DEFAULT_POPULAR_ROUTES]);
    setFeedback({
      type: 'success',
      message: 'Se cargaron las rutas predeterminadas. Haz clic en "Guardar Cambios" para aplicarlas.',
    });
  };

  const handleSave = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();

    const trimmed = routes.map((r) => ({
      from: r.from.trim().slice(0, 80),
      to: r.to.trim().slice(0, 80),
    }));

    const hasIncomplete = trimmed.some((r) => !r.from || !r.to);
    if (hasIncomplete) {
      setFeedback({
        type: 'error',
        message: 'Completa el origen y destino de todas las rutas o elimina las filas vacías antes de guardar.',
      });
      return;
    }

    const seen = new Set<string>();
    const deduplicated: PopularRoute[] = [];
    for (const item of trimmed) {
      const key = `${item.from.toLowerCase()}::${item.to.toLowerCase()}`;
      if (!seen.has(key)) {
        seen.add(key);
        deduplicated.push(item);
      }
    }

    try {
      setSaving(true);
      setFeedback(null);
      const res = await settingsApi.update({
        popular_routes: JSON.stringify(deduplicated),
      });

      const savedRoutes = res.data?.settings?.popular_routes
        ? parseStoredRoutes(res.data.settings.popular_routes)
        : deduplicated;

      setRoutes(savedRoutes);
      updateContactState({ popular_routes: savedRoutes });
      setFeedback({
        type: 'success',
        message: '¡Rutas populares actualizadas exitosamente!',
      });
    } catch (error: any) {
      console.error('Error saving popular routes:', error);
      const msg = error.response?.data?.error || 'Error al guardar las rutas populares.';
      setFeedback({ type: 'error', message: msg });
    } finally {
      setSaving(false);
    }
  };

  const previewRoutes = useMemo(
    () => routes.filter((r) => r.from.trim() && r.to.trim()),
    [routes]
  );

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-emerald-600" />
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-6xl pb-16 relative">
      {/* Floating Feedback Toast */}
      {feedback && (
        <div className="fixed top-6 right-6 z-50 max-w-md w-full animate-in fade-in slide-in-from-top-4 duration-300">
          <div
            className={`p-4 rounded-xl shadow-xl flex items-start gap-3 border ${
              feedback.type === 'success'
                ? 'bg-emerald-600 text-white border-emerald-700 shadow-emerald-900/20'
                : 'bg-red-600 text-white border-red-700 shadow-red-900/20'
            }`}
          >
            {feedback.type === 'success' ? (
              <CheckCircle2 className="w-5 h-5 flex-shrink-0 mt-0.5 text-white" />
            ) : (
              <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5 text-white" />
            )}
            <div className="flex-1 text-sm font-medium">{feedback.message}</div>
            <button
              type="button"
              onClick={() => setFeedback(null)}
              className="text-white/80 hover:text-white text-xs px-1.5 py-0.5 rounded bg-white/10 hover:bg-white/20 transition-colors"
            >
              ✕
            </button>
          </div>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900">Rutas Populares del Buscador</h1>
          <p className="text-slate-500 text-sm mt-0.5">
            Configura los accesos rápidos que aparecen debajo del buscador principal en la página de inicio
          </p>
        </div>
        <div className="flex items-center gap-3">
          <a
            href="/"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50 text-xs font-medium transition-colors"
          >
            <span>Ver Página Principal</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
          <Button onClick={handleSave} disabled={saving} className="bg-emerald-600 hover:bg-emerald-700 cursor-pointer">
            {saving ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Guardando...
              </>
            ) : (
              <>
                <Save className="w-4 h-4 mr-2" />
                Guardar Cambios
              </>
            )}
          </Button>
        </div>
      </div>

      {/* In-page Feedback Banner */}
      {feedback && (
        <div
          className={`p-4 rounded-xl flex items-start gap-3 border transition-all ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-red-50 border-red-200 text-red-800'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0 mt-0.5" />
          ) : (
            <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
          )}
          <div className="text-sm font-medium">{feedback.message}</div>
        </div>
      )}

      {/* Autocomplete datalist populated from active cities */}
      <datalist id="popular-route-cities">
        {activeCities.map((city) => (
          <option key={city.id} value={city.name} />
        ))}
      </datalist>

      <form onSubmit={handleSave} className="space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          {/* Left Column: Editor */}
          <div className="lg:col-span-2 space-y-6">
            {/* Quick-add from existing shuttles */}
            <Card>
              <CardHeader>
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-emerald-100 text-emerald-700 rounded-lg">
                    <Sparkles className="w-5 h-5" />
                  </div>
                  <div>
                    <CardTitle className="text-lg">Agregar desde Shuttles Activos</CardTitle>
                    <CardDescription>
                      Selecciona una ruta existente para añadirla directamente sin errores de escritura
                    </CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="flex flex-col sm:flex-row gap-3">
                  <select
                    value={selectedShuttleId}
                    onChange={(e) => setSelectedShuttleId(e.target.value)}
                    className="flex-1 h-10 px-3 rounded-lg border border-slate-300 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  >
                    <option value="">Selecciona un shuttle activo...</option>
                    {activeShuttles.map((shuttle) => (
                      <option key={shuttle.id} value={shuttle.id}>
                        {shuttle.origin_name || 'Origen'} → {shuttle.destination_name || 'Destino'} ({shuttle.name})
                      </option>
                    ))}
                  </select>
                  <Button
                    type="button"
                    onClick={handleAddFromShuttle}
                    disabled={!selectedShuttleId || routes.length >= MAX_POPULAR_ROUTES}
                    className="bg-emerald-600 hover:bg-emerald-700 cursor-pointer whitespace-nowrap"
                  >
                    <Plus className="w-4 h-4 mr-1.5" />
                    Agregar Ruta
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Configured popular routes list */}
            <Card>
              <CardHeader>
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-teal-100 text-teal-700 rounded-lg">
                      <Route className="w-5 h-5" />
                    </div>
                    <div>
                      <CardTitle className="text-lg">
                        Lista de Rutas Populares ({routes.length}/{MAX_POPULAR_ROUTES})
                      </CardTitle>
                      <CardDescription>
                        El orden de esta lista define el orden de los botones en el inicio. Usa nombres que coincidan con tus shuttles.
                      </CardDescription>
                    </div>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleRestoreDefaults}
                    className="text-xs cursor-pointer self-start sm:self-auto"
                  >
                    <RotateCcw className="w-3.5 h-3.5 mr-1.5" />
                    Restaurar predeterminadas
                  </Button>
                </div>
              </CardHeader>

              <CardContent className="space-y-3">
                {routes.length === 0 ? (
                  <div className="p-6 text-center border border-dashed border-slate-300 rounded-xl bg-slate-50 text-slate-500 text-sm">
                    No hay rutas populares configuradas. Si guardas la lista vacía, la sección de rutas rápidas se ocultará en el buscador.
                  </div>
                ) : (
                  routes.map((route, index) => {
                    const matchCount = routeMatchCounts[index] ?? 0;
                    const hasBothValues = Boolean(route.from.trim() && route.to.trim());

                    return (
                      <div
                        key={index}
                        className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 hover:bg-white transition-colors space-y-3"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-emerald-600 text-white text-xs font-bold">
                              {index + 1}
                            </span>
                            <span className="text-xs font-semibold text-slate-700">
                              {hasBothValues ? `${route.from} ⇄ ${route.to}` : 'Nueva ruta rápida'}
                            </span>
                            {hasBothValues && (
                              matchCount > 0 ? (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[11px] font-medium">
                                  {matchCount} {matchCount === 1 ? 'shuttle coincide' : 'shuttles coinciden'}
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[11px] font-medium">
                                  Sin coincidencia en shuttles activos
                                </span>
                              )
                            )}
                          </div>

                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleMoveRoute(index, -1)}
                              disabled={index === 0}
                              title="Mover arriba"
                              className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-200 disabled:opacity-30 disabled:pointer-events-none transition-colors cursor-pointer"
                            >
                              <ArrowUp className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleMoveRoute(index, 1)}
                              disabled={index === routes.length - 1}
                              title="Mover abajo"
                              className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-200 disabled:opacity-30 disabled:pointer-events-none transition-colors cursor-pointer"
                            >
                              <ArrowDown className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleSwapRoute(index)}
                              title="Intercambiar origen y destino"
                              className="p-1.5 rounded-lg text-slate-500 hover:text-emerald-700 hover:bg-emerald-50 transition-colors cursor-pointer"
                            >
                              <ArrowLeftRight className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleRemoveRoute(index)}
                              title="Eliminar ruta"
                              className="p-1.5 rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label className="block text-xs font-medium text-slate-600 mb-1">
                              Ciudad de Origen
                            </label>
                            <div className="relative">
                              <MapPin className="w-4 h-4 text-emerald-600 absolute left-3 top-1/2 -translate-y-1/2" />
                              <Input
                                type="text"
                                list="popular-route-cities"
                                placeholder="Ej. San Salvador"
                                className="pl-9 bg-white"
                                maxLength={80}
                                value={route.from}
                                onChange={(e) => handleUpdateRoute(index, 'from', e.target.value)}
                              />
                            </div>
                          </div>

                          <div>
                            <label className="block text-xs font-medium text-slate-600 mb-1">
                              Ciudad de Destino
                            </label>
                            <div className="relative">
                              <MapPin className="w-4 h-4 text-teal-600 absolute left-3 top-1/2 -translate-y-1/2" />
                              <Input
                                type="text"
                                list="popular-route-cities"
                                placeholder="Ej. Antigua"
                                className="pl-9 bg-white"
                                maxLength={80}
                                value={route.to}
                                onChange={(e) => handleUpdateRoute(index, 'to', e.target.value)}
                              />
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}

                <div className="pt-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleAddEmptyRoute}
                    disabled={routes.length >= MAX_POPULAR_ROUTES}
                    className="w-full border-dashed border-emerald-400 text-emerald-700 hover:bg-emerald-50 cursor-pointer"
                  >
                    <Plus className="w-4 h-4 mr-2" />
                    Agregar Ruta Manual
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Right Column: Live Hero Preview */}
          <div className="space-y-6">
            <Card className="border-emerald-200 bg-gradient-to-b from-white to-slate-50/50 shadow-md">
              <CardHeader>
                <div className="flex items-center gap-2 text-emerald-800">
                  <Eye className="w-4 h-4" />
                  <CardTitle className="text-base">Vista Previa en el Buscador</CardTitle>
                </div>
                <CardDescription className="text-xs">
                  Así se mostrarán los botones de acceso rápido debajo de la barra de búsqueda principal
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="p-4 rounded-2xl bg-gradient-to-br from-slate-800 via-slate-900 to-emerald-950 text-white shadow-inner space-y-3">
                  {/* Mock compact search bar */}
                  <div className="grid grid-cols-3 gap-1.5 opacity-75">
                    <div className="h-7 rounded-lg bg-white/15 border border-white/25 px-2 flex items-center text-[10px] text-slate-200 truncate">
                      Origen...
                    </div>
                    <div className="h-7 rounded-lg bg-white/15 border border-white/25 px-2 flex items-center text-[10px] text-slate-200 truncate">
                      Destino...
                    </div>
                    <div className="h-7 rounded-lg bg-emerald-600 px-2 flex items-center justify-center gap-1 text-[10px] font-bold">
                      <Search className="w-3 h-3" />
                      Buscar
                    </div>
                  </div>

                  {/* Preview of Popular Routes */}
                  <div className="pt-2.5 border-t border-white/20">
                    {previewRoutes.length > 0 ? (
                      <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                        <span className="font-semibold text-white mr-0.5">Rutas Populares:</span>
                        {previewRoutes.map((route, idx) => (
                          <span
                            key={idx}
                            className="px-2 py-1 rounded-lg bg-white/20 text-white font-medium border border-white/30"
                          >
                            {route.from} ⇄ {route.to}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <p className="text-[11px] text-slate-300 italic">
                        Sin rutas populares visibles (se mostrará solo el enlace de WhatsApp).
                      </p>
                    )}
                  </div>
                </div>

                <div className="p-3 bg-slate-100 rounded-lg text-xs text-slate-600 space-y-1">
                  <p className="font-semibold text-slate-700">Consejo de uso</p>
                  <p>
                    Al hacer clic en un botón, el buscador filtra los shuttles que coincidan con el texto de Origen y Destino (por ejemplo, <code className="bg-white px-1 py-0.5 rounded border border-slate-200">Antigua</code> coincide con <code className="bg-white px-1 py-0.5 rounded border border-slate-200">Antigua Guatemala</code>).
                  </p>
                </div>
              </CardContent>
            </Card>

            <Button
              onClick={handleSave}
              disabled={saving}
              className="w-full bg-emerald-600 hover:bg-emerald-700 py-3 shadow-md cursor-pointer"
            >
              {saving ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Guardando Cambios...
                </>
              ) : (
                <>
                  <Save className="w-4 h-4 mr-2" />
                  Guardar Rutas Populares
                </>
              )}
            </Button>
          </div>
        </div>
      </form>
    </div>
  );
};
