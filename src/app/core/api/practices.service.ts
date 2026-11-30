import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { PagedResult } from '../models/paged-result';
import {
  InternshipStatus,
  Practice,
  PracticeCreateRequest,
} from '../models/practice.models';

export interface PracticeListParams {
  page?: number;
  pageSize?: number;
  search?: string;
  status?: InternshipStatus;
  careerId?: string;
  academicPeriodId?: string;
}

@Injectable({ providedIn: 'root' })
export class PracticesService {
  private readonly http = inject(HttpClient);

  getPractices(params: PracticeListParams = {}): Observable<PagedResult<Practice>> {
    let httpParams = new HttpParams();

    if (params.page !== undefined) {
      httpParams = httpParams.set('page', params.page);
    }

    if (params.pageSize !== undefined) {
      httpParams = httpParams.set('pageSize', params.pageSize);
    }

    if (params.search) {
      httpParams = httpParams.set('search', params.search);
    }

    if (params.status) {
      httpParams = httpParams.set('status', params.status);
    }

    if (params.careerId) {
      httpParams = httpParams.set('careerId', params.careerId);
    }

    if (params.academicPeriodId) {
      httpParams = httpParams.set('academicPeriodId', params.academicPeriodId);
    }

    return this.http.get<PagedResult<Practice>>('/api/v1/practices', { params: httpParams });
  }

  createPractice(payload: PracticeCreateRequest): Observable<Practice> {
    return this.http.post<Practice>('/api/v1/practices', payload);
  }

  assignTutor(id: string, companyTutorId: string): Observable<Practice> {
    return this.http.post<Practice>(`/api/v1/practices/${id}/tutor`, { companyTutorId });
  }

  approve(id: string): Observable<Practice> {
    return this.http.post<Practice>(`/api/v1/practices/${id}/approve`, {});
  }

  reject(id: string): Observable<Practice> {
    return this.http.post<Practice>(`/api/v1/practices/${id}/reject`, {});
  }
}
