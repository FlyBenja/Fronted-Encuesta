import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ArrowRight, CheckCircle2, LockKeyhole, MapPin, Vote, X } from 'lucide-react';
import { getCandidates, submitSurvey } from '../api/encuestaApi';
import type { Candidate, ContactData, Coordinates } from '../types';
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
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [candidateStatus, setCandidateStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [candidateId, setCandidateId] = useState('');
  const [contact, setContact] = useState<ContactData>({ ...emptyContact });
  const [consentSurvey, setConsentSurvey] = useState(false);
  const [locationConsent, setLocationConsent] = useState(false);
  const [coordinates, setCoordinates] = useState<Coordinates | null>(null);
  const [accuracy, setAccuracy] = useState<number | null>(null);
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
    setAccuracy(null);
    setLocating(false);
    setLocationMessage('');
  }

  function locate() {
    if (!locationConsent || sending) return;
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
      const { latitude, longitude, accuracy } = position.coords;
      if (!Number.isFinite(latitude) || !Number.isFinite(longitude) || latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180) {
        setLocationMessage('El dispositivo no devolvió coordenadas válidas.');
        setLocating(false);
        return;
      }
      setCoordinates({ latitude, longitude });
      setAccuracy(accuracy);
      setLocationMessage('Ubicación obtenida. Revisá las coordenadas antes de enviar.');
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

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitLock.current) return;
    if (!consentSurvey || !candidateId) {
      setError('Elegí una opción y confirmá tu participación.');
      return;
    }

    const trimmedContact = Object.fromEntries(Object.entries(contact).map(([key, value]) => [key, value.trim()])) as ContactData;
    const hasAnyContactInfo = Object.values(trimmedContact).some(value => value.length > 0) || locationConsent || coordinates !== null;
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
    if (locationConsent && !coordinates) {
      const msg = 'Obtené la ubicación actual o desmarcá la autorización de coordenadas para continuar sin ella.';
      setError(msg);
      setLocationMessage(msg);
      return;
    }

    setError('');
    submitLock.current = true;
    setSending(true);
    try {
      await submitSurvey({
        candidateId: Number(candidateId),
        consentSurvey: true,
        ...(hasCompleteContact ? { contact: trimmedContact } : {}),
        ...(locationConsent && coordinates ? { coordinates, consentLocation: true as const } : {}),
      });
      setCandidateId('');
      setContact({ ...emptyContact });
      setConsentSurvey(false);
      setLocationConsent(false);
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
            <label><span className="field-label">¿Por cuál de las siguientes personas tenés intención de votar? *</span><select className="field" required disabled={candidateStatus !== 'ready'} value={candidateId} onChange={e => setCandidateId(e.target.value)}><option value="">Elegí una opción</option>{candidates.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
            {candidateStatus === 'loading' && <p className="mt-3 text-xs text-slate-500">Conectando con el servidor; el plan gratuito puede tardar al iniciar...</p>}
            {candidateStatus === 'error' && <div className="mt-3 rounded-xl bg-red-50 px-4 py-3 text-xs text-red-700">No se pudo cargar el listado desde la API. <button type="button" className="font-bold underline" onClick={() => void loadCandidates()}>Reintentar</button></div>}
            {candidateStatus === 'ready' && candidates.length === 0 && <p className="mt-3 rounded-xl bg-amber-50 px-4 py-3 text-xs text-amber-800">Todavía no hay opciones disponibles. Un administrador debe agregarlas primero.</p>}
          </div>

          <div className="border-t border-slate-100 pt-6">
            <div className="mb-5 flex items-center gap-3"><span className="flex h-9 w-9 items-center justify-center rounded-xl bg-mint text-forest"><MapPin size={18} /></span><h3 className="text-base font-extrabold text-ink">Registro voluntario de contacto</h3></div>
            <p className="mb-5 text-sm leading-6 text-slate-600">Opcional. Si completás este bloque, tus datos y coordenadas se guardarán por separado de la encuesta.</p>
            <div className="grid gap-4 sm:grid-cols-2">{contactFields.map(field => <label key={field.key}><span className="field-label">{field.label}</span><input className="field" maxLength={field.max} type={field.key === 'phone' ? 'tel' : 'text'} value={contact[field.key]} onChange={e => setContact(prev => ({ ...prev, [field.key]: e.target.value }))} /></label>)}</div>

            <div className="mt-6 space-y-3 border-t border-slate-100 pt-5">
              <label className="flex items-start gap-3 text-sm text-slate-600"><input type="checkbox" className="mt-1 accent-emerald-700" checked={locationConsent} onChange={e => { setLocationConsent(e.target.checked); if (!e.target.checked) clearLocation(); }} /><span>Quiero compartir mi ubicación actual (latitud y longitud) junto con mis datos de contacto. También podés enviar la encuesta sin coordenadas.</span></label>
              <div><span className="field-label">Coordenadas (opcional)</span><input className="field font-mono text-sm" readOnly aria-label="Coordenadas" value={coordinates ? `${coordinates.latitude}, ${coordinates.longitude}` : ''} placeholder="Latitud, longitud" /></div>
              <div className="flex flex-wrap gap-2"><button type="button" className="btn-secondary flex-1" disabled={!locationConsent || locating || sending} onClick={locate}><MapPin size={17} />{locating ? 'Obteniendo…' : coordinates ? 'Actualizar ubicación' : 'Obtener mi ubicación actual'}</button>{coordinates && <button type="button" className="btn-secondary" onClick={() => { setLocationConsent(false); clearLocation(); }}><X size={16} /> Quitar ubicación</button>}</div>
              {locationMessage && <p role="status" className="text-sm text-slate-600">{locationMessage}</p>}
              {accuracy !== null && <p className="text-xs text-slate-500">Precisión estimada por el dispositivo: ±{Math.round(accuracy)} m. Puede variar.</p>}
            </div>
          </div>

          <div className="border-t border-slate-100 pt-6">
            <label className="flex cursor-pointer items-start gap-3"><input type="checkbox" required className="mt-1 h-4 w-4 accent-emerald-700" checked={consentSurvey} onChange={e => setConsentSurvey(e.target.checked)} /><span className="text-sm leading-6 text-slate-600">Confirmo que respondo voluntariamente y autorizo el conteo agregado de mi respuesta. Si completé datos de contacto o compartí ubicación, autorizo su almacenamiento separado. *</span></label>
            {error && <div role="alert" className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
            {!consentSurvey && <p className="mt-3 text-xs text-slate-500">Marcá la casilla para habilitar el envío.</p>}
            <button className="btn-primary mt-7 w-full py-4" type="submit" disabled={!consentSurvey || sending || locating || candidateStatus !== 'ready' || candidates.length === 0}>{sending ? 'Registrando…' : 'Enviar respuesta'} <ArrowRight size={18} /></button>
            <div className="mt-4 flex items-center justify-center gap-2 text-center text-xs text-slate-400"><LockKeyhole size={13} /> La preferencia electoral se guarda solo como conteo agregado. Los datos de contacto y coordenadas, si los compartís, se almacenan por separado.</div>
          </div>
        </form>
      </>}
    </section>
    <p className="mt-5 text-center text-xs leading-5 text-slate-500">Encuesta de opinión voluntaria; no es una votación oficial ni una medición estadísticamente representativa.</p>
  </div>;
}
