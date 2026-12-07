import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { Item } from '../models/warehouse.models';

@Injectable({ providedIn: 'root' })
export class ItemService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/items`;

  getAll(search?: string, categoryId?: number | null): Observable<Item[]> {
    let params = new HttpParams();
    if (search && search.trim()) {
      params = params.set('search', search.trim());
    }
    if (categoryId != null) {
      params = params.set('categoryId', categoryId);
    }
    return this.http.get<Item[]>(this.baseUrl, { params });
  }

  getById(id: number): Observable<Item> {
    return this.http.get<Item>(`${this.baseUrl}/${id}`);
  }

  create(payload: Item): Observable<Item> {
    return this.http.post<Item>(this.baseUrl, payload);
  }

  update(id: number, payload: Item): Observable<Item> {
    return this.http.put<Item>(`${this.baseUrl}/${id}`, payload);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }
}
