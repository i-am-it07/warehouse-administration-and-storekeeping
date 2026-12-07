import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import {
  CreateUserRequest,
  ResetPasswordRequest,
  UpdateUserRequest,
  User,
  UserRole
} from '../models/warehouse.models';

@Injectable({ providedIn: 'root' })
export class UserService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/users`;

  getAll(search?: string, role?: UserRole | '' | null, active?: boolean | null): Observable<User[]> {
    let params = new HttpParams();
    if (search && search.trim()) params = params.set('search', search.trim());
    if (role) params = params.set('role', role);
    if (active !== null && active !== undefined) params = params.set('active', String(active));
    return this.http.get<User[]>(this.baseUrl, { params });
  }

  getById(id: number): Observable<User> {
    return this.http.get<User>(`${this.baseUrl}/${id}`);
  }

  create(payload: CreateUserRequest): Observable<User> {
    return this.http.post<User>(this.baseUrl, payload);
  }

  update(id: number, payload: UpdateUserRequest): Observable<User> {
    return this.http.put<User>(`${this.baseUrl}/${id}`, payload);
  }

  updateStatus(id: number, active: boolean): Observable<User> {
    return this.http.patch<User>(`${this.baseUrl}/${id}/status`, { active });
  }

  resetPassword(id: number, payload: ResetPasswordRequest): Observable<{ message: string }> {
    return this.http.patch<{ message: string }>(`${this.baseUrl}/${id}/reset-password`, payload);
  }
}
