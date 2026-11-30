export type AcademicPeriodStatus = 'Planned' | 'Active' | 'Closed';

export interface Career {
  id: string;
  code: string;
  name: string;
  description: string | null;
  isActive: boolean;
}

export interface CareerRequest {
  code: string;
  name: string;
  description: string | null;
  isActive: boolean;
}

export interface AcademicPeriod {
  id: string;
  code: string;
  name: string;
  startsOn: string;
  endsOn: string;
  status: AcademicPeriodStatus;
}

export interface AcademicPeriodRequest {
  code: string;
  name: string;
  startsOn: string;
  endsOn: string;
  status: AcademicPeriodStatus;
}

export const PERIOD_STATUS_LABELS: Record<AcademicPeriodStatus, string> = {
  Planned: 'Planificado',
  Active: 'En curso',
  Closed: 'Cerrado',
};
