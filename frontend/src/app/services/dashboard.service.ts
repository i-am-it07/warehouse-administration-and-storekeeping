import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import {
  DashboardSummary,
  LowStockAlert,
  StockIssue,
  StockMovement,
  StockReceipt
} from '../models/warehouse.models';

@Injectable({ providedIn: 'root' })
export class DashboardService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/dashboard`;

  getSummary(): Observable<DashboardSummary> {
    return this.http.get<DashboardSummary>(`${this.baseUrl}/summary`);
  }

  getRecentMovements(limit = 10): Observable<StockMovement[]> {
    const params = new HttpParams().set('limit', limit);
    return this.http.get<StockMovement[]>(`${this.baseUrl}/recent-movements`, { params });
  }

  getLowStockAlerts(): Observable<LowStockAlert[]> {
    return this.http.get<LowStockAlert[]>(`${this.baseUrl}/low-stock`);
  }

  getRecentReceipts(limit = 5): Observable<StockReceipt[]> {
    const params = new HttpParams().set('limit', limit);
    return this.http.get<StockReceipt[]>(`${this.baseUrl}/recent-receipts`, { params });
  }

  getRecentIssues(limit = 5): Observable<StockIssue[]> {
    const params = new HttpParams().set('limit', limit);
    return this.http.get<StockIssue[]>(`${this.baseUrl}/recent-issues`, { params });
  }
}
