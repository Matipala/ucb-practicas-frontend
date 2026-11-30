import { HttpErrorResponse } from '@angular/common/http';

export function apiErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof HttpErrorResponse) {
    const detail = error.error?.detail;
    const title = error.error?.title;

    if (typeof detail === 'string' && detail.length > 0) {
      return detail;
    }

    if (typeof title === 'string' && title.length > 0) {
      return title;
    }
  }

  return fallback;
}
