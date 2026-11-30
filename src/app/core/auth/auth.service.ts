import { HttpClient } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, finalize, map, Observable, of, shareReplay, tap } from 'rxjs';

import { AuthResponse, AuthUser } from './auth.models';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);

  private readonly currentUser = signal<AuthUser | null>(null);
  private readonly accessToken = signal<string | null>(null);
  private readonly initialized = signal(false);

  private refreshRequest$: Observable<AuthResponse> | null = null;
  private initialization$: Observable<AuthUser | null> | null = null;

  readonly user = this.currentUser.asReadonly();
  readonly isAuthenticated = computed(
    () => this.accessToken() !== null && this.currentUser() !== null,
  );
  readonly roles = computed(() => this.currentUser()?.roles ?? []);

  /** Restaura la sesión desde la cookie de refresh. Se ejecuta una sola vez al arrancar. */
  initialize(): Observable<AuthUser | null> {
    if (this.initialized()) {
      return of(this.currentUser());
    }

    // Sin marcador de sesión no tiene sentido llamar al refresh (evita un 401 innecesario).
    if (!document.cookie.includes('ucb_session=1')) {
      this.initialized.set(true);
      return of(null);
    }

    if (!this.initialization$) {
      this.initialization$ = this.refresh().pipe(
        map((response) => response.user),
        catchError(() => of(null)),
        tap(() => this.initialized.set(true)),
        shareReplay({ bufferSize: 1, refCount: false }),
      );
    }

    return this.initialization$;
  }

  login(email: string, password: string): Observable<AuthUser> {
    return this.http
      .post<AuthResponse>('/api/v1/auth/login', { email, password })
      .pipe(
        tap((response) => this.applySession(response)),
        map((response) => response.user),
      );
  }

  /** Rota el refresh token (cookie HttpOnly) y obtiene un nuevo access token. */
  refresh(): Observable<AuthResponse> {
    if (this.refreshRequest$) {
      return this.refreshRequest$;
    }

    this.refreshRequest$ = this.http.post<AuthResponse>('/api/v1/auth/refresh', {}).pipe(
      tap((response) => this.applySession(response)),
      finalize(() => {
        this.refreshRequest$ = null;
      }),
      shareReplay({ bufferSize: 1, refCount: false }),
    );

    return this.refreshRequest$;
  }

  logout(navigate = true): void {
    this.http.post('/api/v1/auth/logout', {}).subscribe({ error: () => undefined });
    this.clearSession();

    if (navigate) {
      void this.router.navigateByUrl('/login');
    }
  }

  clearSession(): void {
    this.accessToken.set(null);
    this.currentUser.set(null);
  }

  token(): string | null {
    return this.accessToken();
  }

  hasRole(role: string): boolean {
    return this.roles().includes(role);
  }

  hasAnyRole(...roles: string[]): boolean {
    return roles.some((role) => this.hasRole(role));
  }

  hasRoleInCareer(role: string, careerId: string | null): boolean {
    if (!careerId) {
      return false;
    }

    return (this.user()?.careerRoles ?? []).some(
      (assignment) => assignment.role === role && assignment.careerId === careerId,
    );
  }

  private applySession(response: AuthResponse): void {
    this.accessToken.set(response.accessToken);
    this.currentUser.set(response.user);
    this.initialized.set(true);
  }
}
