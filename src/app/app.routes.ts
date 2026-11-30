import { Routes } from '@angular/router';

import { authGuard, guestGuard, roleGuard } from './core/auth/auth.guard';

export const routes: Routes = [
  {
    path: 'login',
    title: 'Iniciar sesión | Prácticas Preprofesionales UCB',
    loadComponent: () => import('./features/login/login').then((m) => m.LoginPage),
    canActivate: [guestGuard],
  },
  {
    path: '',
    loadComponent: () =>
      import('./core/layout/main-layout/main-layout').then((m) => m.MainLayout),
    canActivate: [authGuard],
    children: [
      {
        path: '',
        title: 'Inicio | Prácticas Preprofesionales UCB',
        loadComponent: () => import('./features/home/home').then((m) => m.Home),
      },
      {
        path: 'practices',
        title: 'Prácticas | Prácticas Preprofesionales UCB',
        loadComponent: () =>
          import('./features/practices/practices-page').then((m) => m.PracticesPage),
      },
      {
        path: 'careers',
        title: 'Carreras y periodos | Prácticas Preprofesionales UCB',
        canActivate: [roleGuard('ADMIN')],
        loadComponent: () =>
          import('./features/careers/careers-page').then((m) => m.CareersPage),
      },
      {
        path: 'users',
        title: 'Usuarios y roles | Prácticas Preprofesionales UCB',
        canActivate: [roleGuard('ADMIN')],
        loadComponent: () => import('./features/users/users-page').then((m) => m.UsersPage),
      },
      {
        path: 'companies',
        title: 'Empresas y tutores | Prácticas Preprofesionales UCB',
        canActivate: [roleGuard('ADMIN')],
        loadComponent: () =>
          import('./features/companies/companies-page').then((m) => m.CompaniesPage),
      },
      {
        path: 'config',
        title: 'Configuración de prácticas | Prácticas Preprofesionales UCB',
        canActivate: [roleGuard('CAREER_TEACHER', 'CAREER_DIRECTOR')],
        loadComponent: () =>
          import('./features/config/career-config-page').then((m) => m.CareerConfigPage),
      },
    ],
  },
  { path: '**', redirectTo: '' },
];
