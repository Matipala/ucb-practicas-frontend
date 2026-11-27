export const ROLE_LABELS: Record<string, string> = {
  ADMIN: 'Administrador',
  CAREER_TEACHER: 'Docente encargado',
  CAREER_DIRECTOR: 'Director de carrera',
  STUDENT: 'Estudiante',
  COMPANY_TUTOR: 'Tutor empresarial',
};

export function roleLabel(role: string): string {
  return ROLE_LABELS[role] ?? role;
}
