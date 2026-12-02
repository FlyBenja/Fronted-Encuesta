import { useEffect, useMemo } from 'react';
import L from 'leaflet';
import { Marker, GeoJSON, MapContainer, Popup, useMap } from 'react-leaflet';
import type { FeatureCollection, Geometry } from 'geojson';
import { departmentOf, municipalityOf, normalize, type AreaFeature, type GeoData } from '../utils/geo';
import type { AreaCount, CandidateAreaCount, Candidate } from '../types';
import { candidateColor } from '../utils/candidateColor';

type Dot = { key: string; color: string; label: string; total: number };
function dotIcon(dots: Dot[]) {
  const element = document.createElement('div');
  element.style.cssText = 'display:flex;align-items:center;justify-content:center;gap:4px;white-space:nowrap';
  for (const dot of dots) {
    const span = document.createElement('span');
    span.style.cssText = `display:inline-block;width:16px;height:16px;border:2px solid white;border-radius:50%;box-shadow:0 0 0 1px #334155;background:${dot.color}`;
    element.appendChild(span);
  }
  const width = dots.length*20-4;
  return L.divIcon({className:'',html:element,iconSize:[width,16],iconAnchor:[width/2,8],popupAnchor:[0,-10]});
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
  demo?: boolean;
  onDepartment: (department: string) => void;
  onMunicipality: (department: string, municipality: string) => void;
}
export default function GuatemalaMap({ geo, geoError, department, municipality, points, candidatePoints, candidates, demo = false, onDepartment, onMunicipality }: MapProps) {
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
    if (demo) {
      const shape = geo.municipalityFeatures.find(f =>
        department ? normalize(departmentOf(f)) === normalize(department) && (!municipality || normalize(municipalityOf(f)) === normalize(municipality))
        : normalize(departmentOf(f)) === 'guatemala' && normalize(municipalityOf(f)) === 'guatemala');
      return shape ? [{ department: departmentOf(shape), municipality: municipalityOf(shape), center: centerOfFeature(shape), dots: [
        {key:'demo-a',color:candidateColor(1),label:'Opción ficticia A',total:1},
        {key:'demo-b',color:candidateColor(2),label:'Opción ficticia B',total:1}
      ] }] : [];
    }
    return points.filter(p => p.total >= 5).flatMap(p => {
      const shape = geo.municipalityFeatures.find(f => normalize(departmentOf(f)) === normalize(p.department) && normalize(municipalityOf(f)) === normalize(p.municipality));
      if (!shape) return [];
      const dots: Dot[] = candidatePoints.filter(c => c.total >= 5 && sameArea(c,p)).map(c => ({key:String(c.candidateId),color:candidateColor(c.candidateId),label:candidates.find(v=>v.id===c.candidateId)?.name ?? 'Opción',total:c.total}));
      if (!dots.length) dots.push({key:'aggregate',color:'#64748b',label:'Total municipal sin desglose visible',total:p.total});
      return [{ ...p, center: centerOfFeature(shape), dots }];
    });
  }, [geo, points, candidatePoints, candidates, demo, department, municipality]);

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
      <Popup><div className="space-y-2"><strong>{p.municipality}, {p.department}</strong>{demo && <div>Simulación sin datos reales</div>}{p.dots.map(d => <div key={d.key} className="flex items-center gap-2"><span className="h-3 w-3 shrink-0 rounded-full" style={{backgroundColor:d.color}}/><span>{d.label}: {d.total} {d.total===1?'respuesta':'respuestas'}</span></div>)}<small>Punto central aproximado de la zona; no representa ubicaciones individuales.</small></div></Popup>
    </Marker>)}
  </MapContainer>;
}
