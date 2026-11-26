import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

export interface HealthCheckResult {
  name: string;
  status: string;
  description: string | null;
  durationMs: number;
}

export interface HealthStatus {
  status: string;
  totalDurationMs: number;
  checks: HealthCheckResult[];
}

@Injectable({ providedIn: 'root' })
export class HealthService {
  private readonly http = inject(HttpClient);

  check(): Observable<HealthStatus> {
    return this.http.get<HealthStatus>('/health');
  }
}
