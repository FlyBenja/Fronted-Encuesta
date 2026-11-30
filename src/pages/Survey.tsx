import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { ArrowRight, Check, CheckCircle2, Compass, LockKeyhole, MapPin, ShieldCheck, Vote } from 'lucide-react';
import { getCandidates, submitSurvey } from '../api/encuestaApi';
import { DEPARTMENTS, municipalityOptions, type GeoData } from '../utils/geo';
import type { Candidate } from '../types';

import { successAlert, errorAlert } from '../utils/alerts';

export default function Survey({ geo, geoError }: { geo: GeoData | null; geoError: string }) {
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [candidateStatus, setCandidateStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [department, setDepartment] = useState('');
  const [municipality, setMunicipality] = useState('');
  const [candidateId, setCandidateId] = useState('');
  const [consentSurvey, setConsentSurvey] = useState(false);
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');
  const municipalities = useMemo(() => municipalityOptions(geo, department), [geo, department]);

  async function loadCandidates() {
    setCandidateStatus('loading'); setError('');
    try { setCandidates(await getCandidates()); setCandidateStatus('ready'); }
    catch (e) { setCandidates([]); setCandidateStatus('error'); setError(e instanceof Error ? e.message : 'No se pudo conectar con la API.'); }
  }
  useEffect(() => { void loadCandidates(); }, []);
  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    if (!consentSurvey) { setError('Necesitamos tu consentimiento para registrar esta respuesta.'); return; }
    if (!municipality.trim() || !department || !candidateId) { setError('Completá departamento, municipio y opción.'); return; }
    setSending(true);
    try {
      await submitSurvey({
        candidateId: Number(candidateId), department, municipality: municipality.trim(),
        consentSurvey: true
      });
      setDone(true);
      void successAlert('Respuesta registrada', 'Gracias por participar.');
    } catch (e) { const msg = e instanceof Error ? e.message : 'Ocurrió un error'; setError(msg); void errorAlert(msg); }
    finally { setSending(false); }
  }
  function restart() {
    setDone(false); setDepartment(''); setMunicipality(''); setCandidateId('');
    setConsentSurvey(false); setError('');
    void loadCandidates();
  }

  return <div className="mx-auto max-w-7xl px-4 pb-20 pt-10 sm:px-8">
    <div className="grid items-start gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(420px,1.05fr)] lg:gap-14">
      <section className="pt-4 lg:sticky lg:top-24">
        <span className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-4 py-2 text-xs font-extrabold uppercase tracking-wider text-forest"><span className="h-2 w-2 rounded-full bg-emerald-500" /> Encuesta voluntaria · Guatemala</span>
        <h1 className="mt-7 max-w-xl text-4xl font-extrabold leading-[1.14] tracking-tight text-ink sm:text-5xl lg:text-[3.4rem]">Tu respuesta suma a una <span className="text-forest">visión más clara.</span></h1>
        <p className="mt-6 max-w-lg text-base leading-8 text-slate-500">Participá en una consulta independiente de intención de voto. Elegí una opción, indicá tu municipio y registrá tu respuesta de forma voluntaria.</p>
        <div className="mt-10 grid max-w-lg gap-4 sm:grid-cols-2">
          <div className="flex gap-3 rounded-2xl border border-slate-100 bg-white p-5 shadow-sm"><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-forest"><ShieldCheck size={21} /></span><div><h3 className="text-sm font-bold text-ink">Datos protegidos</h3><p className="mt-1 text-xs leading-5 text-slate-500">Tu preferencia no se vincula con tu nombre o teléfono.</p></div></div>
          <div className="flex gap-3 rounded-2xl border border-slate-100 bg-white p-5 shadow-sm"><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-forest"><MapPin size={21} /></span><div><h3 className="text-sm font-bold text-ink">Análisis por zona</h3><p className="mt-1 text-xs leading-5 text-slate-500">Resultados agrupados por departamento y municipio.</p></div></div>
        </div>
        <div className="relative mt-9 max-w-lg overflow-hidden rounded-3xl bg-ink px-7 py-8 text-white">
          <div className="absolute -right-14 -top-20 h-60 w-60 rounded-full border-[36px] border-white/5" />
          <div className="absolute bottom-0 right-0 h-28 w-28 rounded-full bg-emerald-400/10 blur-2xl" />
          <Compass className="relative mb-3 text-emerald-300" size={24} />
          <h3 className="relative text-lg font-bold">Tu privacidad es primero.</h3>
          <p className="relative mt-2 text-sm leading-6 text-white/70">No solicitamos GPS exacto ni almacenamos votos asociados a una persona. Si deseás proporcionar datos de contacto, utilizá la sección independiente Contacto.</p>
        </div>
        <p className="mt-5 max-w-lg text-xs leading-5 text-slate-400">Esta es una encuesta de opinión, no una votación oficial ni una medición estadísticamente representativa.</p>
      </section>

      <section className="panel overflow-hidden">
        {done ? <div className="flex min-h-[560px] flex-col items-center justify-center px-8 py-16 text-center">
          <span className="flex h-20 w-20 items-center justify-center rounded-full bg-emerald-100 text-emerald-700"><CheckCircle2 size={42} /></span>
          <h2 className="mt-7 text-3xl font-extrabold text-ink">¡Respuesta registrada!</h2>
          <p className="mt-4 max-w-sm leading-7 text-slate-500">Gracias por participar. Tu selección se incorporó al conteo agregado de tu municipio.</p>
          <button onClick={restart} className="btn-primary mt-8">Registrar otra respuesta <ArrowRight size={17} /></button>
        </div> : <>
          <div className="border-b border-slate-100 px-7 py-7 sm:px-9">
            <div className="flex items-start justify-between gap-3"><div><div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-forest"><Vote size={16} /> Formulario de encuesta</div><h2 className="mt-2 text-2xl font-extrabold text-ink">Contanos tu opinión</h2><p className="mt-1 text-sm text-slate-500">Completá los siguientes datos.</p></div><span className="pill bg-mint text-forest">GT <Check className="ml-1 inline" size={13}/></span></div>
          </div>
          <form onSubmit={handleSubmit} className="space-y-8 px-7 py-8 sm:px-9">
            <div>
              <div className="mb-5 flex items-center gap-3"><span className="flex h-9 w-9 items-center justify-center rounded-xl bg-mint text-forest"><MapPin size={18} /></span><h3 className="text-base font-extrabold text-ink">01. Tu ubicación general</h3></div>
              <div className="grid gap-4 sm:grid-cols-2">
                <label><span className="field-label">Departamento *</span><select className="field" required value={department} onChange={e => { setDepartment(e.target.value); setMunicipality(''); }}><option value="">Seleccioná uno</option>{DEPARTMENTS.map(d => <option key={d} value={d}>{d}</option>)}</select></label>
                <label><span className="field-label">Municipio *</span>{municipalities.length ? <select className="field" required value={municipality} onChange={e => setMunicipality(e.target.value)} disabled={!department}><option value="">Seleccioná uno</option>{municipalities.map(m => <option key={m} value={m}>{m}</option>)}</select> : <input className="field" required value={municipality} onChange={e => setMunicipality(e.target.value)} maxLength={100} placeholder={department ? 'Escribí tu municipio' : 'Seleccioná departamento'} disabled={!department} />}</label>
              </div>
              {geoError && <p className="mt-3 text-xs text-amber-700">{geoError}</p>}
            </div>
            <div className="border-t border-slate-100 pt-7">
              <div className="mb-5 flex items-center gap-3"><span className="flex h-9 w-9 items-center justify-center rounded-xl bg-mint text-forest"><Vote size={18} /></span><h3 className="text-base font-extrabold text-ink">02. Tu preferencia</h3></div>
              <label><span className="field-label">¿Por cuál de las siguientes personas tenés intención de votar? *</span><select className="field" required disabled={candidateStatus !== 'ready'} value={candidateId} onChange={e => setCandidateId(e.target.value)}><option value="">Elegí una opción</option>{candidates.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
              {candidateStatus === 'loading' && <p className="mt-3 text-xs text-slate-500">Conectando con el servidor; el plan gratuito puede tardar al iniciar...</p>}
              {candidateStatus === 'error' && <div className="mt-3 rounded-xl bg-red-50 px-4 py-3 text-xs text-red-700">No se pudo cargar el listado desde la API. <button type="button" className="font-bold underline" onClick={() => void loadCandidates()}>Reintentar</button></div>}
              {candidateStatus === 'ready' && candidates.length === 0 && <p className="mt-3 rounded-xl bg-amber-50 px-4 py-3 text-xs text-amber-800">Todavía no hay opciones disponibles. Un administrador debe agregarlas primero.</p>}
            </div>
            <div className="border-t border-slate-100 pt-6">
              <label className="flex cursor-pointer items-start gap-3"><input type="checkbox" required className="mt-1 h-4 w-4 accent-emerald-700" checked={consentSurvey} onChange={e => setConsentSurvey(e.target.checked)} /><span className="text-sm leading-6 text-slate-600">Confirmo que respondo voluntariamente y autorizo el conteo agregado y anónimo de mi respuesta. *</span></label>
              {error && <div role="alert" className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
              <button className="btn-primary mt-7 w-full py-4" type="submit" disabled={sending || candidateStatus !== 'ready' || candidates.length === 0}>{sending ? 'Registrando...' : 'Enviar mi respuesta'} <ArrowRight size={18} /></button>
              <div className="mt-4 flex items-center justify-center gap-2 text-xs text-slate-400"><LockKeyhole size={13} /> No se almacena tu ubicación GPS exacta.</div>
            </div>
          </form>
        </>}
      </section>
    </div>
  </div>;
}
