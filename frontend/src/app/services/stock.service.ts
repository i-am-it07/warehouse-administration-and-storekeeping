import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { StockLevel } from '../models/warehouse.models';

@Injectable({ providedIn: 'root' })
export class StockService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/stock`;

  getStockLevels(itemId?: number | null, warehouseId?: number | null, search?: string): Observable<StockLevel[]> {
    let params = new HttpParams();
    if (itemId != null) params = params.set('itemId', itemId);
    if (warehouseId != null) params = params.set('warehouseId', warehouseId);
    if (search && search.trim()) params = params.set('search', search.trim());
    return this.http.get<StockLevel[]>(this.baseUrl, { params });
  }
}
