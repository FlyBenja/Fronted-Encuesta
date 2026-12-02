import { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import { Marker, GeoJSON, MapContainer, Popup, useMap } from 'react-leaflet';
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
function dotIcon(dots: Dot[]) {
  const {element, width, height} = dotElement(dots);
  return L.divIcon({className:'',html:element,iconSize:[width,height],iconAnchor:[width/2,height/2],popupAnchor:[0,-height/2]});
}

function MatchBounds({ features, zoomCap }: { features: AreaFeature[]; zoomCap: number }) {
  const map = useMap();
  useEffect(() => {
    if (!features.length) return;
    const collection: FeatureCollection<Geometry> = { type: 'FeatureCollection', features };
    const bounds = L.geoJSON(collection).getBounds();
    if (bounds.isValid()) map.fitBounds(bounds.pad(0.08), { animate: true, maxZoom: zoomCap });
  }, [features, zoomCap, map]);
  return null;
}
function centerOfFeature(f: AreaFeature): L.LatLng {
  const bounds = L.geoJSON(f).getBounds();
  return bounds.getCenter(); // Punto ilustrativo central de la zona, NO domicilio ni GPS individual.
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
function VectorMap({ geo, geoError, department, municipality, points, candidatePoints, candidates, onDepartment, onMunicipality }: MapProps) {
  const borders = useMemo(() => {
    if (!geo) return [];
    if (!department) return geo.departmentFeatures;
    return geo.municipalityFeatures.filter(f => normalize(departmentOf(f)) === normalize(department));
  }, [geo, department]);
  const focusFeatures = useMemo(() => {
    if (!geo) return [];
    if (department && municipality) {
      const matches = geo.municipalityFeatures.filter(f => normalize(departmentOf(f)) === normalize(department) && normalize(municipalityOf(f)) === normalize(municipality));
      if (matches.length) return matches;
    }
    if (department) return geo.departmentFeatures.filter(f => normalize(departmentOf(f)) === normalize(department));
    return geo.departmentFeatures;
  }, [geo, department, municipality]);
  const markers = useMemo(() => {
    if (!geo) return [];
    const sameArea = (a: AreaCount, b: AreaCount) => normalize(a.department) === normalize(b.department) && normalize(a.municipality) === normalize(b.municipality);
    return points.filter(p => p.total >= 5).flatMap(p => {
      const shape = geo.municipalityFeatures.find(f => normalize(departmentOf(f)) === normalize(p.department) && normalize(municipalityOf(f)) === normalize(p.municipality));
      if (!shape) return [];
      const dots: Dot[] = candidatePoints.filter(c => c.total >= 5 && sameArea(c,p)).map(c => ({key:String(c.candidateId),color:candidateColor(c.candidateId),label:candidates.find(v=>v.id===c.candidateId)?.name ?? 'Opción',total:c.total}));
      if (!dots.length) dots.push({key:'aggregate',color:'#64748b',label:'Total municipal sin desglose visible',total:p.total});
      return [{ ...p, center: centerOfFeature(shape), dots }];
    });
  }, [geo, points, candidatePoints, candidates]);

  const borderCollection: FeatureCollection<Geometry> = { type: 'FeatureCollection', features: borders };

  if (!geo) return <div className="flex h-full min-h-[430px] items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-slate-50 p-8 text-center text-sm text-slate-500">{geoError || 'Cargando límites geográficos de Guatemala...'}</div>;
  return <MapContainer center={[15.35, -90.4]} zoom={7} scrollWheelZoom={false} minZoom={5} maxZoom={12} className="h-full min-h-[430px]">
    <MatchBounds features={focusFeatures} zoomCap={municipality ? 12 : department ? 9 : 7} />
    <GeoJSON
      key={`${department}-${municipality}-${borders.length}`}
      data={borderCollection}
      attribution='Límites: <a href="https://github.com/minfin-bi/mapas">MINFIN BI</a>'
      style={f => {
        const item = f as AreaFeature;
        const selected = department && municipality && normalize(municipalityOf(item)) === normalize(municipality);
        return { color: selected ? '#047857' : '#2c7a66', weight: selected ? 3 : 1.2, fillColor: selected ? '#6ee7b7' : '#c6ebdc', fillOpacity: selected ? 0.85 : 0.65 };
      }}
      onEachFeature={(f, layer) => {
        const item = f as AreaFeature;
        const d = departmentOf(item);
        const m = municipalityOf(item);
        const label = document.createElement('span');
        label.textContent = department ? `${m}, ${d}` : d;
        layer.bindTooltip(label, { sticky: true });
        layer.on('click', () => department ? onMunicipality(d, m) : onDepartment(d));
      }}
    />
    {markers.map(p => <Marker key={`${p.department}:${p.municipality}`} position={p.center} icon={dotIcon(p.dots)}>
      <Popup><div className="space-y-2"><strong>{p.municipality}, {p.department}</strong>{p.dots.map(d => <div key={d.key} className="flex items-center gap-2"><span className="h-3 w-3 shrink-0 rounded-full" style={{backgroundColor:d.color}}/><span>{d.label}: {d.total} {d.total===1?'respuesta':'respuestas'}</span></div>)}<small>Símbolos de cantidad agrupados por municipio. No indican ubicaciones individuales.</small></div></Popup>
    </Marker>)}
  </MapContainer>;
}


const googleKey = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '').trim();
const googleMapId = (import.meta.env.VITE_GOOGLE_MAPS_MAP_ID || '').trim();
let mapsPromise: Promise<void> | undefined;
const authEvent = 'encuesta-google-maps-auth-error';
function loadGoogleMaps(): Promise<void> {
  if (!mapsPromise) mapsPromise = new Promise<void>((resolve, reject) => {
    const win = window as Window & { gm_authFailure?: () => void; encuestaMapsReady?: () => void };
    let timer: number;
    const script = document.createElement('script');
    const fail = () => { window.clearTimeout(timer); script.remove(); delete win.encuestaMapsReady; reject(new Error('No se pudo cargar Google Maps.')); };
    win.gm_authFailure = () => { window.dispatchEvent(new Event(authEvent)); fail(); };
    win.encuestaMapsReady = () => {
      window.clearTimeout(timer);
      delete win.encuestaMapsReady;
      Promise.all([google.maps.importLibrary('maps'), google.maps.importLibrary('marker')]).then(() => resolve(), reject);
    };
    const params = new URLSearchParams({ key: googleKey, v: 'quarterly', loading: 'async', callback: 'encuestaMapsReady', language: 'es', region: 'GT', auth_referrer_policy: 'origin' });
    script.src = `https://maps.googleapis.com/maps/api/js?${params}`;
    script.async = true;
    script.onerror = fail;
    timer = window.setTimeout(fail, 25000);
    document.head.appendChild(script);
  }).catch(err => { mapsPromise = undefined; throw err; });
  return mapsPromise;
}

type GoogleMapProps = MapProps & { onFailure: () => void };
function GoogleMap(props: GoogleMapProps) {
  const {geo, department, municipality, points, candidatePoints, candidates} = props;
  const container = useRef<HTMLDivElement>(null);
  const latest = useRef(props);
  latest.current = props;
  const [map, setMap] = useState<google.maps.Map | null>(null);
  useEffect(() => {
    let cancelled = false;
    const fail = () => { if (!cancelled) latest.current.onFailure(); };
    window.addEventListener(authEvent, fail);
    loadGoogleMaps().then(() => {
      if (cancelled || !container.current) return;
      const instance = new google.maps.Map(container.current, {
        center: {lat:15.35,lng:-90.4}, zoom:7, mapId: googleMapId,
        mapTypeId:'roadmap', mapTypeControl:true, streetViewControl:false,
        fullscreenControl:true, gestureHandling:'cooperative', minZoom:5, maxZoom:12
      });
      setMap(instance);
    }).catch(fail);
    return () => { cancelled = true; window.removeEventListener(authEvent, fail); };
  }, []);
  useEffect(() => {
    if (!map || !geo) return;
    const borders = department ? geo.municipalityFeatures.filter(f => normalize(departmentOf(f)) === normalize(department)) : geo.departmentFeatures;
    const data = new google.maps.Data({map});
    const collection: FeatureCollection<Geometry> = {type:'FeatureCollection', features: borders.map(f => ({...f, properties:{...f.properties, areaDepartment:departmentOf(f), areaMunicipality:municipalityOf(f)}}))};
    data.addGeoJson(collection);
    data.setStyle(f => {
      const selected = !!department && !!municipality && normalize(String(f.getProperty('areaMunicipality') || '')) === normalize(municipality);
      return {strokeColor:selected?'#047857':'#2c7a66',strokeWeight:selected?3:1.2,fillColor:selected?'#6ee7b7':'#c6ebdc',fillOpacity:selected ? 0.50 : 0.22,clickable:true};
    });
    const click = data.addListener('click', (e: google.maps.Data.MouseEvent) => {
      const d = String(e.feature.getProperty('areaDepartment') || '');
      const m = String(e.feature.getProperty('areaMunicipality') || '');
      if (department && d && m) latest.current.onMunicipality(d,m);
      else if (d) latest.current.onDepartment(d);
    });
    const focus = municipality && department ? borders.filter(f => normalize(municipalityOf(f)) === normalize(municipality)) : borders;
    if (focus.length) {
      const bounds = L.geoJSON({type:'FeatureCollection', features:focus} as FeatureCollection<Geometry>).getBounds();
      if (bounds.isValid()) {
        map.fitBounds({north:bounds.getNorth(),south:bounds.getSouth(),east:bounds.getEast(),west:bounds.getWest()}, 24);
      }
    }
    return () => { click.remove(); data.setMap(null); };
  }, [map, geo, department, municipality]);
  useEffect(() => {
    if (!map || !geo) return;
    const info = new google.maps.InfoWindow();
    const markers: google.maps.marker.AdvancedMarkerElement[] = [];
    const listeners: google.maps.MapsEventListener[] = [];
    for (const p of points.filter(p => p.total >= 5)) {
      const shape = geo.municipalityFeatures.find(f => normalize(departmentOf(f)) === normalize(p.department) && normalize(municipalityOf(f)) === normalize(p.municipality));
      if (!shape) continue;
      const dots: Dot[] = candidatePoints.filter(c => c.total >= 5 && normalize(c.department)===normalize(p.department) && normalize(c.municipality)===normalize(p.municipality)).map(c => ({key:String(c.candidateId),color:candidateColor(c.candidateId),label:candidates.find(v=>v.id===c.candidateId)?.name ?? 'Opción',total:c.total}));
      if (!dots.length) dots.push({key:'aggregate',color:'#64748b',label:'Total municipal sin desglose visible',total:p.total});
      const center = centerOfFeature(shape);
      const {element} = dotElement(dots);
      const marker = new google.maps.marker.AdvancedMarkerElement({map,position:{lat:center.lat,lng:center.lng},title:`${p.municipality}, ${p.department}`,content:element});
      markers.push(marker);
      listeners.push(marker.addListener('click', () => {
        const text = document.createElement('div');
        const title = document.createElement('strong');
        title.textContent = `${p.municipality}, ${p.department}`;
        text.appendChild(title);
        for (const dot of dots) { const line = document.createElement('p'); line.textContent = `${dot.label}: ${dot.total} respuestas`; text.appendChild(line); }
        const note = document.createElement('small'); note.textContent = 'Conteos agrupados por municipio.'; text.appendChild(note);
        info.setContent(text); info.open({map,anchor:marker});
      }));
    }
    return () => { info.close(); listeners.forEach(l=>l.remove()); markers.forEach(m=>{m.map=null;}); };
  }, [map, geo, points, candidatePoints, candidates]);
  return <div className="relative h-full min-h-[430px]">
    <div ref={container} className="h-full w-full min-h-[430px]" aria-label="Mapa de Guatemala con conteos municipales" />
    {!map && <div className="absolute inset-0 grid place-items-center bg-slate-50 text-sm text-slate-500">Cargando Google Maps…</div>}
  </div>;
}

export default function GuatemalaMap(props: MapProps) {
  const configured = !!googleKey && !!googleMapId;
  const [provider,setProvider] = useState<'vector'|'google'>(configured?'google':'vector');
  const [failed,setFailed] = useState(false);
  if (!configured) return <VectorMap {...props}/>;
  return <div className="flex h-full flex-col">
    <div className="flex flex-wrap items-center gap-2 bg-white px-2 py-1 text-xs">
      <button type="button" className="btn-secondary px-2 py-1" aria-pressed={provider==='google'} disabled={provider==='google'} onClick={()=>{setFailed(false);setProvider('google');}}>Google Maps</button>
      <button type="button" className="btn-secondary px-2 py-1" aria-pressed={provider==='vector'} disabled={provider==='vector'} onClick={()=>setProvider('vector')}>Mapa vectorial</button>
      {failed && <span role="status" className="text-red-700">Google Maps no disponible. Revisá la clave y facturación.</span>}
      <a className="ml-auto text-slate-500" href="https://github.com/minfin-bi/mapas" target="_blank" rel="noreferrer">Límites: MINFIN BI</a>
    </div>
    <div className="min-h-0 flex-1">{provider==='google' ? <GoogleMap {...props} onFailure={()=>{setFailed(true);setProvider('vector');}}/> : <VectorMap {...props}/>}</div>
  </div>;
}
