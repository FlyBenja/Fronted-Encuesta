import { useMemo, useState, type FormEvent } from 'react';
import { submitContact } from '../api/encuestaApi';
import { DEPARTMENTS, municipalityOptions, type GeoData } from '../utils/geo';
import { successAlert, errorAlert } from '../utils/alerts';
import type { ContactData } from '../types';
const empty = {firstName:'',lastName:'',address:'',neighborhood:'',phone:''};
export default function Contact({geo}: {geo: GeoData | null}) {
  const [contact,setContact] = useState<ContactData>(empty);
  const [department,setDepartment] = useState(''); const [municipality,setMunicipality] = useState('');
  const [consent,setConsent] = useState(false); const [busy,setBusy] = useState(false);
  const municipalities = useMemo(()=>municipalityOptions(geo,department),[geo,department]);
  const fields: {key:keyof ContactData; label:string; max:number}[] = [{key:'firstName',label:'Nombre',max:80},{key:'lastName',label:'Apellidos',max:100},{key:'address',label:'Dirección',max:200},{key:'neighborhood',label:'Barrio o colonia',max:100},{key:'phone',label:'Teléfono',max:18}];
  async function send(e:FormEvent) { e.preventDefault(); if(!consent || busy) return; setBusy(true);
    try { await submitContact({department,municipality:municipality.trim(),consentContact:true,contact}); setContact({...empty}); setDepartment(''); setMunicipality(''); setConsent(false); void successAlert('Contacto registrado','Tu información se guardó sin asociarla con una respuesta electoral.'); }
    catch(e){ void errorAlert(e instanceof Error ? e.message : 'No se pudo guardar'); } finally {setBusy(false);}
  }
  return <section className="panel mx-auto my-12 max-w-2xl p-8"><h1 className="text-2xl font-extrabold text-ink">Registro voluntario de contacto</h1><p className="my-4 text-sm text-slate-600">Este formulario es independiente de la encuesta. No solicita tu preferencia política ni es necesario para participar.</p><form onSubmit={send} className="space-y-5"><div className="grid gap-4 sm:grid-cols-2">{fields.map(field=><label key={field.key}><span className="field-label">{field.label}</span><input className="field" required maxLength={field.max} type={field.key==='phone'?'tel':'text'} value={contact[field.key]} onChange={e=>setContact(prev=>({...prev,[field.key]:e.target.value}))}/></label>)}<label><span className="field-label">Departamento</span><select className="field" required value={department} onChange={e=>{setDepartment(e.target.value);setMunicipality('');}}><option value="">Seleccioná uno</option>{DEPARTMENTS.map(d=><option key={d}>{d}</option>)}</select></label><label><span className="field-label">Municipio</span>{municipalities.length?<select className="field" required value={municipality} onChange={e=>setMunicipality(e.target.value)}><option value="">Seleccioná uno</option>{municipalities.map(m=><option key={m}>{m}</option>)}</select>:<input className="field" required disabled={!department} maxLength={100} value={municipality} onChange={e=>setMunicipality(e.target.value)}/>}</label></div><label className="flex gap-3 text-sm"><input type="checkbox" required checked={consent} onChange={e=>setConsent(e.target.checked)}/>Autorizo el registro voluntario de mis datos de contacto, sin vincularlos a una respuesta electoral.</label><button className="btn-primary w-full" disabled={busy}>{busy?'Guardando...':'Guardar contacto'}</button></form></section>;
}
