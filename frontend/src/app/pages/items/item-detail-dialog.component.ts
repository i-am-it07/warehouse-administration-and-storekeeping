import { Component, Inject, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { Item, StockLevel } from '../../models/warehouse.models';
import { StockService } from '../../services/stock.service';
import { StatusBadgeComponent } from '../../shared/components/status-badge/status-badge.component';

@Component({
  selector: 'app-item-detail-dialog',
  standalone: true,
  imports: [CommonModule, MatDialogModule, MatButtonModule, MatProgressSpinnerModule, StatusBadgeComponent],
  template: `
    <h2 mat-dialog-title>{{ item.itemName }}</h2>
    <mat-dialog-content class="detail-body">
      <div class="meta-grid">
        <div><span class="lbl">Category</span><div class="val">{{ item.categoryName }}</div></div>
        <div><span class="lbl">Unit</span><div class="val">{{ item.unit }}</div></div>
        <div><span class="lbl">Reorder Level</span><div class="val">{{ item.reorderLevel }}</div></div>
        <div><span class="lbl">Unit Price</span><div class="val">{{ item.unitPrice | currency:'USD':'symbol':'1.2-2' }}</div></div>
        <div><span class="lbl">Total Available Stock</span><div class="val highlight">{{ item.totalAvailableStock ?? 0 }} {{ item.unit }}</div></div>
      </div>

      <h3 class="sub-heading">Warehouse Stock Breakdown</h3>
      <div *ngIf="loading()" class="loading-container"><mat-spinner diameter="32"></mat-spinner></div>
      <div *ngIf="!loading() && stockRows().length === 0" class="no-stock">
        No stock movements recorded for this item yet.
      </div>
      <table *ngIf="!loading() && stockRows().length > 0" class="breakdown-table">
        <thead>
          <tr>
            <th>Warehouse</th>
            <th class="num">Receipts</th>
            <th class="num">Issues</th>
            <th class="num">Available</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          <tr *ngFor="let row of stockRows()">
            <td>{{ row.warehouseName }}</td>
            <td class="num">{{ row.totalReceipts }}</td>
            <td class="num">{{ row.totalIssues }}</td>
            <td class="num"><strong>{{ row.availableStock }}</strong></td>
            <td><app-status-badge [status]="row.status"></app-status-badge></td>
          </tr>
        </tbody>
      </table>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-flat-button color="primary" (click)="dialogRef.close()">Close</button>
    </mat-dialog-actions>
  `,
  styles: [`
    .detail-body { min-width: 480px; }
    .meta-grid {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 14px;
      background: #f8fafc;
      padding: 14px;
      border-radius: 8px;
      border: 1px solid #e2e8f0;
      margin-bottom: 18px;
    }
    .lbl { font-size: 11px; text-transform: uppercase; color: #64748b; font-weight: 600; }
    .val { font-size: 14px; font-weight: 600; color: #1e293b; margin-top: 2px; }
    .val.highlight { color: #356ac3; }
    .sub-heading { font-size: 14px; font-weight: 700; color: #1f3864; margin: 0 0 10px; }
    .breakdown-table { width: 100%; border-collapse: collapse; }
    .breakdown-table th { text-align: left; font-size: 12px; color: #64748b; padding: 8px; border-bottom: 1px solid #e2e8f0; }
    .breakdown-table td { font-size: 13px; padding: 8px; border-bottom: 1px solid #f1f5f9; }
    .breakdown-table .num { text-align: right; font-variant-numeric: tabular-nums; }
    .no-stock { color: #64748b; font-size: 13px; padding: 12px 0; }
    @media (max-width: 560px) {
      .detail-body { min-width: 260px; }
      .meta-grid { grid-template-columns: 1fr 1fr; }
    }
  `]
})
export class ItemDetailDialogComponent implements OnInit {
  private readonly stockService = inject(StockService);
  readonly loading = signal(true);
  readonly stockRows = signal<StockLevel[]>([]);

  constructor(
    public readonly dialogRef: MatDialogRef<ItemDetailDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public readonly item: Item
  ) {}

  ngOnInit(): void {
    if (!this.item.itemId) {
      this.loading.set(false);
      return;
    }
    this.stockService.getStockLevels(this.item.itemId).subscribe({
      next: rows => {
        this.stockRows.set(rows);
        this.loading.set(false);
      },
      error: () => this.loading.set(false)
    });
  }
}
