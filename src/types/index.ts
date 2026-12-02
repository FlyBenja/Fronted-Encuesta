export interface Candidate { id: number; name: string; active?: number }
export interface CandidateCount extends Candidate { active: number; total: number }
export interface Stats { total: number; byCandidate: CandidateCount[]; contactCount: number }
export interface ContactData { firstName: string; lastName: string; address: string; neighborhood: string; phone: string }
export interface Coordinates { latitude: number; longitude: number }
export interface SurveyPayload { candidateId: number; consentSurvey: true; contact?: ContactData; coordinates?: Coordinates; consentLocation?: true }
export interface ContactPayload { contact: ContactData; consentContact: true; coordinates?: Coordinates; consentLocation?: boolean }
