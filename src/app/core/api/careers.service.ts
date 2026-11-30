import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import {
  AcademicPeriod,
  AcademicPeriodRequest,
  Career,
  CareerRequest,
} from '../models/career.models';
import { PagedResult } from '../models/paged-result';

export interface CareerListParams {
  page?: number;
  pageSize?: number;
  search?: string;
  isActive?: boolean;
}

@Injectable({ providedIn: 'root' })
export class CareersService {
  private readonly http = inject(HttpClient);

  getCareers(params: CareerListParams = {}): Observable<PagedResult<Career>> {
    return this.http.get<PagedResult<Career>>('/api/v1/careers', {
      params: this.toParams(params),
    });
  }

  createCareer(payload: CareerRequest): Observable<Career> {
    return this.http.post<Career>('/api/v1/careers', payload);
  }

  updateCareer(id: string, payload: CareerRequest): Observable<Career> {
    return this.http.put<Career>(`/api/v1/careers/${id}`, payload);
  }

  getAcademicPeriods(params: CareerListParams = {}): Observable<PagedResult<AcademicPeriod>> {
    return this.http.get<PagedResult<AcademicPeriod>>('/api/v1/academic-periods', {
      params: this.toParams(params),
    });
  }

  createAcademicPeriod(payload: AcademicPeriodRequest): Observable<AcademicPeriod> {
    return this.http.post<AcademicPeriod>('/api/v1/academic-periods', payload);
  }

  updateAcademicPeriod(
    id: string,
    payload: AcademicPeriodRequest,
  ): Observable<AcademicPeriod> {
    return this.http.put<AcademicPeriod>(`/api/v1/academic-periods/${id}`, payload);
  }

  private toParams(params: CareerListParams): HttpParams {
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

    if (params.isActive !== undefined) {
      httpParams = httpParams.set('isActive', params.isActive);
    }

    return httpParams;
  }
}
