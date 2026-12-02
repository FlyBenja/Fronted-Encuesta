import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { ArrowRight, CheckCircle2, LockKeyhole, MapPin, Vote } from 'lucide-react';
import { getCandidates, submitSurvey, submitContact } from '../api/encuestaApi';
import { DEPARTMENTS, municipalityOptions, locateMunicipality, fetchGeo, type GeoData } from '../utils/geo';
import type { Candidate, ContactData } from '../types';

import { successAlert, errorAlert, warningAlert } from '../utils/alerts';

const emptyContact: ContactData = {firstName:'', lastName:'', address:'', neighborhood:'', phone:''};
const contactFields: {key: keyof ContactData; label: string; max: number}[] = [
  {key:'firstName',label:'Nombre',max:80}, {key:'lastName',label:'Apellidos',max:100},
  {key:'address',label:'Dirección',max:200}, {key:'neighborhood',label:'Barrio o colonia',max:100},
  {key:'phone',label:'Teléfono',max:18}
];
export default function Survey({ geo, geoError }: { geo: GeoData | null; geoError: string }) {
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [candidateStatus, setCandidateStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [department, setDepartment] = useState('');
  const [municipality, setMunicipality] = useState('');
  const [candidateId, setCandidateId] = useState('');
  const [consentSurvey, setConsentSurvey] = useState(false);
  const [contact, setContact] = useState<ContactData>({...emptyContact});
  const [locationMessage, setLocationMessage] = useState('');
  const [locating, setLocating] = useState(false);
  const [contactWarning, setContactWarning] = useState('');
  const locationRequest = useRef(0);
  const submitLock = useRef(false);
  const areaRevision = useRef(0);
  const [sending, setSending] = useState(false);
  const hasContact = Object.values(contact).some(value => value.trim() !== '');
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');
  const municipalities = useMemo(() => municipalityOptions(geo, department), [geo, department]);

  async function loadCandidates() {
    setCandidateStatus('loading'); setError('');
    try { setCandidates(await getCandidates()); setCandidateStatus('ready'); }
    catch (e) { setCandidates([]); setCandidateStatus('error'); setError(e instanceof Error ? e.message : 'No se pudo conectar con la API.'); }
  }
  useEffect(() => { void loadCandidates(); }, []);
  useEffect(() => () => { locationRequest.current++; }, []);
  function changeConsent(checked: boolean) {
    setConsentSurvey(checked);
    ++locationRequest.current;
    setLocating(false); setLocationMessage('');
    if (!checked) return;
    requestLocation();
  }
  function requestLocation() {
    const request = ++locationRequest.current;
    setLocating(false); setLocationMessage(''); setError('');
    if (!window.isSecureContext || !navigator.geolocation) {
      setLocationMessage('La ubicación requiere HTTPS y un navegador compatible. Elegí tu municipio manualmente.'); return;
    }
    const policy = (document as Document & { featurePolicy?: { allowsFeature: (name: string) => boolean }; permissionsPolicy?: { allowsFeature: (name: string) => boolean } });
    if ((policy.permissionsPolicy ?? policy.featurePolicy)?.allowsFeature('geolocation') === false) {
      setLocationMessage('La página bloquea la ubicación mediante Permissions-Policy. Abrí el sitio publicado directamente o elegí tu municipio manualmente.'); return;
    }
    const revision = areaRevision.current;
    setLocating(true); setLocationMessage('Consultando ubicación para sugerir el municipio...');
    // Solicitar permiso directamente durante la acción del usuario, incluso si el mapa aún está cargando.
    navigator.geolocation.getCurrentPosition(async position => {
      if (request !== locationRequest.current) return;
      try {
        const data = geo ?? await fetchGeo();
        if (request !== locationRequest.current) return;
        // Las coordenadas se usan exclusivamente en el navegador y nunca salen de este callback.
        const area = locateMunicipality(data, position.coords.longitude, position.coords.latitude);
        if (!area) { setLocationMessage('Ubicación disponible, pero no se pudo identificar el municipio. Usá tu selección manual.'); return; }
        if (revision === areaRevision.current && !department && !municipality) {
          setDepartment(area.department); setMunicipality(area.municipality);
          setLocationMessage('Municipio sugerido por el dispositivo. Revisalo antes de enviar.');
        } else {
          setLocationMessage(`Ubicación general sugerida: ${area.municipality}, ${area.department}. Conservamos tu selección manual; podés corregirla.`);
        }
      } catch {
        if (request === locationRequest.current) setLocationMessage('No se pudieron cargar los límites municipales. Usá tu selección manual.');
      } finally {
        if (request === locationRequest.current) setLocating(false);
      }
    }, err => {
      if (request !== locationRequest.current) return;
      setLocating(false);
      const detail = err.code === 1 ? 'Safari o el sistema denegó la ubicación. En el menú de esta página, revisá Configuración del sitio web > Ubicación > Preguntar. En el teléfono, activá Localización para Safari.' : err.code === 2 ? 'El teléfono no pudo determinar su ubicación.' : err.code === 3 ? 'Se agotó el tiempo para obtener la ubicación.' : 'No se pudo consultar la ubicación.';
      setLocationMessage(`${detail} Podés elegir el municipio manualmente o utilizar el botón para reintentar.`);
    }, { enableHighAccuracy:false, timeout:25000, maximumAge:0 });
  }
  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitLock.current) return;
    setError(''); setContactWarning('');
    if (!consentSurvey) { setError('Necesitamos tu confirmación para registrar la respuesta.'); return; }
    if (!municipality.trim() || !department || !candidateId) { setError('Completá departamento, municipio y opción.'); return; }
    if (hasContact && (!Object.values(contact).every(value => value.trim()) || !/^\+?[0-9\s-]{8,18}$/.test(contact.phone))) {
      setError('Completá todos los campos de contacto con un teléfono válido, o dejalos vacíos.'); return;
    }
    submitLock.current = true; setSending(true);
    ++locationRequest.current; setLocating(false);
    try {
      await submitSurvey({candidateId:Number(candidateId), department, municipality:municipality.trim(), consentSurvey:true});
      // No se reenvía el conteo si falla el registro opcional de contacto.
      if (hasContact) {
        try {
          await submitContact({department, municipality:municipality.trim(), consentContact:true, contact});
        } catch {
          const msg = 'La respuesta electoral quedó registrada, pero no se pudo confirmar el registro de contacto. No vuelvas a enviar la encuesta para corregirlo.';
          setContactWarning(msg); setDone(true); void warningAlert(msg); return;
        }
      }
      setDone(true);
      void successAlert('Respuesta registrada', hasContact ? 'También se registraron los datos de contacto por separado.' : 'Gracias por participar.');
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Ocurrió un error';
      setError(`${msg} Si el servidor recibió la respuesta pero se perdió la conexión, un nuevo envío podría duplicarla.`); void errorAlert(msg);
    } finally { submitLock.current = false; setSending(false); }
  }
  function restart() {
    setDone(false); setDepartment(''); setMunicipality(''); setCandidateId('');
    setConsentSurvey(false); setError(''); setContact({...emptyContact}); setContactWarning(''); setLocationMessage(''); setLocating(false); ++locationRequest.current;
    void loadCandidates();
  }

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
          <p className="mt-4 max-w-sm leading-7 text-slate-500">Gracias por participar. Tu selección se incorporó al conteo agregado de tu municipio.</p>
          {contactWarning && <p role="alert" className="mt-4 max-w-md rounded-xl bg-amber-50 p-4 text-sm text-amber-800">{contactWarning}</p>}
          <button onClick={restart} className="btn-primary mt-8">Registrar otra respuesta <ArrowRight size={17} /></button>
        </div> : <>
          <form onSubmit={handleSubmit} className="space-y-8 px-7 py-8 sm:px-9">
            <div>
              <div className="mb-5 flex items-center gap-3"><span className="flex h-9 w-9 items-center justify-center rounded-xl bg-mint text-forest"><MapPin size={18} /></span><h3 className="text-base font-extrabold text-ink">01. Tu ubicación general</h3></div>
              <div className="grid gap-4 sm:grid-cols-2">
                <label><span className="field-label">Departamento *</span><select className="field" required value={department} onChange={e => { areaRevision.current++; setDepartment(e.target.value); setMunicipality(''); }}><option value="">Seleccioná uno</option>{DEPARTMENTS.map(d => <option key={d} value={d}>{d}</option>)}</select></label>
                <label><span className="field-label">Municipio *</span>{municipalities.length ? <select className="field" required value={municipality} onChange={e => { areaRevision.current++; setMunicipality(e.target.value); }} disabled={!department}><option value="">Seleccioná uno</option>{municipalities.map(m => <option key={m} value={m}>{m}</option>)}</select> : <input className="field" required value={municipality} onChange={e => { areaRevision.current++; setMunicipality(e.target.value); }} maxLength={100} placeholder={department ? 'Escribí tu municipio' : 'Seleccioná departamento'} disabled={!department} />}</label>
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
            <div className="border-t border-slate-100 pt-7">
              <h3 className="text-xl font-extrabold text-ink">Registro voluntario de contacto</h3>
              <p className="my-3 text-sm text-slate-600">Opcional. Si completás estos datos, se guardarán por separado de tu preferencia electoral, utilizando el departamento y municipio de arriba.</p>
              <div className="grid gap-4 sm:grid-cols-2">{contactFields.map(field => <label key={field.key}><span className="field-label">{field.label}</span><input className="field" required={hasContact} maxLength={field.max} type={field.key==='phone'?'tel':'text'} value={contact[field.key]} onChange={e=>setContact(prev=>({...prev,[field.key]:e.target.value}))}/></label>)}</div>
            </div>
            <div className="border-t border-slate-100 pt-6">
              <label className="flex cursor-pointer items-start gap-3"><input type="checkbox" required className="mt-1 h-4 w-4 accent-emerald-700" checked={consentSurvey} onChange={e => changeConsent(e.target.checked)} /><span className="text-sm leading-6 text-slate-600">Confirmo que respondo voluntariamente y autorizo el conteo agregado de mi respuesta y el registro separado de los datos de contacto que decida proporcionar. Al marcar esta casilla, el navegador podrá solicitar ubicación para sugerir mi municipio. *</span></label>
              {locationMessage && <p role="status" className="mt-3 text-sm text-slate-600">{locationMessage}</p>}
              {consentSurvey && !locating && <button type="button" className="mt-3 text-sm font-semibold text-forest underline" onClick={requestLocation}>Solicitar ubicación nuevamente (opcional)</button>}
              {error && <div role="alert" className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
              {!consentSurvey && <p className="mt-3 text-xs text-slate-500">Marcá la casilla para habilitar el envío.</p>}
              <button className="btn-primary mt-7 w-full py-4" type="submit" disabled={!consentSurvey || sending || locating || candidateStatus !== 'ready' || candidates.length === 0}>{sending ? 'Registrando...' : locating ? 'Consultando ubicación...' : 'Enviar respuesta'} <ArrowRight size={18} /></button>
              <div className="mt-4 flex items-center justify-center gap-2 text-xs text-slate-400"><LockKeyhole size={13} /> Solo se guarda el departamento y municipio; no se envían coordenadas GPS.</div>
            </div>
          </form>
        </>}
    </section>
    <p className="mt-5 text-center text-xs leading-5 text-slate-500">Encuesta de opinión voluntaria; no es una votación oficial ni una medición estadísticamente representativa.</p>
  </div>;
}
