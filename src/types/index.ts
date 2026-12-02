export interface Candidate { id: number; name: string; active?: number }
export interface CandidateCount extends Candidate { active: number; total: number }
export interface AreaCount { department: string; municipality: string; total: number }
export interface CandidateAreaCount extends AreaCount { candidateId: number }
export interface DepartmentCount { department: string; total: number }
export interface Stats {
  total: number;
  byCandidate: CandidateCount[];
  byMunicipality: AreaCount[];
  byMunicipalityCandidate?: CandidateAreaCount[];
  byDepartment: DepartmentCount[];
  contactCount: number;
  minimumMapCount: number;
}
export interface ContactData { firstName: string; lastName: string; address: string; neighborhood: string; phone: string }
export interface SurveyPayload {
  candidateId: number;
  department: string;
  municipality: string;
  consentSurvey: true;
}
