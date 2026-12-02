import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { Activity, ArrowRight, BarChart3, CheckCircle2, Eye, EyeOff, Filter, LayoutDashboard, LockKeyhole, LogOut, MapPin, Pencil, Plus, Trash2, RefreshCw, ShieldCheck, Users, Vote } from 'lucide-react';
import { addCandidate, getAdminCandidates, getStats, login, logout, me, setActive, renameCandidate, deleteCandidate } from '../api/encuestaApi';
import { DEPARTMENTS, municipalityOptions, type GeoData } from '../utils/geo';
import type { Candidate, Stats } from '../types';
import GuatemalaMap from '../components/GuatemalaMap';
import { candidateColor } from '../utils/candidateColor';
import { successAlert, errorAlert, confirmAlert, editNameAlert } from '../utils/alerts';
import { hasToken, ApiError } from '../api/http';

const defaultFilters = { department: '', municipality: '', candidateId: '' };
export default function AdminDashboard({ geo, geoError }: { geo: GeoData | null; geoError: string }) {
  const [username, setUsername] = useState('');
  const [loginName, setLoginName] = useState('admin');
  const [password, setPassword] = useState('');
  const [checking, setChecking] = useState(true);
  const [loggingIn, setLoggingIn] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [loadedStats, setLoadedStats] = useState<{ key: string; value: Stats } | null>(null);
  const refreshRequest = useRef(0);
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [filters, setFilters] = useState(defaultFilters);
  const filterKey = JSON.stringify(filters);
  const stats = loadedStats?.key === filterKey ? loadedStats.value : null;
  const [newName, setNewName] = useState('');
  const [savingCandidate, setSavingCandidate] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [mapDemo, setMapDemo] = useState(false);
  const municipalities = useMemo(() => municipalityOptions(geo, filters.department), [geo, filters.department]);

  const restoreSession = useCallback(async () => {
    if (!hasToken()) { setChecking(false); return; }
    setChecking(true); setError('');
    try { const response = await me(); setUsername(response.username); }
    catch (e) { setUsername(''); setError(e instanceof ApiError && e.status === 401 ? 'Tu sesión venció. Iniciá sesión nuevamente.' : 'No se pudo validar la sesión. Reintentá cuando el servidor esté disponible.'); }
    finally { setChecking(false); }
  }, []);
  useEffect(() => { void restoreSession(); }, [restoreSession]);
  const refresh = useCallback(async () => {
    if (!username) return;
    const request = ++refreshRequest.current;
    setRefreshing(true);
    try {
      const [statsResult, candidatesResult] = await Promise.all([getStats(filters), getAdminCandidates()]);
      if (request !== refreshRequest.current) return;
      setLoadedStats({key:filterKey,value:statsResult}); setCandidates(candidatesResult); setError('');
    } catch (e) { if (request !== refreshRequest.current) return; if (e instanceof ApiError && e.status === 401) { setUsername(''); setLoadedStats(null); setCandidates([]); } setError(e instanceof Error ? e.message : 'No se pudieron cargar los datos'); }
    finally { if (request === refreshRequest.current) setRefreshing(false); }
  }, [username, filters, filterKey]);
  useEffect(() => { void refresh(); }, [refresh]);
  async function loginSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setLoggingIn(true); setError('');
    try { const response = await login(loginName, password); setUsername(response.username); setPassword(''); void successAlert('Sesión iniciada'); }
    catch (e) { const msg=e instanceof Error ? e.message : 'Error al iniciar sesión'; setError(msg); void errorAlert(msg); }
    finally { setLoggingIn(false); }
  }
  async function logoutClick() {
    if (!await confirmAlert('Cerrar sesión', '¿Deseás salir del panel?')) return;
    try { await logout(); void successAlert('Sesión cerrada'); } catch { void errorAlert('Sesión local cerrada; no se pudo confirmar la revocación en el servidor.'); } finally { ++refreshRequest.current; setRefreshing(false); setUsername(''); setLoadedStats(null); setCandidates([]); setFilters(defaultFilters); setMapDemo(false); setError(''); }
  }
  async function createCandidate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (!newName.trim()) return;
    setSavingCandidate(true); setError(''); setNotice('');
    try { await addCandidate(newName.trim()); setNewName(''); setNotice('Opción agregada correctamente.'); void successAlert('Opción agregada'); await refresh(); }
    catch (e) { const msg=e instanceof Error ? e.message : 'No se pudo agregar la opción'; setError(msg); void errorAlert(msg); }
    finally { setSavingCandidate(false); }
  }
  async function toggleCandidate(c: Candidate) {
    if (!await confirmAlert(c.active ? 'Desactivar opción' : 'Activar opción', c.name)) return;
    setError(''); setNotice('');
    try { await setActive(c.id, !c.active); setNotice('Disponibilidad actualizada.'); void successAlert('Disponibilidad actualizada'); await refresh(); }
    catch (e) { const msg=e instanceof Error ? e.message : 'No se pudo actualizar'; setError(msg); void errorAlert(msg); }
  }
  async function editCandidate(c: Candidate) {
    const name = await editNameAlert(c.name);
    if (name === null || name === c.name) return;
    setSavingCandidate(true); setError(''); setNotice('');
    try { await renameCandidate(c.id, name); setNotice('Nombre actualizado.'); await refresh(); void successAlert('Opción actualizada'); }
    catch(e) { const msg = e instanceof Error ? e.message : 'No se pudo editar'; setError(msg); void errorAlert(msg); }
    finally { setSavingCandidate(false); }
  }
  async function removeCandidate(c: Candidate) {
    if (!await confirmAlert('Eliminar opción', `¿Eliminar ${c.name}? Solo se permite eliminar opciones sin respuestas registradas.`)) return;
    setSavingCandidate(true); setError(''); setNotice('');
    try { await deleteCandidate(c.id); setNotice('Opción eliminada.'); if (filters.candidateId === String(c.id)) setFilters(prev => ({ ...prev, candidateId: '' })); else await refresh(); void successAlert('Opción eliminada'); }
    catch(e) { const msg = e instanceof Error ? e.message : 'No se pudo eliminar'; setError(msg); void errorAlert(msg); }
    finally { setSavingCandidate(false); }
  }
  const activeCount = candidates.filter(c => c.active).length;
  const maxTotal = Math.max(1, ...(stats?.byCandidate.map(c => c.total) || []));

  if (checking) return <div className="mx-auto flex min-h-[480px] max-w-7xl items-center justify-center text-sm text-slate-500">Validando sesión de administrador...</div>;
  if (!username) return <div className="mx-auto max-w-7xl px-4 py-16 sm:px-8">
    <div className="mx-auto max-w-md overflow-hidden rounded-3xl border border-slate-100 bg-white shadow-soft">
      <div className="bg-ink px-9 pb-10 pt-9 text-white"><span className="mb-5 flex h-12 w-12 items-center justify-center rounded-2xl bg-white/10"><LockKeyhole size={24} /></span><div className="text-xs font-bold uppercase tracking-[.19em] text-emerald-300">Acceso restringido</div><h1 className="mt-3 text-3xl font-extrabold">Panel administrativo</h1><p className="mt-3 text-sm leading-6 text-white/65">Ingresá tus credenciales para administrar opciones y consultar estadísticas agregadas.</p></div>
      <form onSubmit={loginSubmit} className="space-y-5 px-9 py-9">
        <label className="block"><span className="field-label">Usuario</span><input className="field" autoComplete="username" required value={loginName} onChange={e => setLoginName(e.target.value)} /></label>
        <label className="block"><span className="field-label">Contraseña</span><div className="relative"><input type={showPassword ? 'text' : 'password'} className="field pr-12" autoComplete="current-password" required value={password} onChange={e => setPassword(e.target.value)} /><button type="button" title={showPassword ? 'Ocultar contraseña' : 'Ver contraseña'} onClick={() => setShowPassword(v => !v)} className="absolute right-3 top-3 text-slate-400 hover:text-slate-800">{showPassword ? <EyeOff size={19} /> : <Eye size={19} />}</button></div></label>
        {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
        {hasToken() && <button type="button" className="btn-secondary w-full" onClick={() => void restoreSession()}>Reintentar sesión existente</button>}
        <button className="btn-primary w-full" disabled={loggingIn}>{loggingIn ? 'Verificando...' : 'Entrar al panel'} <ArrowRight size={17} /></button>
        <div className="flex justify-center gap-2 text-xs text-slate-400"><ShieldCheck size={14} /> Sesión privada y protegida</div>
      </form>
    </div>
  </div>;

  return <div className="mx-auto max-w-7xl space-y-7 px-4 pb-20 pt-9 sm:px-8">
    <div className="flex flex-wrap items-start justify-between gap-4"><div><div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-forest"><LayoutDashboard size={16} /> Panel de control</div><h1 className="mt-2 text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">Resumen de la encuesta</h1><p className="mt-2 text-sm text-slate-500">Datos agregados y filtrables por territorio y opción.</p></div><div className="flex items-center gap-3"><span className="hidden rounded-full bg-emerald-50 px-4 py-2 text-sm font-semibold text-forest sm:inline">Hola, {username}</span><button className="btn-secondary" onClick={() => void refresh()} disabled={refreshing} title="Actualizar datos"><RefreshCw size={17} className={refreshing ? 'animate-spin' : ''} /></button><button className="btn-secondary" onClick={() => void logoutClick()}><LogOut size={16} /> Salir</button></div></div>

    {error && <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-5 py-3 text-sm text-red-700">{error}</div>}
    {notice && <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-5 py-3 text-sm text-emerald-800"><CheckCircle2 size={17}/>{notice}</div>}

    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <Kpi icon={<Vote size={22}/>} label="Respuestas registradas" value={stats?.total ?? '—'} sub="En los filtros actuales" />
      <Kpi icon={<Users size={22}/>} label="Opciones habilitadas" value={activeCount} sub="Disponibles en el formulario" />
      <Kpi icon={<MapPin size={22}/>} label="Municipios en mapa" value={stats?.byMunicipality.length ?? '—'} sub="Con al menos 5 respuestas" />
      <Kpi icon={<Activity size={22}/>} label="Contactos voluntarios" value={stats?.contactCount ?? '—'} sub="No vinculados a selección" />
    </div>

    <section className="panel px-6 py-6 sm:px-8">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3"><div><div className="flex items-center gap-2 text-base font-extrabold text-ink"><Filter size={18} className="text-forest" /> Filtros geográficos</div><p className="mt-1 text-xs text-slate-500">Elegí una zona y, si querés, una opción.</p></div><button className="text-sm font-semibold text-forest hover:underline" onClick={() => setFilters(defaultFilters)}>Limpiar filtros</button></div>
      <div className="grid gap-3 md:grid-cols-3">
        <label><span className="field-label">Departamento</span><select value={filters.department} onChange={e => setFilters({ department: e.target.value, municipality: '', candidateId: filters.candidateId })} className="field"><option value="">Todos los departamentos</option>{DEPARTMENTS.map(d => <option key={d} value={d}>{d}</option>)}</select></label>
        <label><span className="field-label">Municipio</span>{municipalities.length ? <select value={filters.municipality} disabled={!filters.department} onChange={e => setFilters(prev => ({ ...prev, municipality: e.target.value }))} className="field"><option value="">Todos los municipios</option>{municipalities.map(m => <option key={m} value={m}>{m}</option>)}</select> : <input className="field" value={filters.municipality} disabled={!filters.department} maxLength={100} onChange={e => setFilters(prev => ({ ...prev, municipality: e.target.value }))} placeholder={filters.department ? 'Todos o escribir municipio' : 'Elegí departamento'} />}</label>
        <label><span className="field-label">Opción</span><select value={filters.candidateId} onChange={e => setFilters(prev => ({ ...prev, candidateId: e.target.value }))} className="field"><option value="">Todas las opciones</option>{candidates.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
      </div>
    </section>

    <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.5fr)_minmax(320px,1fr)]">
      <section className="panel min-w-0 p-5 sm:p-7">
        <div className="mb-5 flex flex-wrap items-start justify-between gap-3"><div><div className="flex items-center gap-2 text-lg font-extrabold text-ink"><MapPin size={20} className="text-forest" /> Mapa de Guatemala</div><p className="mt-1 text-xs text-slate-500">Hacé clic sobre un departamento o municipio para filtrar.</p></div><span className="pill bg-slate-100 text-slate-700">● {mapDemo ? "Simulación" : "Respuestas por zona"}</span></div>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2"><button type="button" className="btn-secondary text-xs" aria-pressed={mapDemo} onClick={() => setMapDemo(v => !v)}>{mapDemo ? 'Volver a resultados reales' : 'Probar colores ficticios'}</button>{mapDemo && <span role="status" className="text-xs font-semibold text-amber-800">Simulación del mapa: dos opciones ficticias. No se guarda en la base de datos.</span>}</div>
        <div className="mb-3 flex flex-wrap gap-x-4 gap-y-2 text-xs text-slate-600" aria-label="Leyenda de colores">{!mapDemo && candidates.filter(c => !filters.candidateId || String(c.id)===filters.candidateId).map(c => <span key={c.id} className="flex items-center gap-1.5"><span className="h-3 w-3 rounded-full" style={{backgroundColor:candidateColor(c.id)}}/>{c.name}</span>)}{!mapDemo && <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded-full bg-slate-500"/>Total sin desglose</span>}{mapDemo && <span>Rojo: opción ficticia A · Azul: opción ficticia B</span>}</div>
        {!mapDemo && stats && stats.total > 0 && !stats.byMunicipality.length && <p className="mb-3 rounded-lg bg-slate-100 p-2 text-xs text-slate-600">No hay municipios con el mínimo de respuestas requerido para este filtro.</p>}
        <div className="h-[460px] overflow-hidden rounded-2xl bg-slate-50"><GuatemalaMap geo={geo} geoError={geoError} department={filters.department} municipality={filters.municipality} points={stats?.byMunicipality || []} candidatePoints={stats?.byMunicipalityCandidate || []} candidates={candidates} demo={mapDemo} onDepartment={d => setFilters(prev => ({ ...prev, department: d, municipality: '' }))} onMunicipality={(d,m) => setFilters(prev => ({ ...prev, department: d, municipality: m }))} /></div>
        <div className="mt-4 flex items-start gap-2 rounded-xl bg-slate-50 p-4 text-xs leading-5 text-slate-500"><ShieldCheck className="mt-0.5 shrink-0 text-forest" size={15} /><span>Cada color representa una opción con al menos 5 respuestas en el municipio. El gris indica un total municipal de al menos 5 sin desglose visible. Los círculos se agrupan en el centro aproximado del municipio; su separación gráfica no representa distancia geográfica. La simulación no modifica las estadísticas. <strong>No son ubicaciones GPS personales.</strong></span></div>
      </section>
      <section className="panel p-6 sm:p-7"><div className="mb-1 flex items-center gap-2 text-lg font-extrabold text-ink"><BarChart3 size={20} className="text-forest" /> Conteo por opción</div><p className="text-xs text-slate-500">Cantidad de respuestas según filtros seleccionados.</p>
        {stats?.byCandidate.length ? <div className="mt-7 space-y-6">{stats.byCandidate.filter(c => !filters.candidateId || String(c.id) === filters.candidateId).map(c => <div key={c.id}><div className="mb-2 flex items-baseline justify-between gap-2"><div className="flex min-w-0 items-center gap-2"><span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: candidateColor(c.id) }}/><span className="truncate text-sm font-bold text-ink">{c.name}</span>{!c.active && <span className="text-[10px] text-slate-400">Inactiva</span>}</div><span className="text-sm font-extrabold tabular-nums text-slate-700">{c.total.toLocaleString('es-GT')}</span></div><div className="h-2.5 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-emerald-500 transition-all" style={{ width: `${(c.total / maxTotal) * 100}%`, backgroundColor: candidateColor(c.id) }} /></div></div>)}</div> : <div className="mt-8 rounded-xl bg-slate-50 p-5 text-sm text-slate-500">Agregá opciones para empezar a recibir respuestas.</div>}
        <p className="mt-7 border-t border-slate-100 pt-5 text-xs leading-5 text-slate-400">Las barras describen respuestas recibidas, no una proyección electoral ni resultados oficiales.</p>
      </section>
    </div>

    <div className="grid gap-6 lg:grid-cols-2">
      <section className="panel p-6 sm:p-8"><div className="flex items-center gap-2 text-lg font-extrabold text-ink"><Plus className="text-forest" size={20} /> Administrar opciones</div><p className="mt-1 text-sm text-slate-500">Agregá, editá, activá, desactivá o eliminá opciones sin respuestas.</p>
        <form onSubmit={createCandidate} className="mt-6 flex gap-2"><input className="field min-w-0 flex-1" value={newName} onChange={e => setNewName(e.target.value)} placeholder="Nombre de la persona" maxLength={90} required /><button className="btn-primary shrink-0 px-4" disabled={savingCandidate}><Plus size={18} /> Agregar</button></form>
        <div className="mt-5 max-h-[300px] space-y-2 overflow-y-auto">{candidates.map(c => <div key={c.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-100 px-4 py-3"><div className="min-w-0"><p className="truncate text-sm font-semibold text-ink">{c.name}</p><p className={`text-xs ${c.active ? 'text-emerald-600' : 'text-slate-400'}`}>{c.active ? 'Habilitada' : 'Desactivada'}</p></div><div className="flex flex-wrap gap-1.5"><button className="btn-secondary shrink-0 px-3 py-2 text-xs" disabled={savingCandidate} onClick={() => void editCandidate(c)} title="Editar"><Pencil size={14}/> Editar</button><button className="btn-secondary shrink-0 px-3 py-2 text-xs" disabled={savingCandidate} onClick={() => void toggleCandidate(c)} title={c.active ? 'Desactivar' : 'Activar'}>{c.active ? <EyeOff size={14} /> : <Eye size={14} />}{c.active ? 'Desactivar' : 'Activar'}</button><button className="btn-secondary shrink-0 px-3 py-2 text-xs text-red-700" disabled={savingCandidate} onClick={() => void removeCandidate(c)} title="Eliminar"><Trash2 size={14}/> Eliminar</button></div></div>)}{candidates.length === 0 && <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-500">Todavía no hay opciones registradas.</p>}</div>
      </section>
      <section className="panel p-6 sm:p-8"><div className="flex items-center gap-2 text-lg font-extrabold text-ink"><MapPin className="text-forest" size={20} /> Distribución por departamento</div><p className="mt-1 text-sm text-slate-500">Totales agregados en la selección actual.</p>
        <div className="mt-6 max-h-[340px] divide-y divide-slate-100 overflow-y-auto">{stats?.byDepartment.length ? stats.byDepartment.map(d => <div className="flex justify-between gap-3 py-3 text-sm" key={d.department}><span className="font-medium text-slate-700">{d.department}</span><span className="font-extrabold tabular-nums text-forest">{d.total.toLocaleString('es-GT')}</span></div>) : <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-500">No hay registros para estos filtros.</p>}</div>
      </section>
    </div>
  </div>;
}

function Kpi({ icon, label, value, sub }: { icon: ReactNode; label: string; value: string | number; sub: string }) {
  return <div className="panel px-6 py-6"><div className="mb-4 flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-50 text-forest">{icon}</div><div className="text-3xl font-extrabold tabular-nums text-ink">{typeof value === 'number' ? value.toLocaleString('es-GT') : value}</div><p className="mt-1 text-sm font-bold text-slate-700">{label}</p><p className="mt-1 text-xs text-slate-400">{sub}</p></div>;
}
