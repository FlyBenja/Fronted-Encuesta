import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ArrowRight, CheckCircle2, LockKeyhole, Vote } from 'lucide-react';
import { getCandidates, submitSurvey } from '../api/encuestaApi';
import type { Candidate } from '../types';
import { successAlert, errorAlert } from '../utils/alerts';
export default function Survey() {
  const [candidates,setCandidates] = useState<Candidate[]>([]);
  const [candidateStatus,setCandidateStatus] = useState<'loading'|'ready'|'error'>('loading');
  const [candidateId,setCandidateId] = useState('');
  const [consentSurvey,setConsentSurvey] = useState(false);
  const [sending,setSending] = useState(false);
  const [done,setDone] = useState(false);
  const [error,setError] = useState('');
  const submitLock = useRef(false);
  async function loadCandidates() {
    setCandidateStatus('loading'); setError('');
    try { setCandidates(await getCandidates()); setCandidateStatus('ready'); }
    catch(e) { setCandidates([]); setCandidateStatus('error'); setError(e instanceof Error ? e.message : 'No se pudo conectar con la API.'); }
  }
  useEffect(()=>{void loadCandidates();},[]);
  async function handleSubmit(event:FormEvent<HTMLFormElement>) {
    event.preventDefault(); if(submitLock.current) return;
    if(!consentSurvey || !candidateId) {setError('Elegí una opción y confirmá tu participación.'); return;}
    setError(''); submitLock.current=true; setSending(true);
    try { await submitSurvey({candidateId:Number(candidateId),consentSurvey:true}); setCandidateId(''); setConsentSurvey(false); setDone(true); void successAlert('Respuesta registrada','Gracias por participar.'); }
    catch(e) {const msg=e instanceof Error?e.message:'Ocurrió un error';setError(`${msg} Si se perdió la conexión después de registrar la respuesta, un nuevo envío podría duplicarla.`);void errorAlert(msg);}
    finally {submitLock.current=false;setSending(false);}
  }
  function restart(){setDone(false);setError('');void loadCandidates();}
  return <div className="mx-auto max-w-3xl px-4 pb-16 pt-10 sm:px-8">
    <section className="panel overflow-hidden">
      <div className="border-b border-slate-100 px-7 py-8 text-center sm:px-9">
        <div className="flex items-center justify-center gap-2 text-xs font-bold uppercase tracking-wider text-forest"><Vote size={16}/> Formulario de encuesta</div>
        <h1 className="mt-3 text-3xl font-extrabold text-ink">Contanos tu opinión</h1>
        <p className="mt-2 text-sm text-slate-500">Consulta independiente y voluntaria de intención de voto.</p>
      </div>
        {done ? <div className="flex min-h-[560px] flex-col items-center justify-center px-8 py-16 text-center">
          <span className="flex h-20 w-20 items-center justify-center rounded-full bg-emerald-100 text-emerald-700"><CheckCircle2 size={42} /></span>
          <h2 className="mt-7 text-3xl font-extrabold text-ink">¡Respuesta registrada!</h2>
          <p className="mt-4 max-w-sm leading-7 text-slate-500">Gracias por participar. Tu selección se incorporó al conteo agregado general.</p>
          <button onClick={restart} className="btn-primary mt-8">Registrar otra respuesta <ArrowRight size={17} /></button>
        </div> : <>
          <form onSubmit={handleSubmit} className="space-y-8 px-7 py-8 sm:px-9">
            <div>
              <div className="mb-5 flex items-center gap-3"><span className="flex h-9 w-9 items-center justify-center rounded-xl bg-mint text-forest"><Vote size={18} /></span><h3 className="text-base font-extrabold text-ink">Tu preferencia</h3></div>
              <label><span className="field-label">¿Por cuál de las siguientes personas tenés intención de votar? *</span><select className="field" required disabled={candidateStatus !== 'ready'} value={candidateId} onChange={e => setCandidateId(e.target.value)}><option value="">Elegí una opción</option>{candidates.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
              {candidateStatus === 'loading' && <p className="mt-3 text-xs text-slate-500">Conectando con el servidor; el plan gratuito puede tardar al iniciar...</p>}
              {candidateStatus === 'error' && <div className="mt-3 rounded-xl bg-red-50 px-4 py-3 text-xs text-red-700">No se pudo cargar el listado desde la API. <button type="button" className="font-bold underline" onClick={() => void loadCandidates()}>Reintentar</button></div>}
              {candidateStatus === 'ready' && candidates.length === 0 && <p className="mt-3 rounded-xl bg-amber-50 px-4 py-3 text-xs text-amber-800">Todavía no hay opciones disponibles. Un administrador debe agregarlas primero.</p>}
            </div>
            <div className="border-t border-slate-100 pt-6">
              <label className="flex cursor-pointer items-start gap-3"><input type="checkbox" required className="mt-1 h-4 w-4 accent-emerald-700" checked={consentSurvey} onChange={e => setConsentSurvey(e.target.checked)} /><span className="text-sm leading-6 text-slate-600">Confirmo que respondo voluntariamente y autorizo el conteo agregado de mi respuesta. *</span></label>
              {error && <div role="alert" className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
              {!consentSurvey && <p className="mt-3 text-xs text-slate-500">Marcá la casilla para habilitar el envío.</p>}
              <button className="btn-primary mt-7 w-full py-4" type="submit" disabled={!consentSurvey || sending || candidateStatus !== 'ready' || candidates.length === 0}>{sending ? 'Registrando...' : 'Enviar respuesta'} <ArrowRight size={18} /></button>
              <div className="mt-4 flex items-center justify-center gap-2 text-xs text-slate-400"><LockKeyhole size={13} /> Solo se guarda el conteo por opción; no se envían datos personales ni coordenadas.</div>
            </div>
          </form>
        </>}
    </section>
    <p className="mt-5 text-center text-xs leading-5 text-slate-500">Encuesta de opinión voluntaria; no es una votación oficial ni una medición estadísticamente representativa.</p>
  </div>;
}
