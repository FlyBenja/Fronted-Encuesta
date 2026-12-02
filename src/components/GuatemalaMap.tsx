import { useEffect, useMemo } from 'react';
import L from 'leaflet';
import { CircleMarker, GeoJSON, MapContainer, Popup, useMap } from 'react-leaflet';
import type { FeatureCollection, Geometry } from 'geojson';
import { departmentOf, municipalityOf, normalize, type AreaFeature, type GeoData } from '../utils/geo';
import type { AreaCount } from '../types';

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
  demo?: boolean;
  onDepartment: (department: string) => void;
  onMunicipality: (department: string, municipality: string) => void;
}
export default function GuatemalaMap({ geo, geoError, department, municipality, points, demo = false, onDepartment, onMunicipality }: MapProps) {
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
    if (demo) {
      // Marcador sintético independiente de la API, los candidatos y los votos reales.
      const shape = geo.municipalityFeatures.find(f =>
        department ? normalize(departmentOf(f)) === normalize(department) && (!municipality || normalize(municipalityOf(f)) === normalize(municipality))
        : normalize(departmentOf(f)) === 'guatemala' && normalize(municipalityOf(f)) === 'guatemala');
      return shape ? [{department: departmentOf(shape), municipality: municipalityOf(shape), total: 1, center: centerOfFeature(shape)}] : [];
    }
    return points.filter(p => p.total >= 5).flatMap(p => {
      const shape = geo.municipalityFeatures.find(f => normalize(departmentOf(f)) === normalize(p.department) && normalize(municipalityOf(f)) === normalize(p.municipality));
      if (!shape) return [];
      return [{ ...p, center: centerOfFeature(shape) }];
    });
  }, [geo, points, demo, department, municipality]);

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
    {markers.map(p => <CircleMarker key={`${p.department}:${p.municipality}`} center={p.center} radius={Math.min(19, 7 + Math.sqrt(p.total) * 1.6)} pathOptions={{ color: '#991b1b', weight: 2.5, fillColor: '#ef4444', fillOpacity: .9 }}>
      <Popup><div className="space-y-1"><strong>{p.municipality}, {p.department}</strong><div>{demo ? 'Simulación: 1 respuesta ficticia' : `${p.total} respuestas agregadas`}</div><small>No corresponde a ubicaciones individuales.</small></div></Popup>
    </CircleMarker>)}
  </MapContainer>;
}
