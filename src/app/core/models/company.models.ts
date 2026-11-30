export interface Company {
  id: string;
  legalName: string;
  tradeName: string | null;
  taxId: string;
  sector: string | null;
  address: string | null;
  city: string | null;
  phone: string | null;
  contactEmail: string | null;
  isActive: boolean;
  tutorCount: number;
}

export interface CompanyRequest {
  legalName: string;
  tradeName: string | null;
  taxId: string;
  sector: string | null;
  address: string | null;
  city: string | null;
  phone: string | null;
  contactEmail: string | null;
  isActive: boolean;
}

export interface CompanyTutor {
  id: string;
  userId: string;
  fullName: string;
  email: string;
  position: string;
  isActive: boolean;
}

export interface CompanyTutorRequest {
  userId: string;
  position: string;
}

export interface CompanyTutorUpdateRequest {
  position: string;
  isActive: boolean;
}
