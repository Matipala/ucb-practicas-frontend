export type ConfigurationStatus = 'Draft' | 'Active' | 'Archived';
export type CriterionScope = 'Company' | 'Academic';

export interface Requirement {
  id?: string;
  name: string;
  description: string | null;
  requiresDocument: boolean;
  isMandatory: boolean;
  allowedFormats: string | null;
  maxSizeMb: number | null;
  sortOrder?: number;
  isActive?: boolean;
}

export interface EvaluationCriterion {
  id?: string;
  name: string;
  description: string | null;
  scope: CriterionScope;
  maxScore: number;
  sortOrder?: number;
  isActive?: boolean;
}

export interface CareerConfigurationSummary {
  id: string;
  careerId: string;
  careerName: string;
  academicPeriodId: string;
  academicPeriodCode: string;
  academicPeriodName: string;
  version: number;
  requiredHours: number;
  status: ConfigurationStatus;
  createdAt: string;
  activatedAt: string | null;
  requirementCount: number;
  evaluationCriterionCount: number;
}

export interface CareerConfigurationDetail {
  id: string;
  careerId: string;
  careerName: string;
  academicPeriodId: string;
  academicPeriodCode: string;
  academicPeriodName: string;
  version: number;
  requiredHours: number;
  description: string | null;
  status: ConfigurationStatus;
  createdAt: string;
  activatedAt: string | null;
  createdById: string;
  requirements: Requirement[];
  evaluationCriteria: EvaluationCriterion[];
}

export interface CareerConfigurationRequest {
  careerId: string;
  academicPeriodId: string;
  requiredHours: number;
  description: string | null;
  requirements: Requirement[];
  evaluationCriteria: EvaluationCriterion[];
}

export interface CareerConfigurationUpdateRequest {
  requiredHours: number;
  description: string | null;
  requirements: Requirement[];
  evaluationCriteria: EvaluationCriterion[];
}

export const CONFIG_STATUS_LABELS: Record<ConfigurationStatus, string> = {
  Draft: 'Borrador',
  Active: 'Vigente',
  Archived: 'Archivada',
};

export const CRITERION_SCOPE_LABELS: Record<CriterionScope, string> = {
  Company: 'Empresarial',
  Academic: 'Académica',
};
