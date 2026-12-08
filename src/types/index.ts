export interface Candidate { id: number; name: string; active?: number }
export interface CandidateCount extends Candidate { active: number; total: number }
export interface Stats { total: number; byCandidate: CandidateCount[]; contactCount: number }
export interface ContactData { firstName: string; lastName: string; address: string; neighborhood: string; phone: string }
export interface Coordinates { latitude: number; longitude: number }
export interface SurveyPayload { candidateId: number; consentSurvey: true; contact?: ContactData & { neighborhoodId?: number }; consentTerritory?: true; coordinates?: Coordinates; consentLocation?: true }
export interface ContactPayload { contact: ContactData; consentContact: true; coordinates?: Coordinates; consentLocation?: boolean }

export interface TerritoryBand { department:string; municipality:string; band:string; lower:number }
export interface ContactTerritory extends TerritoryBand { neighborhoods: {name:string;band:string;lower:number}[] }
export interface TerritoryStats { minimumCount:number; catalog:{department:string;municipality:string}[]; participation:TerritoryBand[]; contacts:ContactTerritory[] }
// Compatibilidad de tipos con componentes antiguos que pudieran quedar en el repositorio.
export interface ContactArea { south:number;west:number;band:'10–24'|'25–49'|'50–99'|'100+' }
export interface ContactAreas { cellSize:number;minimumCount:number;areas:ContactArea[] }

export interface Neighborhood { id:number; department:string; municipality:string; name:string; active:boolean }
export interface Municipality { department:string; municipality:string }
