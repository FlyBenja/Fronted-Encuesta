// El color se deriva del ID, no del orden del filtro ni del nombre.
const palette = ['#dc2626','#2563eb','#7c3aed','#d97706','#0891b2','#be185d','#4d7c0f','#4338ca','#a16207','#0f766e','#9333ea','#9f1239'];
export function candidateColor(id: number): string {
  if (Number.isSafeInteger(id) && id >= 1 && id <= palette.length) return palette[id-1];
  return `hsl(${((id*137.508)%360+360)%360}, 72%, 39%)`;
}
