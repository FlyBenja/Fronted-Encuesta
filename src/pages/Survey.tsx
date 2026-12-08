import {useEffect,useRef,useState,type FormEvent} from 'react';
import {ArrowRight,CheckCircle2,MapPin,Users,Vote} from 'lucide-react';
import {getCandidates,submitSurvey,submitContact} from '../api/encuestaApi';
import TerritorySelect,{emptyTerritory,territoryPayload} from '../components/TerritorySelect';
import type {Candidate,ContactData,TerritorySelection} from '../types';

const emptyContact:ContactData={firstName:'',lastName:'',phone:''};
const fields:{key:keyof ContactData;label:string;max:number;autoComplete:string}[]=[
 {key:'firstName',label:'Nombre',max:80,autoComplete:'given-name'},
 {key:'lastName',label:'Apellidos',max:100,autoComplete:'family-name'},
 {key:'phone',label:'Teléfono',max:18,autoComplete:'tel'},
];
export default function Survey(){
 const [candidates,setCandidates]=useState<Candidate[]>([]);
 const [status,setStatus]=useState<'loading'|'ready'|'error'>('loading');
 const [candidateId,setCandidateId]=useState('');
 const [territory,setTerritory]=useState<TerritorySelection>({...emptyTerritory});
 const [contact,setContact]=useState<ContactData>({...emptyContact});
 const [consent,setConsent]=useState(false);
 const [sending,setSending]=useState(false);
 const [done,setDone]=useState(false);
 const [contactResult,setContactResult]=useState<'none'|'saved'|'uncertain'>('none');
 const [error,setError]=useState('');
 const lock=useRef(false);
 const wantsContact=Object.values(contact).some(v=>v.trim()!=='');
 async function load(){setStatus('loading');try{setCandidates(await getCandidates());setStatus('ready');}catch{setCandidates([]);setStatus('error');}}
 useEffect(()=>{void load();},[]);
 async function submit(e:FormEvent<HTMLFormElement>){
  e.preventDefault();
  if(lock.current||!candidateId||!territory.department||!territory.municipality||!consent||status!=='ready')return;
  const clean={firstName:contact.firstName.trim(),lastName:contact.lastName.trim(),phone:contact.phone.trim()};
  if(wantsContact&&(!clean.firstName||!clean.lastName||!/^\+?[0-9\s-]{8,18}$/.test(clean.phone))){setError('Para registrar el contacto, ingresá nombre, apellidos y un teléfono válido.');return;}
  const selectedTerritory=territoryPayload(territory);
  lock.current=true;setSending(true);setError('');
  try{
   // No enviar datos personales al endpoint electoral ni candidato al endpoint de contacto.
   await submitSurvey({candidateId:Number(candidateId),consentSurvey:true,territory:selectedTerritory});
   setCandidateId('');
   setContactResult('none');
   if(wantsContact){
    try{await submitContact({consentContact:true,contact:{...clean,territory:selectedTerritory}});setContactResult('saved');}
    catch{setContactResult('uncertain');}
   }
   // La encuesta ya se guardó. No ofrecer un reenvío automático si falla el contacto.
   setContact({...emptyContact});setTerritory({...emptyTerritory});setConsent(false);setDone(true);
  }catch(e){setError((e instanceof Error?e.message:'No se pudo registrar la respuesta.')+' Si se perdió la conexión después de enviar, evitá reenviar de inmediato para no duplicarla.');}
  finally{lock.current=false;setSending(false);}
 }
 return <div className="mx-auto max-w-3xl px-4 pb-16 pt-10 sm:px-8">
  <section className="panel overflow-hidden">
   <div className="border-b border-slate-100 px-7 py-8 text-center sm:px-9"><div className="flex items-center justify-center gap-2 text-xs font-bold uppercase tracking-wider text-forest"><Vote size={16}/> Formulario de encuesta</div><h1 className="mt-3 text-3xl font-extrabold text-ink">Contanos tu opinión</h1><p className="mt-2 text-sm text-slate-500">Consulta independiente y voluntaria de intención de voto.</p></div>
   {done?<div className="flex flex-col items-center px-8 py-16 text-center">
    <CheckCircle2 size={64} className="text-forest"/><h2 className="mt-5 text-2xl font-extrabold">¡Respuesta registrada!</h2><p className="mt-3 text-sm text-slate-500">Gracias por participar.</p>
    {contactResult==='saved'&&<p className="mt-3 text-sm text-slate-600">También se guardó tu registro voluntario de contacto en una tabla independiente.</p>}
    {contactResult==='uncertain'&&<p role="alert" className="mt-4 rounded-xl bg-amber-50 p-4 text-sm text-amber-900">La encuesta ya fue registrada, pero no se pudo confirmar el guardado del contacto. No vuelvas a enviar la misma encuesta.</p>}
    <button className="btn-primary mt-7" onClick={()=>{setDone(false);setContactResult('none');setError('');void load();}}>Registrar otra respuesta <ArrowRight size={17}/></button>
   </div>:<form className="space-y-7 px-7 py-8 sm:px-9" onSubmit={submit}>
    <div><h3 className="mb-4 flex items-center gap-2 font-extrabold"><Vote size={18} className="text-forest"/> Tu preferencia</h3><label><span className="field-label">¿Por cuál de las siguientes personas tenés intención de votar? *</span><select required className="field" disabled={sending||status!=='ready'} value={candidateId} onChange={e=>setCandidateId(e.target.value)}><option value="">Elegí una opción</option>{candidates.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label>{status==='loading'&&<p className="mt-2 text-xs text-slate-500">Cargando opciones…</p>}{status==='error'&&<p className="mt-2 text-sm text-red-700">No se pudieron cargar las opciones. <button type="button" className="underline" onClick={()=>void load()}>Reintentar</button></p>}{status==='ready'&&!candidates.length&&<p className="mt-2 rounded-xl bg-amber-50 p-3 text-sm text-amber-800">Todavía no hay opciones disponibles.</p>}</div>
    <div className="border-t border-slate-100 pt-6"><h3 className="mb-3 flex items-center gap-2 font-extrabold"><MapPin size={18} className="text-forest"/> Ubicación declarada</h3><p className="mb-4 text-sm text-slate-500">Seleccioná tu departamento, municipio y, si está disponible, barrio o colonia. Se usan para conteos generales separados de las opciones electorales y para el contacto si decidís registrarlo. No se solicita GPS ni domicilio.</p><TerritorySelect value={territory} onChange={setTerritory} disabled={sending}/></div>
    <fieldset disabled={sending} className="min-w-0 border-t border-slate-100 pt-6" aria-describedby="contact-info">
     <h3 className="mb-3 flex items-center gap-2 font-extrabold"><Users size={18} className="text-forest"/> Registro voluntario de contacto</h3>
     <p id="contact-info" className="mb-4 text-sm leading-6 text-slate-600">Opcional. Si decidís completar estos tres campos y enviar el formulario, autorizás guardar tu nombre, apellidos, teléfono y ubicación declarada en el registro de contactos. Los datos se envían por separado del conteo electoral. Podés participar dejando los tres campos vacíos. El asterisco indica los campos necesarios únicamente si registrás un contacto.</p>
     <div className="grid gap-4 sm:grid-cols-2">{fields.map(f=><label key={f.key}><span className="field-label">{f.label} *</span><input required={wantsContact} className="field" type={f.key==='phone'?'tel':'text'} autoComplete={f.autoComplete} maxLength={f.max} value={contact[f.key]} onChange={e=>setContact(p=>({...p,[f.key]:e.target.value}))}/></label>)}</div>
    </fieldset>
    <div className="border-t border-slate-100 pt-6"><label className="flex items-start gap-3 text-sm leading-6 text-slate-600"><input type="checkbox" required checked={consent} disabled={sending} onChange={e=>setConsent(e.target.checked)} className="mt-1 accent-emerald-700"/><span>Confirmo que respondo voluntariamente y autorizo el conteo agregado de mi respuesta.</span></label>{error&&<p role="alert" className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}<button type="submit" className="btn-primary mt-6 w-full py-4" disabled={sending||!consent||!candidateId||!territory.department||!territory.municipality||status!=='ready'}>{sending?'Registrando…':'Enviar respuesta'} <ArrowRight size={18}/></button></div>
   </form>}
  </section><p className="mt-5 text-center text-xs text-slate-500">Encuesta voluntaria; no es una votación oficial ni una medición estadísticamente representativa.</p>
 </div>;
}
