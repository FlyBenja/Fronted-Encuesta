import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ArrowRight, CheckCircle2, LockKeyhole, MapPin, Vote } from 'lucide-react';
import { getCandidates, submitSurvey, getNeighborhoods } from '../api/encuestaApi';
import type { Candidate, ContactData, Coordinates, Neighborhood } from '../types';
import { successAlert, errorAlert } from '../utils/alerts';

const emptyContact: ContactData = { firstName: '', lastName: '', address: '', neighborhood: '', phone: '' };
const contactFields: { key: keyof ContactData; label: string; max: number }[] = [
  { key: 'firstName', label: 'Nombre', max: 80 },
  { key: 'lastName', label: 'Apellidos', max: 100 },
  { key: 'address', label: 'Dirección', max: 200 },
  { key: 'neighborhood', label: 'Barrio o colonia', max: 100 },
  { key: 'phone', label: 'Teléfono', max: 18 },
];

export default function Survey() {
  const [neighborhoods,setNeighborhoods]=useState<Neighborhood[]>([]);
  const [catalogStatus,setCatalogStatus]=useState<'loading'|'ready'|'error'>('loading');
  const [selectedNeighborhood,setSelectedNeighborhood]=useState('');
  async function loadNeighborhoods(){setCatalogStatus('loading');try{setNeighborhoods(await getNeighborhoods());setCatalogStatus('ready');}catch{setCatalogStatus('error');}}
  useEffect(()=>{void loadNeighborhoods();},[]);
  const groups=[...new Set(neighborhoods.map(n=>`${n.department} / ${n.municipality}`))];
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [candidateStatus, setCandidateStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [candidateId, setCandidateId] = useState('');
  const [contact, setContact] = useState<ContactData>({ ...emptyContact });
  const [consentSurvey, setConsentSurvey] = useState(false);
  const [coordinates, setCoordinates] = useState<Coordinates | null>(null);
  const [locationMessage, setLocationMessage] = useState('');
  const [locating, setLocating] = useState(false);
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');
  const submitLock = useRef(false);
  const request = useRef(0);

  async function loadCandidates() {
    setCandidateStatus('loading');
    setError('');
    try {
      setCandidates(await getCandidates());
      setCandidateStatus('ready');
    } catch (e) {
      setCandidates([]);
      setCandidateStatus('error');
      setError(e instanceof Error ? e.message : 'No se pudo conectar con la API.');
    }
  }

  useEffect(() => { void loadCandidates(); }, []);
  useEffect(() => { return () => { request.current += 1; }; }, []);

  function clearLocation() {
    request.current += 1;
    setCoordinates(null);
    setLocating(false);
    setLocationMessage('');
  }

  function locate() {
    if (sending) return;
    clearLocation();
    const id = ++request.current;
    if (!window.isSecureContext || !navigator.geolocation) {
      setLocationMessage('La ubicación requiere HTTPS y un navegador compatible.');
      return;
    }
    setLocating(true);
    setLocationMessage('Obteniendo ubicación actual…');
    navigator.geolocation.getCurrentPosition(position => {
      if (id !== request.current) return;
      const { latitude, longitude } = position.coords;
      if (!Number.isFinite(latitude) || !Number.isFinite(longitude) || latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180) {
        setLocationMessage('El dispositivo no devolvió coordenadas válidas.');
        setLocating(false);
        return;
      }
      setCoordinates({ latitude, longitude });
      setLocationMessage('');
      setLocating(false);
    }, err => {
      if (id !== request.current) return;
      setLocating(false);
      setLocationMessage(err.code === 1
        ? 'Permiso de ubicación denegado. Revisá los permisos del navegador y del dispositivo.'
        : err.code === 2
          ? 'No se pudo determinar la ubicación. Activá los servicios de localización.'
          : 'Se agotó el tiempo para obtener la ubicación. Podés reintentar.');
    }, { enableHighAccuracy: true, timeout: 30000, maximumAge: 0 });
  }

  function changeConsent(checked: boolean) {
    setConsentSurvey(checked);
    setError('');
    if (!checked) { clearLocation(); return; }
    const complete = Object.values(contact).every(value => value.trim().length > 0);
    const validPhone = /^\+?[0-9\s-]{8,18}$/.test(contact.phone.trim());
    if (complete && validPhone) locate();
    else clearLocation();
  }

  function changeContact(key: keyof ContactData, value: string) {
    setContact(prev => ({ ...prev, [key]: value }));
    if (consentSurvey) {
      setConsentSurvey(false);
      clearLocation();
      setLocationMessage('');
    }
  }

  function clearContact() {
    setContact({ ...emptyContact });
    setSelectedNeighborhood('');
    setConsentSurvey(false);
    clearLocation();
    setError('');
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitLock.current || locating) return;
    if (!consentSurvey || !candidateId) {
      setError('Elegí una opción y confirmá tu participación.');
      return;
    }

    const trimmedContact = Object.fromEntries(Object.entries(contact).map(([key, value]) => [key, value.trim()])) as ContactData;
    const hasAnyContactInfo = Object.values(trimmedContact).some(value => value.length > 0);
    const hasCompleteContact = Object.values(trimmedContact).every(value => value.length > 0);

    if (hasAnyContactInfo && !hasCompleteContact) {
      const msg = 'Si querés registrar tus datos de contacto, completá todos los campos del bloque de contacto.';
      setError(msg);
      void errorAlert(msg);
      return;
    }
    if (hasCompleteContact && !/^\+?[0-9\s-]{8,18}$/.test(trimmedContact.phone)) {
      const msg = 'Escribí un teléfono válido para guardar los datos de contacto.';
      setError(msg);
      void errorAlert(msg);
      return;
    }
    if (hasCompleteContact && !coordinates) {
      setError('Para registrar el contacto, autorizá la ubicación. Desmarcá y volvé a marcar la casilla para reintentar, o borrá los datos de contacto para participar sin ubicación.');
      return;
    }
    setError('');
    submitLock.current = true;
    setSending(true);
    try {
      await submitSurvey({
        candidateId: Number(candidateId),
        consentSurvey: true,
        ...(hasCompleteContact ? { contact: { ...trimmedContact, ...(selectedNeighborhood && selectedNeighborhood !== "unlisted" ? { neighborhoodId:Number(selectedNeighborhood) } : {}) } } : {}),
        ...(hasCompleteContact && coordinates ? { coordinates, consentLocation: true as const, consentTerritory: true as const } : {}),
      });
      setCandidateId('');
      setContact({ ...emptyContact });
      setSelectedNeighborhood('');
      setConsentSurvey(false);
      clearLocation();
      setDone(true);
      void successAlert('Respuesta registrada', hasCompleteContact ? 'Se guardó tu respuesta y, además, tu contacto de forma separada.' : 'Gracias por participar.');
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Ocurrió un error';
      setError(`${msg} Si se perdió la conexión después del envío, evitá reenviar de inmediato para no duplicar la respuesta.`);
      void errorAlert(msg);
    } finally {
      submitLock.current = false;
      setSending(false);
    }
  }

  function restart() {
    setDone(false);
    setError('');
    void loadCandidates();
    void loadNeighborhoods();
  }

  return <div className="mx-auto max-w-3xl px-4 pb-16 pt-10 sm:px-8">
    <section className="panel overflow-hidden">
      <div className="border-b border-slate-100 px-7 py-8 text-center sm:px-9">
        <div className="flex items-center justify-center gap-2 text-xs font-bold uppercase tracking-wider text-forest"><Vote size={16} /> Formulario de encuesta</div>
        <h1 className="mt-3 text-3xl font-extrabold text-ink">Contanos tu opinión</h1>
        <p className="mt-2 text-sm text-slate-500">Consulta independiente y voluntaria de intención de voto. El contacto es opcional y se guarda por separado.</p>
      </div>
      {done ? <div className="flex min-h-[560px] flex-col items-center justify-center px-8 py-16 text-center">
        <span className="flex h-20 w-20 items-center justify-center rounded-full bg-emerald-100 text-emerald-700"><CheckCircle2 size={42} /></span>
        <h2 className="mt-7 text-3xl font-extrabold text-ink">¡Respuesta registrada!</h2>
        <p className="mt-4 max-w-lg leading-7 text-slate-500">Gracias por participar. Tu selección se incorporó al conteo agregado general y, si completaste tus datos, el contacto se guardó de forma independiente.</p>
        <button onClick={restart} className="btn-primary mt-8">Registrar otra respuesta <ArrowRight size={17} /></button>
      </div> : <>
        <form onSubmit={handleSubmit} className="space-y-8 px-7 py-8 sm:px-9">
          <div>
            <div className="mb-5 flex items-center gap-3"><span className="flex h-9 w-9 items-center justify-center rounded-xl bg-mint text-forest"><Vote size={18} /></span><h3 className="text-base font-extrabold text-ink">Tu preferencia</h3></div>
            <label><span className="field-label">¿Por cuál de las siguientes personas tenés intención de votar? *</span><select className="field" required disabled={sending || candidateStatus !== 'ready'} value={candidateId} onChange={e => setCandidateId(e.target.value)}><option value="">Elegí una opción</option>{candidates.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
            {candidateStatus === 'loading' && <p className="mt-3 text-xs text-slate-500">Conectando con el servidor; el plan gratuito puede tardar al iniciar...</p>}
            {candidateStatus === 'error' && <div className="mt-3 rounded-xl bg-red-50 px-4 py-3 text-xs text-red-700">No se pudo cargar el listado desde la API. <button type="button" className="font-bold underline" onClick={() => void loadCandidates()}>Reintentar</button></div>}
            {candidateStatus === 'ready' && candidates.length === 0 && <p className="mt-3 rounded-xl bg-amber-50 px-4 py-3 text-xs text-amber-800">Todavía no hay opciones disponibles. Un administrador debe agregarlas primero.</p>}
          </div>

          <div className="border-t border-slate-100 pt-6">
            <div className="mb-5 flex items-center gap-3"><span className="flex h-9 w-9 items-center justify-center rounded-xl bg-mint text-forest"><MapPin size={18} /></span><h3 className="text-base font-extrabold text-ink">Registro voluntario de contacto</h3></div>
            <p className="mb-5 text-sm leading-6 text-slate-600">Opcional. Para registrar tus datos de contacto se necesita tu ubicación actual (latitud y longitud). Podés participar en la encuesta sin completar este bloque. La distribución geográfica de contactos se consulta únicamente por zonas agregadas en Administración, sin relacionarla con opciones electorales.</p>
            <div className="grid gap-4 sm:grid-cols-2">{contactFields.map(field => <label key={field.key}><span className="field-label">{field.label}</span>{field.key==='neighborhood' ? <select className="field" value={selectedNeighborhood} disabled={sending||catalogStatus==='loading'} onChange={e=>{const value=e.target.value;setSelectedNeighborhood(value);changeContact('neighborhood',value==='unlisted'?'Sin barrio registrado':neighborhoods.find(n=>String(n.id)===value)?.name||'');}}><option value="">Seleccioná tu barrio o colonia</option>{groups.map(group=><optgroup key={group} label={group}>{neighborhoods.filter(n=>`${n.department} / ${n.municipality}`===group).map(n=><option key={n.id} value={n.id}>{n.name}</option>)}</optgroup>)}<option value="unlisted">Mi barrio no está en el listado</option></select> : <input className="field" maxLength={field.max} type={field.key === 'phone' ? 'tel' : 'text'} value={contact[field.key]} disabled={sending} onChange={e => changeContact(field.key, e.target.value)} />}</label>)}</div>

            {catalogStatus==='error'&&<p className="mt-3 text-xs text-slate-500">No se pudo cargar el catálogo. <button type="button" className="underline font-semibold" onClick={()=>void loadNeighborhoods()}>Reintentar</button></p>}
            {catalogStatus==='ready'&&neighborhoods.length===0&&<p className="mt-3 text-xs text-slate-500">Todavía no hay barrios registrados. Podés elegir que tu barrio no está en el listado.</p>}
            {Object.values(contact).some(value => value.trim()) && (!Object.values(contact).every(value => value.trim()) || !/^\+?[0-9\s-]{8,18}$/.test(contact.phone.trim())) && <p className="mt-4 text-xs text-slate-500">Completá todos los campos de contacto con un teléfono válido, o borrá el bloque para continuar solo con la encuesta.</p>}
            {Object.values(contact).some(value => value.trim()) && <button type="button" disabled={sending} onClick={clearContact} className="mt-4 text-xs font-semibold text-forest underline">Borrar datos de contacto y continuar solo con la encuesta</button>}
            {locationMessage && <p role="status" className="mt-4 text-sm text-slate-600">{locationMessage}{!locating && ' Desmarcá y volvé a marcar el consentimiento para reintentar.'}</p>}
          </div>

          <div className="border-t border-slate-100 pt-6">
            <label className="flex cursor-pointer items-start gap-3"><input type="checkbox" required className="mt-1 h-4 w-4 accent-emerald-700" checked={consentSurvey} disabled={sending} onChange={e => changeConsent(e.target.checked)} /><span className="text-sm leading-6 text-slate-600">Confirmo que respondo voluntariamente y autorizo el conteo agregado de mi respuesta. Si completé mis datos de contacto, autorizo la obtención automática y el almacenamiento de mi ubicación actual (latitud y longitud) junto con esos datos, y el conteo general por municipio sin distinguir candidatos. El registro de contacto es opcional. *</span></label>
            {error && <div role="alert" className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
            {!consentSurvey && <p className="mt-3 text-xs text-slate-500">Marcá la casilla para habilitar el envío.</p>}
            <button className="btn-primary mt-7 w-full py-4" type="submit" disabled={!consentSurvey || sending || locating || candidateStatus !== 'ready' || candidates.length === 0 || (Object.values(contact).some(value => value.trim()) && !coordinates)}>{sending ? 'Registrando…' : 'Enviar respuesta'} <ArrowRight size={18} /></button>
            <div className="mt-4 flex items-center justify-center gap-2 text-center text-xs text-slate-400"><LockKeyhole size={13} /> El envío contiene la selección y, si los proporcionás, los datos de contacto y coordenadas. En la base de datos se guardan en tablas separadas.</div>
          </div>
        </form>
      </>}
    </section>
    <p className="mt-5 text-center text-xs leading-5 text-slate-500">Encuesta de opinión voluntaria; no es una votación oficial ni una medición estadísticamente representativa.</p>
  </div>;
}
