export interface CareerRole {
  role: string;
  careerId: string | null;
}

export interface AuthUser {
  id: string;
  email: string;
  fullName: string;
  roles: string[];
  careerRoles: CareerRole[];
}

export interface AuthResponse {
  accessToken: string;
  accessTokenExpiresAt: string;
  user: AuthUser;
}
