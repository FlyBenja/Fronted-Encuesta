import { useEffect, useMemo, useRef, useState } from 'react';
import { Map as LibreMap, Marker, Popup, NavigationControl, type GeoJSONSource } from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import L from 'leaflet';
import type { FeatureCollection, Geometry } from 'geojson';
import { departmentOf, municipalityOf, normalize, type AreaFeature, type GeoData } from '../utils/geo';
import type { AreaCount, CandidateAreaCount, Candidate } from '../types';
import { candidateColor } from '../utils/candidateColor';

type Dot = { key: string; color: string; label: string; total: number };
// Los círculos son pictogramas de cantidad, no posiciones geográficas de personas.
function dotElement(dots: Dot[]) {
  const element = document.createElement('div');
  element.style.cssText = 'display:flex;flex-direction:column;gap:4px;padding:4px;background:rgba(255,255,255,.94);border:1px solid #cbd5e1;border-radius:9px;box-shadow:0 2px 6px #33415533;box-sizing:border-box';
  let height = 10;
  for (const dot of dots) {
    const count = Math.min(20, Math.max(0, Math.floor(dot.total)));
    const group = document.createElement('div');
    group.style.cssText = 'display:flex;align-items:center;gap:5px';
    const symbols = document.createElement('div');
    symbols.style.cssText = 'display:grid;grid-template-columns:repeat(5,12px);gap:3px;width:72px;flex:none';
    for (let i = 0; i < count; i++) {
      const span = document.createElement('span');
      span.style.cssText = `width:12px;height:12px;box-sizing:border-box;border:1px solid white;border-radius:50%;box-shadow:0 0 0 1px #334155;background:${dot.color}`;
      symbols.appendChild(span);
    }
    const total = document.createElement('span');
    total.style.cssText = 'font:700 11px/1.2 sans-serif;color:#0f172a;white-space:nowrap';
    total.textContent = (dot.total > 20 ? '×' : '') + dot.total.toLocaleString('es-GT');
    group.title = `${dot.label}: ${dot.total} respuestas agregadas`;
    group.append(symbols, total);
    element.appendChild(group);
    height += Math.max(14, Math.ceil(count / 5) * 15 - 3) + 4;
  }
  height -= 4;
  const width = 140;
  return {element, width, height};
}
interface MapProps {
  geo: GeoData | null;
  geoError: string;
  department: string;
  municipality: string;
  points: AreaCount[];
  candidatePoints: CandidateAreaCount[];
  candidates: Candidate[];
  onDepartment: (department: string) => void;
  onMunicipality: (department: string, municipality: string) => void;
}
const STYLE = 'https://tiles.openfreemap.org/styles/liberty';
const centerOfFeature = (feature: AreaFeature) => L.geoJSON(feature).getBounds().getCenter();
const boundsOf = (features: AreaFeature[]) => L.geoJSON({type:'FeatureCollection', features} as FeatureCollection<Geometry>).getBounds();

