import { useEffect, useState } from 'react';
import { feature } from 'topojson-client';
import type { Feature, FeatureCollection, Geometry } from 'geojson';
import type { Topology } from 'topojson-specification';

export const DEPARTMENTS = [
  'Alta Verapaz', 'Baja Verapaz', 'Chimaltenango', 'Chiquimula', 'El Progreso',
  'Escuintla', 'Guatemala', 'Huehuetenango', 'Izabal', 'Jalapa', 'Jutiapa',
  'Petén', 'Quetzaltenango', 'Quiché', 'Retalhuleu', 'Sacatepéquez', 'San Marcos',
  'Santa Rosa', 'Sololá', 'Suchitepéquez', 'Totonicapán', 'Zacapa'
] as const;

export type AreaFeature = Feature<Geometry, Record<string, unknown>>;
export type GeoData = { departmentFeatures: AreaFeature[]; municipalityFeatures: AreaFeature[] };
export const normalize = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase();
export function departmentOf(f: AreaFeature): string {
  const p = f.properties || {};
  const val = String(p.Departamento ?? p.DEPARTAMENTO ?? p.departamento ?? '');
  return DEPARTMENTS.find(d => normalize(d) === normalize(val)) || val;
}
export function municipalityOf(f: AreaFeature): string {
  const p = f.properties || {};
  return String(p.Municipio ?? p.MUNICIPIO ?? p.municipio ?? '');
}
async function getTopo(url: string): Promise<AreaFeature[]> {
  const urls = [url, url.replace('https://cdn.jsdelivr.net/gh/minfin-bi/mapas@main/', 'https://raw.githubusercontent.com/minfin-bi/mapas/main/')];
  let lastError: unknown;
  for (const attempt of urls) {
    try {
      const response = await fetch(attempt);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const topo = await response.json() as Topology;
      const first = Object.keys(topo.objects)[0];
      if (!first) throw new Error('Mapa sin geometrías');
      const collection = feature(topo, topo.objects[first]) as FeatureCollection<Geometry> | Feature<Geometry>;
      return (collection.type === 'FeatureCollection' ? collection.features : [collection]) as AreaFeature[];
    } catch (e) { lastError = e; }
  }
  throw lastError;
}

let geoPromise: Promise<GeoData> | undefined;
export function fetchGeo(): Promise<GeoData> {
  if (!geoPromise) geoPromise = Promise.all([
    getTopo('https://cdn.jsdelivr.net/gh/minfin-bi/mapas@main/deptos.json'),
    getTopo('https://cdn.jsdelivr.net/gh/minfin-bi/mapas@main/munis.json')
  ]).then(([departmentFeatures, municipalityFeatures]) => ({ departmentFeatures, municipalityFeatures }))
    .catch(e => { geoPromise = undefined; throw e; });
  return geoPromise;
}
export function useGeo() {
  const [geo, setGeo] = useState<GeoData | null>(null);
  const [error, setError] = useState('');
  useEffect(() => {
    let cancelled = false;
    fetchGeo().then(data => { if (!cancelled) setGeo(data); })
      .catch(() => { if (!cancelled) setError('El mapa geográfico requiere Internet. Podés escribir el municipio manualmente.'); });
    return () => { cancelled = true; };
  }, []);
  return { geo, geoError: error };
}
export function municipalityOptions(geo: GeoData | null, department: string): string[] {
  if (!geo || !department) return [];
  return [...new Set(geo.municipalityFeatures
    .filter(f => normalize(departmentOf(f)) === normalize(department))
    .map(municipalityOf).filter(Boolean))]
    .sort((a,b) => a.localeCompare(b,'es'));
}

// Identificación local por polígonos GeoJSON. No realiza solicitudes de red.
function insideRing(x: number, y: number, ring: number[][]): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi,yi] = ring[i], [xj,yj] = ring[j];
    if ((yi > y) !== (yj > y) && x < (xj-xi)*(y-yi)/(yj-yi)+xi) inside = !inside;
  }
  return inside;
}
function insidePolygon(x: number, y: number, rings: number[][][]): boolean {
  return rings.length > 0 && insideRing(x,y,rings[0]) && !rings.slice(1).some(ring => insideRing(x,y,ring));
}
export function locateMunicipality(geo: GeoData, longitude: number, latitude: number): {department:string;municipality:string} | null {
  for (const f of geo.municipalityFeatures) {
    const g = f.geometry;
    if (!g) continue;
    const match = g.type === 'Polygon' ? insidePolygon(longitude,latitude,g.coordinates) : g.type === 'MultiPolygon' && g.coordinates.some(p=>insidePolygon(longitude,latitude,p));
    if (!match) continue;
    const department = departmentOf(f), municipality = municipalityOf(f);
    if (department && municipality && DEPARTMENTS.some(d=>d===department)) return {department,municipality};
  }
  return null;
}
