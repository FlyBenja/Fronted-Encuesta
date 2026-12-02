import { useEffect, useRef, useState, type FormEvent } from 'react';
import { MapPin, LockKeyhole, ArrowRight, X } from 'lucide-react';
import { submitContact } from '../api/encuestaApi';
import { successAlert, errorAlert } from '../utils/alerts';
import type { ContactData, Coordinates } from '../types';
const empty: ContactData = {firstName:'',lastName:'',address:'',neighborhood:'',phone:''};
const fields: {key:keyof ContactData; label:string; max:number}[] = [{key:'firstName',label:'Nombre',max:80},{key:'lastName',label:'Apellidos',max:100},{key:'address',label:'Dirección',max:200},{key:'neighborhood',label:'Barrio o colonia',max:100},{key:'phone',label:'Teléfono',max:18}];
export default function Contact() {
  const [contact,setContact] = useState<ContactData>({...empty});
  const [consent,setConsent] = useState(false);
  const [locationConsent,setLocationConsent] = useState(false);
  const [coordinates,setCoordinates] = useState<Coordinates|null>(null);
  const [accuracy,setAccuracy] = useState<number|null>(null);
  const [message,setMessage] = useState('');
  const [locating,setLocating] = useState(false);
  const [busy,setBusy] = useState(false);
  const request = useRef(0); const submitLock = useRef(false);
  useEffect(() => { return () => { request.current += 1; }; }, []);
  function clearLocation(){request.current++;setCoordinates(null);setAccuracy(null);setLocating(false);setMessage('');}
  function locate(){
    if(!locationConsent || busy) return;
    clearLocation(); const id=++request.current;
    if(!window.isSecureContext || !navigator.geolocation){setMessage('La ubicación requiere HTTPS y un navegador compatible.');return;}
    setLocating(true);setMessage('Obteniendo ubicación actual…');
    navigator.geolocation.getCurrentPosition(position=>{
      if(id!==request.current)return;
      const {latitude,longitude,accuracy}=position.coords;
      if(!Number.isFinite(latitude)||!Number.isFinite(longitude)||latitude < -90||latitude > 90||longitude < -180||longitude > 180){setMessage('El dispositivo no devolvió coordenadas válidas.');setLocating(false);return;}
      setCoordinates({latitude,longitude});setAccuracy(accuracy);setMessage('Ubicación obtenida. Revisá las coordenadas antes de guardar.');setLocating(false);
    },err=>{
      if(id!==request.current)return;setLocating(false);
      setMessage(err.code===1?'Permiso de ubicación denegado. Revisá los permisos del navegador y del dispositivo.':err.code===2?'No se pudo determinar la ubicación. Activá los servicios de localización.':'Se agotó el tiempo para obtener la ubicación. Podés reintentar.');
    },{enableHighAccuracy:true,timeout:30000,maximumAge:0});
  }
  async function send(e:FormEvent<HTMLFormElement>){
    e.preventDefault();if(!consent||submitLock.current||locating)return;
    if(!Object.values(contact).every(v=>v.trim())||!/^\+?[0-9\s-]{8,18}$/.test(contact.phone.trim())){void errorAlert('Completá los campos y escribí un teléfono válido.');return;}
    if(locationConsent&&!coordinates){setMessage('Obtené la ubicación o desmarcá la autorización de coordenadas para continuar sin ella.');return;}
    submitLock.current=true;setBusy(true);
    try {await submitContact({contact,consentContact:true,...(locationConsent&&coordinates?{coordinates,consentLocation:true}:{})});setContact({...empty});setConsent(false);setLocationConsent(false);clearLocation();void successAlert('Contacto registrado','Tus datos se guardaron de forma independiente.');}
    catch(e){void errorAlert(e instanceof Error?e.message:'No se pudo guardar el contacto.');}
    finally {submitLock.current=false;setBusy(false);}
  }
  return <div className="mx-auto max-w-3xl px-4 pb-16 pt-10 sm:px-8"><section className="panel p-7 sm:p-9">
    <h1 className="text-2xl font-extrabold text-ink">Registro voluntario de contacto</h1>
    <p className="my-4 text-sm leading-6 text-slate-600">Formulario independiente y opcional. No solicita tu preferencia electoral ni es necesario completarlo para participar en la encuesta. Podés decidir si compartís tu ubicación.</p>
    <form onSubmit={send} className="space-y-6"><fieldset disabled={busy} className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2">{fields.map(field=><label key={field.key}><span className="field-label">{field.label}</span><input className="field" required maxLength={field.max} type={field.key==='phone'?'tel':'text'} value={contact[field.key]} onChange={e=>setContact(prev=>({...prev,[field.key]:e.target.value}))}/></label>)}</div>
      <div className="space-y-3 border-t border-slate-100 pt-5">
        <label className="flex items-start gap-3 text-sm text-slate-600"><input type="checkbox" className="mt-1 accent-emerald-700" checked={locationConsent} onChange={e=>{setLocationConsent(e.target.checked);if(!e.target.checked)clearLocation();}}/><span>Autorizo voluntariamente guardar mi ubicación actual (latitud y longitud) junto con mis datos de contacto. Puedo continuar sin compartirla.</span></label>
        <div><span className="field-label">Coordenadas (opcional)</span><input className="field font-mono text-sm" readOnly aria-label="Coordenadas" value={coordinates?`${coordinates.latitude}, ${coordinates.longitude}`:''} placeholder="Latitud, longitud"/></div>
        <div className="flex flex-wrap gap-2"><button type="button" className="btn-secondary flex-1" disabled={!locationConsent||locating||busy} onClick={locate}><MapPin size={17}/>{locating?'Obteniendo…':coordinates?'Actualizar ubicación':'Obtener mi ubicación actual'}</button>{coordinates&&<button type="button" className="btn-secondary" onClick={()=>{setLocationConsent(false);clearLocation();}}><X size={16}/> Quitar ubicación</button>}</div>
        {message&&<p role="status" className="text-sm text-slate-600">{message}</p>}
        {accuracy!==null&&<p className="text-xs text-slate-500">Precisión estimada por el dispositivo: ±{Math.round(accuracy)} m. Puede variar.</p>}
      </div>
      <label className="flex items-start gap-3 border-t border-slate-100 pt-5 text-sm leading-6 text-slate-600"><input type="checkbox" required checked={consent} onChange={e=>setConsent(e.target.checked)} className="mt-1 accent-emerald-700"/><span>Autorizo el registro voluntario de mis datos de contacto. Entiendo que no se vinculan a una opción electoral.</span></label>
      <button className="btn-primary w-full py-4" disabled={!consent||busy||locating||(locationConsent&&!coordinates)}>{busy?'Guardando…':'Guardar contacto'} <ArrowRight size={17}/></button>
    </fieldset></form>
    <p className="mt-5 flex items-center justify-center gap-2 text-xs text-slate-500"><LockKeyhole size={14}/> La ubicación no se envía a la encuesta ni se muestra en reportes electorales.</p>
  </section></div>;
}
