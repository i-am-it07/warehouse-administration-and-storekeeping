import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { MovementType, StockMovement } from '../models/warehouse.models';

export interface MovementFilter {
  itemId?: number | null;
  warehouseId?: number | null;
  movementType?: MovementType | '' | null;
  startDate?: string | null;
  endDate?: string | null;
  search?: string | null;
}

@Injectable({ providedIn: 'root' })
export class MovementService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/movements`;

  getMovements(filter: MovementFilter = {}): Observable<StockMovement[]> {
    let params = new HttpParams();
    if (filter.itemId != null) params = params.set('itemId', filter.itemId);
    if (filter.warehouseId != null) params = params.set('warehouseId', filter.warehouseId);
    if (filter.movementType) params = params.set('movementType', filter.movementType);
    if (filter.startDate) params = params.set('startDate', filter.startDate);
    if (filter.endDate) params = params.set('endDate', filter.endDate);
    if (filter.search && filter.search.trim()) params = params.set('search', filter.search.trim());
    return this.http.get<StockMovement[]>(this.baseUrl, { params });
  }
}
