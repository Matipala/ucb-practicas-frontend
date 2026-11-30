import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import {
  Company,
  CompanyRequest,
  CompanyTutor,
  CompanyTutorRequest,
  CompanyTutorUpdateRequest,
} from '../models/company.models';
import { PagedResult } from '../models/paged-result';

export interface CompanyListParams {
  page?: number;
  pageSize?: number;
  search?: string;
  isActive?: boolean;
}

@Injectable({ providedIn: 'root' })
export class CompaniesService {
  private readonly http = inject(HttpClient);

  getCompanies(params: CompanyListParams = {}): Observable<PagedResult<Company>> {
    return this.http.get<PagedResult<Company>>('/api/v1/companies', {
      params: this.toParams(params),
    });
  }

  createCompany(payload: CompanyRequest): Observable<Company> {
    return this.http.post<Company>('/api/v1/companies', payload);
  }

  updateCompany(id: string, payload: CompanyRequest): Observable<Company> {
    return this.http.put<Company>(`/api/v1/companies/${id}`, payload);
  }

  getTutors(companyId: string): Observable<CompanyTutor[]> {
    return this.http.get<CompanyTutor[]>(`/api/v1/companies/${companyId}/tutors`);
  }

  upsertTutor(companyId: string, payload: CompanyTutorRequest): Observable<CompanyTutor> {
    return this.http.post<CompanyTutor>(`/api/v1/companies/${companyId}/tutors`, payload);
  }

  updateTutor(
    companyId: string,
    tutorId: string,
    payload: CompanyTutorUpdateRequest,
  ): Observable<CompanyTutor> {
    return this.http.put<CompanyTutor>(
      `/api/v1/companies/${companyId}/tutors/${tutorId}`,
      payload,
    );
  }

  private toParams(params: CompanyListParams): HttpParams {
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
