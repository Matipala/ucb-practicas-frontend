import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import {
  CareerConfigurationDetail,
  CareerConfigurationRequest,
  CareerConfigurationSummary,
  CareerConfigurationUpdateRequest,
} from '../models/career-config.models';

@Injectable({ providedIn: 'root' })
export class CareerConfigurationsService {
  private readonly http = inject(HttpClient);

  getConfigurations(
    careerId: string,
    academicPeriodId: string,
  ): Observable<CareerConfigurationSummary[]> {
    const params = new HttpParams()
      .set('careerId', careerId)
      .set('academicPeriodId', academicPeriodId);

    return this.http.get<CareerConfigurationSummary[]>('/api/v1/career-configurations', {
      params,
    });
  }

  getConfiguration(id: string): Observable<CareerConfigurationDetail> {
    return this.http.get<CareerConfigurationDetail>(
      `/api/v1/career-configurations/${id}`,
    );
  }

  createConfiguration(
    payload: CareerConfigurationRequest,
  ): Observable<CareerConfigurationDetail> {
    return this.http.post<CareerConfigurationDetail>(
      '/api/v1/career-configurations',
      payload,
    );
  }

  updateConfiguration(
    id: string,
    payload: CareerConfigurationUpdateRequest,
  ): Observable<CareerConfigurationDetail> {
    return this.http.put<CareerConfigurationDetail>(
      `/api/v1/career-configurations/${id}`,
      payload,
    );
  }

  activateConfiguration(id: string): Observable<CareerConfigurationDetail> {
    return this.http.post<CareerConfigurationDetail>(
      `/api/v1/career-configurations/${id}/activate`,
      {},
    );
  }
}
