import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, switchMap, throwError } from 'rxjs';

import { AuthService } from './auth.service';

const PUBLIC_AUTH_PATHS = [
  '/api/v1/auth/login',
  '/api/v1/auth/refresh',
  '/api/v1/auth/logout',
];

const RETRIED_HEADER = 'X-Retry-After-Refresh';

export const authInterceptor: HttpInterceptorFn = (request, next) => {
  const auth = inject(AuthService);
  const isAuthRequest = PUBLIC_AUTH_PATHS.some((path) => request.url.includes(path));
  const token = auth.token();

  const authorizedRequest =
    token && !isAuthRequest
      ? request.clone({ setHeaders: { Authorization: `Bearer ${token}` } })
      : request;

  return next(authorizedRequest).pipe(
    catchError((error: unknown) => {
      const isUnauthorized = error instanceof HttpErrorResponse && error.status === 401;
      const alreadyRetried = request.headers.has(RETRIED_HEADER);

      if (!isUnauthorized || isAuthRequest || alreadyRetried) {
        if (isUnauthorized) {
          auth.clearSession();
        }

        return throwError(() => error);
      }

      return auth.refresh().pipe(
        switchMap(() =>
          next(
            request.clone({
              setHeaders: {
                [RETRIED_HEADER]: 'true',
                Authorization: `Bearer ${auth.token()}`,
              },
            }),
          ),
        ),
        catchError((refreshError: unknown) => {
          auth.clearSession();
          return throwError(() => refreshError);
        }),
      );
    }),
  );
};