export default function GuatemalaMap(props: MapProps) {
  const {geo, geoError, department, municipality, points, candidatePoints, candidates} = props;
  const host = useRef<HTMLDivElement>(null);
  const latest = useRef(props);
  latest.current = props;
  const [map, setMap] = useState<LibreMap | null>(null);
  const [error, setError] = useState('');
  const borders = useMemo(() => !geo ? [] : !department ? geo.departmentFeatures : geo.municipalityFeatures.filter(f=>normalize(departmentOf(f))===normalize(department)), [geo,department]);
  const focus = useMemo(() => {
    if (!geo) return [];
    if (department && municipality) {
      const found = borders.filter(f=>normalize(municipalityOf(f))===normalize(municipality));
      if (found.length) return found;
    }
    return department ? geo.departmentFeatures.filter(f=>normalize(departmentOf(f))===normalize(department)) : geo.departmentFeatures;
  },[geo,department,municipality,borders]);
  useEffect(() => {
    if (!host.current) return;
    let instance: LibreMap;
    let alive = true;
    try {
      instance = new LibreMap({container:host.current,style:STYLE,center:[-90.4,15.35],zoom:6,minZoom:5,maxZoom:17,scrollZoom:false});
    } catch { setError('El navegador no puede iniciar el mapa detallado. Revisá la compatibilidad WebGL.'); return; }
    instance.addControl(new NavigationControl(),'top-left');
    const timer = window.setTimeout(()=>{if(alive) setError('No se pudo cargar el mapa detallado. Revisá la conexión y recargá.');},25000);
    const resize = new ResizeObserver(()=>instance.resize());
    resize.observe(host.current);
    instance.once('load',()=>{
      if(!alive) return;
      window.clearTimeout(timer);
      setError('');
      instance.addSource('survey-boundaries',{type:'geojson',data:{type:'FeatureCollection',features:[]},attribution:'Límites: <a href="https://github.com/minfin-bi/mapas">MINFIN BI</a>'});
      instance.addLayer({id:'survey-fill',type:'fill',source:'survey-boundaries',paint:{'fill-color':['case',['==',['get','selected'],true],'#10b981','#8ccfb8'],'fill-opacity':['case',['==',['get','selected'],true],0.15,0.035]}});
      instance.addLayer({id:'survey-border',type:'line',source:'survey-boundaries',paint:{'line-color':'#15745b','line-width':['case',['==',['get','selected'],true],2.5,1]}});
      instance.on('click','survey-fill',e=>{
        const area=e.features?.[0]?.properties;
        if(!area) return;
        const d=String(area.department||'');const m=String(area.municipality||'');
        if(latest.current.department && d && m) latest.current.onMunicipality(d,m);
        else if(d) latest.current.onDepartment(d);
      });
      instance.on('mouseenter','survey-fill',()=>{instance.getCanvas().style.cursor='pointer';});
      instance.on('mouseleave','survey-fill',()=>{instance.getCanvas().style.cursor='';});
      setMap(instance);
    });
    return ()=>{alive=false;window.clearTimeout(timer);resize.disconnect();instance.remove();};
  },[]);
  useEffect(()=>{
    if(!map) return;
    const collection: FeatureCollection<Geometry> = {type:'FeatureCollection',features:borders.map(f=>({...f,properties:{department:departmentOf(f),municipality:municipalityOf(f),selected:!!department&&!!municipality&&normalize(municipalityOf(f))===normalize(municipality)}}))};
    (map.getSource('survey-boundaries') as GeoJSONSource).setData(collection);
    if(focus.length){const b=boundsOf(focus);if(b.isValid())map.fitBounds([[b.getWest(),b.getSouth()],[b.getEast(),b.getNorth()]],{padding:28,duration:350,maxZoom:municipality?13:department?10:7});}
  },[map,borders,focus,department,municipality]);
  useEffect(()=>{
    if(!map||!geo)return;
    const markers: Marker[]=[];
    const sameArea=(a:AreaCount,b:AreaCount)=>normalize(a.department)===normalize(b.department)&&normalize(a.municipality)===normalize(b.municipality);
    for(const p of points.filter(p=>p.total>=5)){
      const shape=geo.municipalityFeatures.find(f=>normalize(departmentOf(f))===normalize(p.department)&&normalize(municipalityOf(f))===normalize(p.municipality));
      if(!shape)continue;
      const dots:Dot[]=candidatePoints.filter(c=>c.total>=5&&sameArea(c,p)).map(c=>({key:String(c.candidateId),color:candidateColor(c.candidateId),label:candidates.find(v=>v.id===c.candidateId)?.name??'Opción',total:c.total}));
      if(!dots.length)dots.push({key:'aggregate',color:'#64748b',label:'Total municipal sin desglose visible',total:p.total});
      const center=centerOfFeature(shape);
      const {element}=dotElement(dots);
      const text=document.createElement('div');const title=document.createElement('strong');title.textContent=`${p.municipality}, ${p.department}`;text.append(title);
      for(const dot of dots){const line=document.createElement('p');line.textContent=`${dot.label}: ${dot.total} respuestas`;text.append(line);}
      const note=document.createElement('small');note.textContent='Conteos municipales, no ubicaciones individuales.';text.append(note);
      markers.push(new Marker({element,anchor:'center'}).setLngLat([center.lng,center.lat]).setPopup(new Popup({offset:16}).setDOMContent(text)).addTo(map));
    }
    return ()=>markers.forEach(m=>m.remove());
  },[map,geo,points,candidatePoints,candidates]);
  return <div className="relative h-full min-h-[430px]"><div ref={host} className="h-full w-full" aria-label="Mapa detallado de Guatemala con conteos municipales"/>{(!map || geoError || error) && <div className="pointer-events-none absolute left-3 right-3 top-3 z-10 rounded-lg bg-white/95 p-3 text-xs text-slate-700">{error || geoError || 'Cargando calles y mapa detallado…'}</div>}</div>;
}
