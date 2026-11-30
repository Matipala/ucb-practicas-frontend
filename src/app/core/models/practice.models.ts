export type InternshipStatus =
  | 'Registered'
  | 'InProgress'
  | 'Finished'
  | 'Approved'
  | 'Rejected'
  | 'Cancelled';

export type Modality = 'Onsite' | 'Remote' | 'Hybrid';

export interface Practice {
  id: string;
  studentId: string;
  studentName: string;
  studentEmail: string;
  careerId: string;
  careerName: string;
  companyId: string;
  companyName: string;
  companyTutorId: string | null;
  companyTutorName: string | null;
  companyTutorUserId: string | null;
  careerTeacherId: string | null;
  careerTeacherName: string | null;
  academicPeriodId: string;
  academicPeriodCode: string;
  careerConfigurationId: string;
  configurationVersion: number;
  requiredHours: number;
  status: InternshipStatus;
  startDate: string;
  endDate: string;
  modality: Modality;
  createdAt: string;
}

export interface PracticeCreateRequest {
  careerId: string;
  academicPeriodId: string;
  companyId: string;
  companyTutorId: string | null;
  startDate: string;
  endDate: string;
  modality: Modality;
}

export const PRACTICE_STATUS_LABELS: Record<InternshipStatus, string> = {
  Registered: 'Registrada',
  InProgress: 'En curso',
  Finished: 'Finalizada',
  Approved: 'Aprobada',
  Rejected: 'Rechazada',
  Cancelled: 'Cancelada',
};

export const MODALITY_LABELS: Record<Modality, string> = {
  Onsite: 'Presencial',
  Remote: 'Virtual',
  Hybrid: 'Mixta',
};
