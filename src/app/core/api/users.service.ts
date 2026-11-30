import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { PagedResult } from '../models/paged-result';
import {
  Role,
  User,
  UserCreateRequest,
  UserUpdateRequest,
} from '../models/user.models';

export interface UserListParams {
  page?: number;
  pageSize?: number;
  search?: string;
  isActive?: boolean;
  roleCode?: string;
  careerId?: string;
}

@Injectable({ providedIn: 'root' })
export class UsersService {
  private readonly http = inject(HttpClient);

  getUsers(params: UserListParams = {}): Observable<PagedResult<User>> {
    return this.http.get<PagedResult<User>>('/api/v1/users', {
      params: this.toParams(params),
    });
  }

  getUser(id: string): Observable<User> {
    return this.http.get<User>(`/api/v1/users/${id}`);
  }

  createUser(payload: UserCreateRequest): Observable<User> {
    return this.http.post<User>('/api/v1/users', payload);
  }

  updateUser(id: string, payload: UserUpdateRequest): Observable<User> {
    return this.http.put<User>(`/api/v1/users/${id}`, payload);
  }

  getRoles(): Observable<Role[]> {
    return this.http.get<Role[]>('/api/v1/roles');
  }

  private toParams(params: UserListParams): HttpParams {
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

    if (params.roleCode) {
      httpParams = httpParams.set('roleCode', params.roleCode);
    }

    if (params.careerId) {
      httpParams = httpParams.set('careerId', params.careerId);
    }

    return httpParams;
  }
}
