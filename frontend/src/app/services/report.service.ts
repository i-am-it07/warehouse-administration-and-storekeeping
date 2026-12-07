import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { LowStockAlert, StockLevel, StockMovement } from '../models/warehouse.models';
import { MovementFilter } from './movement.service';

@Injectable({ providedIn: 'root' })
export class ReportService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/reports`;

  getStockByItemReport(itemId?: number | null, warehouseId?: number | null, search?: string): Observable<StockLevel[]> {
    let params = new HttpParams();
    if (itemId != null) params = params.set('itemId', itemId);
    if (warehouseId != null) params = params.set('warehouseId', warehouseId);
    if (search && search.trim()) params = params.set('search', search.trim());
    return this.http.get<StockLevel[]>(`${this.baseUrl}/stock-by-item`, { params });
  }

  getMovementReport(filter: MovementFilter = {}): Observable<StockMovement[]> {
    let params = new HttpParams();
    if (filter.itemId != null) params = params.set('itemId', filter.itemId);
    if (filter.warehouseId != null) params = params.set('warehouseId', filter.warehouseId);
    if (filter.movementType) params = params.set('movementType', filter.movementType);
    if (filter.startDate) params = params.set('startDate', filter.startDate);
    if (filter.endDate) params = params.set('endDate', filter.endDate);
    if (filter.search && filter.search.trim()) params = params.set('search', filter.search.trim());
    return this.http.get<StockMovement[]>(`${this.baseUrl}/movements`, { params });
  }

  getLowStockReport(warehouseId?: number | null, status?: string | null, search?: string): Observable<LowStockAlert[]> {
    let params = new HttpParams();
    if (warehouseId != null) params = params.set('warehouseId', warehouseId);
    if (status && status.trim()) params = params.set('status', status.trim());
    if (search && search.trim()) params = params.set('search', search.trim());
    return this.http.get<LowStockAlert[]>(`${this.baseUrl}/low-stock`, { params });
  }
}
