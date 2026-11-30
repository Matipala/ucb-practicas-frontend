export interface UserRole {
  id: string;
  roleCode: string;
  roleName: string;
  careerId: string | null;
  careerName: string | null;
}

export interface UserCareer {
  id: string;
  careerId: string;
  careerName: string;
  studentCode: string | null;
}

export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  documentNumber: string | null;
  phone: string | null;
  isActive: boolean;
  createdAt: string;
  roles: UserRole[];
  careers: UserCareer[];
}

export interface Role {
  id: string;
  code: string;
  name: string;
}

export interface UserRoleRequest {
  roleCode: string;
  careerId: string | null;
}

export interface UserCareerRequest {
  careerId: string;
  studentCode: string | null;
}

export interface UserCreateRequest {
  email: string;
  firstName: string;
  lastName: string;
  documentNumber: string | null;
  phone: string | null;
  password: string;
  isActive: boolean;
  roles: UserRoleRequest[];
  careers: UserCareerRequest[];
}

export interface UserUpdateRequest {
  email: string;
  firstName: string;
  lastName: string;
  documentNumber: string | null;
  phone: string | null;
  newPassword: string | null;
  isActive: boolean;
  roles: UserRoleRequest[];
  careers: UserCareerRequest[];
}
