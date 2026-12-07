import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { StockIssue, StockIssueRequest } from '../models/warehouse.models';

@Injectable({ providedIn: 'root' })
export class StockIssueService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/stock-issues`;

  getAll(): Observable<StockIssue[]> {
    return this.http.get<StockIssue[]>(this.baseUrl);
  }

  getById(id: number): Observable<StockIssue> {
    return this.http.get<StockIssue>(`${this.baseUrl}/${id}`);
  }

  create(payload: StockIssueRequest): Observable<StockIssue> {
    return this.http.post<StockIssue>(this.baseUrl, payload);
  }
}
