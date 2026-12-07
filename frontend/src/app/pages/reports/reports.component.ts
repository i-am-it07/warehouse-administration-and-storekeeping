import { Component, OnInit, ViewChild, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { forkJoin } from 'rxjs';
import { MatTabsModule } from '@angular/material/tabs';
import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { MatPaginator, MatPaginatorModule } from '@angular/material/paginator';
import { MatSort, MatSortModule } from '@angular/material/sort';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import {
  Item,
  LowStockAlert,
  MovementType,
  StockLevel,
  StockMovement,
  Warehouse
} from '../../models/warehouse.models';
import { ReportService } from '../../services/report.service';
import { ItemService } from '../../services/item.service';
import { WarehouseService } from '../../services/warehouse.service';
import { StatusBadgeComponent } from '../../shared/components/status-badge/status-badge.component';
import { extractApiErrorMessage, formatIsoDate } from '../../core/utils/api-error.util';

@Component({
  selector: 'app-reports',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatTabsModule,
    MatTableModule,
    MatPaginatorModule,
    MatSortModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatDatepickerModule,
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule,
    StatusBadgeComponent
  ],
  template: `
    <div class="page-header">
      <div>
        <h1 class="page-title">Inventory Reports</h1>
        <p class="page-subtitle">Real-time stock balances, movement audit history, and low-stock monitoring</p>
      </div>
    </div>

    <div *ngIf="errorMessage()" class="error-banner">
      <mat-icon>error_outline</mat-icon>
      <span>{{ errorMessage() }}</span>
    </div>

    <div class="enterprise-card">
      <div *ngIf="loading()" class="loading-container">
        <mat-spinner diameter="40"></mat-spinner>
      </div>

      <mat-tab-group *ngIf="!loading()" [(selectedIndex)]="selectedTabIndex">
        <!-- REPORT 1: STOCK BY ITEM / WAREHOUSE -->
        <mat-tab label="Stock by Item / Warehouse">
          <div class="tab-body">
            <div class="table-toolbar">
              <mat-form-field appearance="outline" class="search-field compact-field">
                <mat-label>Search</mat-label>
                <mat-icon matPrefix>search</mat-icon>
                <input matInput [(ngModel)]="stockSearch" (ngModelChange)="fetchStockReport()" placeholder="Item, category, or warehouse..." />
              </mat-form-field>

              <mat-form-field appearance="outline" class="filter-field compact-field">
                <mat-label>Item</mat-label>
                <mat-select [(ngModel)]="stockItemId" (ngModelChange)="fetchStockReport()">
                  <mat-option [value]="null">All Items</mat-option>
                  <mat-option *ngFor="let i of items()" [value]="i.itemId">{{ i.itemName }}</mat-option>
                </mat-select>
              </mat-form-field>

              <mat-form-field appearance="outline" class="filter-field compact-field">
                <mat-label>Warehouse</mat-label>
                <mat-select [(ngModel)]="stockWarehouseId" (ngModelChange)="fetchStockReport()">
                  <mat-option [value]="null">All Warehouses</mat-option>
                  <mat-option *ngFor="let w of warehouses()" [value]="w.warehouseId">{{ w.warehouseName }}</mat-option>
                </mat-select>
              </mat-form-field>
            </div>

            <div class="table-wrapper">
              <table mat-table [dataSource]="stockDataSource" matSort #stockSort="matSort" class="full-width-table">
                <ng-container matColumnDef="itemName">
                  <th mat-header-cell *matHeaderCellDef mat-sort-header>Item Name</th>
                  <td mat-cell *matCellDef="let row"><strong>{{ row.itemName }}</strong></td>
                </ng-container>

                <ng-container matColumnDef="warehouseName">
                  <th mat-header-cell *matHeaderCellDef mat-sort-header>Warehouse</th>
                  <td mat-cell *matCellDef="let row">{{ row.warehouseName }}</td>
                </ng-container>

                <ng-container matColumnDef="totalReceipts">
                  <th mat-header-cell *matHeaderCellDef mat-sort-header>Total Receipts</th>
                  <td mat-cell *matCellDef="let row" class="numeric-cell">{{ row.totalReceipts }}</td>
                </ng-container>

                <ng-container matColumnDef="totalIssues">
                  <th mat-header-cell *matHeaderCellDef mat-sort-header>Total Issues</th>
                  <td mat-cell *matCellDef="let row" class="numeric-cell">{{ row.totalIssues }}</td>
                </ng-container>

                <ng-container matColumnDef="availableStock">
                  <th mat-header-cell *matHeaderCellDef mat-sort-header>Available Stock</th>
                  <td mat-cell *matCellDef="let row" class="numeric-cell"><strong>{{ row.availableStock }}</strong> {{ row.unit }}</td>
                </ng-container>

                <ng-container matColumnDef="stockValue">
                  <th mat-header-cell *matHeaderCellDef mat-sort-header>Stock Value</th>
                  <td mat-cell *matCellDef="let row" class="numeric-cell">{{ row.stockValue | currency:'USD':'symbol':'1.2-2' }}</td>
                </ng-container>

                <ng-container matColumnDef="status">
                  <th mat-header-cell *matHeaderCellDef mat-sort-header>Status</th>
                  <td mat-cell *matCellDef="let row"><app-status-badge [status]="row.status"></app-status-badge></td>
                </ng-container>

                <tr mat-header-row *matHeaderRowDef="stockColumns"></tr>
                <tr mat-row *matRowDef="let row; columns: stockColumns;"></tr>
              </table>

              <div *ngIf="stockDataSource.data.length === 0" class="empty-state">
                <mat-icon>inventory</mat-icon>
                <p>No stock balances found.</p>
              </div>
              <mat-paginator #stockPaginator [pageSizeOptions]="[10, 25, 50]" showFirstLastButtons></mat-paginator>
            </div>
          </div>
        </mat-tab>

        <!-- REPORT 2: MOVEMENT HISTORY -->
        <mat-tab label="Movement History">
          <div class="tab-body">
            <div class="table-toolbar">
              <mat-form-field appearance="outline" class="search-field compact-field">
                <mat-label>Search</mat-label>
                <mat-icon matPrefix>search</mat-icon>
                <input matInput [(ngModel)]="movSearch" (ngModelChange)="fetchMovementReport()" placeholder="Reference, item, warehouse..." />
              </mat-form-field>

              <mat-form-field appearance="outline" class="filter-field compact-field">
                <mat-label>Item</mat-label>
                <mat-select [(ngModel)]="movItemId" (ngModelChange)="fetchMovementReport()">
                  <mat-option [value]="null">All Items</mat-option>
                  <mat-option *ngFor="let i of items()" [value]="i.itemId">{{ i.itemName }}</mat-option>
                </mat-select>
              </mat-form-field>

              <mat-form-field appearance="outline" class="filter-field compact-field">
                <mat-label>Warehouse</mat-label>
                <mat-select [(ngModel)]="movWarehouseId" (ngModelChange)="fetchMovementReport()">
                  <mat-option [value]="null">All Warehouses</mat-option>
                  <mat-option *ngFor="let w of warehouses()" [value]="w.warehouseId">{{ w.warehouseName }}</mat-option>
                </mat-select>
              </mat-form-field>

              <mat-form-field appearance="outline" class="filter-field compact-field">
                <mat-label>Type</mat-label>
                <mat-select [(ngModel)]="movType" (ngModelChange)="fetchMovementReport()">
                  <mat-option value="">All</mat-option>
                  <mat-option value="RECEIPT">RECEIPT</mat-option>
                  <mat-option value="ISSUE">ISSUE</mat-option>
                </mat-select>
              </mat-form-field>

              <mat-form-field appearance="outline" class="date-field compact-field">
                <mat-label>From Date</mat-label>
                <input matInput [matDatepicker]="rFrom" [(ngModel)]="movStartDate" (dateChange)="fetchMovementReport()" />
                <mat-datepicker-toggle matIconSuffix [for]="rFrom"></mat-datepicker-toggle>
                <mat-datepicker #rFrom></mat-datepicker>
              </mat-form-field>

              <mat-form-field appearance="outline" class="date-field compact-field">
                <mat-label>To Date</mat-label>
                <input matInput [matDatepicker]="rTo" [(ngModel)]="movEndDate" (dateChange)="fetchMovementReport()" />
                <mat-datepicker-toggle matIconSuffix [for]="rTo"></mat-datepicker-toggle>
                <mat-datepicker #rTo></mat-datepicker>
              </mat-form-field>
            </div>

            <div class="table-wrapper">
              <table mat-table [dataSource]="movementDataSource" matSort #movSort="matSort" class="full-width-table">
                <ng-container matColumnDef="movementDate">
                  <th mat-header-cell *matHeaderCellDef mat-sort-header>Date</th>
                  <td mat-cell *matCellDef="let row">{{ row.movementDate | date:'MMM d, y' }}</td>
                </ng-container>

                <ng-container matColumnDef="referenceNo">
                  <th mat-header-cell *matHeaderCellDef mat-sort-header>Reference No.</th>
                  <td mat-cell *matCellDef="let row" class="mono">{{ row.referenceNo }}</td>
                </ng-container>

                <ng-container matColumnDef="itemName">
                  <th mat-header-cell *matHeaderCellDef mat-sort-header>Item</th>
                  <td mat-cell *matCellDef="let row"><strong>{{ row.itemName }}</strong></td>
                </ng-container>

                <ng-container matColumnDef="warehouseName">
                  <th mat-header-cell *matHeaderCellDef mat-sort-header>Warehouse</th>
                  <td mat-cell *matCellDef="let row">{{ row.warehouseName }}</td>
                </ng-container>

                <ng-container matColumnDef="movementType">
                  <th mat-header-cell *matHeaderCellDef mat-sort-header>Type</th>
                  <td mat-cell *matCellDef="let row"><app-status-badge [status]="row.movementType"></app-status-badge></td>
                </ng-container>

                <ng-container matColumnDef="quantity">
                  <th mat-header-cell *matHeaderCellDef mat-sort-header>Quantity</th>
                  <td mat-cell *matCellDef="let row" class="numeric-cell">{{ row.quantity }} {{ row.unit }}</td>
                </ng-container>

                <tr mat-header-row *matHeaderRowDef="movementColumns"></tr>
                <tr mat-row *matRowDef="let row; columns: movementColumns;"></tr>
              </table>

              <div *ngIf="movementDataSource.data.length === 0" class="empty-state">
                <mat-icon>swap_horiz</mat-icon>
                <p>No movement records match the selected filters.</p>
              </div>
              <mat-paginator #movPaginator [pageSizeOptions]="[10, 25, 50]" showFirstLastButtons></mat-paginator>
            </div>
          </div>
        </mat-tab>

        <!-- REPORT 3: LOW-STOCK REPORT -->
        <mat-tab label="Low-Stock Report">
          <div class="tab-body">
            <div class="table-toolbar">
              <mat-form-field appearance="outline" class="search-field compact-field">
                <mat-label>Search low-stock items</mat-label>
                <mat-icon matPrefix>search</mat-icon>
                <input matInput [(ngModel)]="lowSearch" (ngModelChange)="fetchLowStockReport()" placeholder="Item or warehouse..." />
              </mat-form-field>

              <mat-form-field appearance="outline" class="filter-field compact-field">
                <mat-label>Warehouse</mat-label>
                <mat-select [(ngModel)]="lowWarehouseId" (ngModelChange)="fetchLowStockReport()">
                  <mat-option [value]="null">All Warehouses</mat-option>
                  <mat-option *ngFor="let w of warehouses()" [value]="w.warehouseId">{{ w.warehouseName }}</mat-option>
                </mat-select>
              </mat-form-field>

              <mat-form-field appearance="outline" class="filter-field compact-field">
                <mat-label>Stock Status</mat-label>
                <mat-select [(ngModel)]="lowStatus" (ngModelChange)="fetchLowStockReport()">
                  <mat-option value="">All Alerts</mat-option>
                  <mat-option value="LOW">LOW</mat-option>
                  <mat-option value="CRITICAL">CRITICAL</mat-option>
                </mat-select>
              </mat-form-field>
            </div>

            <div class="table-wrapper">
              <table mat-table [dataSource]="lowStockDataSource" matSort #lowSort="matSort" class="full-width-table">
                <ng-container matColumnDef="itemName">
                  <th mat-header-cell *matHeaderCellDef mat-sort-header>Item Name</th>
                  <td mat-cell *matCellDef="let row"><strong>{{ row.itemName }}</strong></td>
                </ng-container>

                <ng-container matColumnDef="warehouseName">
                  <th mat-header-cell *matHeaderCellDef mat-sort-header>Warehouse</th>
                  <td mat-cell *matCellDef="let row">{{ row.warehouseName }}</td>
                </ng-container>

                <ng-container matColumnDef="availableQuantity">
                  <th mat-header-cell *matHeaderCellDef mat-sort-header>Available Quantity</th>
                  <td mat-cell *matCellDef="let row" class="numeric-cell"><strong>{{ row.availableQuantity }}</strong> {{ row.unit }}</td>
                </ng-container>

                <ng-container matColumnDef="reorderLevel">
                  <th mat-header-cell *matHeaderCellDef mat-sort-header>Reorder Level</th>
                  <td mat-cell *matCellDef="let row" class="numeric-cell">{{ row.reorderLevel }}</td>
                </ng-container>

                <ng-container matColumnDef="status">
                  <th mat-header-cell *matHeaderCellDef mat-sort-header>Stock Status</th>
                  <td mat-cell *matCellDef="let row"><app-status-badge [status]="row.status"></app-status-badge></td>
                </ng-container>

                <tr mat-header-row *matHeaderRowDef="lowStockColumns"></tr>
                <tr mat-row *matRowDef="let row; columns: lowStockColumns;"></tr>
              </table>

              <div *ngIf="lowStockDataSource.data.length === 0" class="empty-state">
                <mat-icon>check_circle_outline</mat-icon>
                <p>No items are currently below their reorder level.</p>
              </div>
              <mat-paginator #lowPaginator [pageSizeOptions]="[10, 25, 50]" showFirstLastButtons></mat-paginator>
            </div>
          </div>
        </mat-tab>
      </mat-tab-group>
    </div>
  `,
  styles: [`
    .tab-body { padding-top: 18px; }
    .date-field { flex: 0 1 165px; min-width: 150px; }
    .mono { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 12px; color: #475569; }
  `]
})
export class ReportsComponent implements OnInit {
  private readonly reportService = inject(ReportService);
  private readonly itemService = inject(ItemService);
  private readonly warehouseService = inject(WarehouseService);
  private readonly route = inject(ActivatedRoute);

  selectedTabIndex = 0;
  readonly loading = signal(true);
  readonly errorMessage = signal<string | null>(null);
  readonly items = signal<Item[]>([]);
  readonly warehouses = signal<Warehouse[]>([]);

  readonly stockColumns = ['itemName', 'warehouseName', 'totalReceipts', 'totalIssues', 'availableStock', 'stockValue', 'status'];
  readonly stockDataSource = new MatTableDataSource<StockLevel>([]);

  readonly movementColumns = ['movementDate', 'referenceNo', 'itemName', 'warehouseName', 'movementType', 'quantity'];
  readonly movementDataSource = new MatTableDataSource<StockMovement>([]);

  readonly lowStockColumns = ['itemName', 'warehouseName', 'availableQuantity', 'reorderLevel', 'status'];
  readonly lowStockDataSource = new MatTableDataSource<LowStockAlert>([]);

  stockSearch = '';
  stockItemId: number | null = null;
  stockWarehouseId: number | null = null;

  movSearch = '';
  movItemId: number | null = null;
  movWarehouseId: number | null = null;
  movType: MovementType | '' = '';
  movStartDate: Date | null = null;
  movEndDate: Date | null = null;

  lowSearch = '';
  lowWarehouseId: number | null = null;
  lowStatus = '';

  @ViewChild('stockPaginator') set stockPaginator(p: MatPaginator) { if (p) this.stockDataSource.paginator = p; }
  @ViewChild('stockSort') set stockSort(s: MatSort) { if (s) this.stockDataSource.sort = s; }
  @ViewChild('movPaginator') set movPaginator(p: MatPaginator) { if (p) this.movementDataSource.paginator = p; }
  @ViewChild('movSort') set movSort(s: MatSort) { if (s) this.movementDataSource.sort = s; }
  @ViewChild('lowPaginator') set lowPaginator(p: MatPaginator) { if (p) this.lowStockDataSource.paginator = p; }
  @ViewChild('lowSort') set lowSort(s: MatSort) { if (s) this.lowStockDataSource.sort = s; }

  ngOnInit(): void {
    this.route.queryParams.subscribe(params => {
      if (params['tab'] === 'low-stock') this.selectedTabIndex = 2;
      else if (params['tab'] === 'movements') this.selectedTabIndex = 1;
    });

    this.loading.set(true);
    forkJoin({
      items: this.itemService.getAll(),
      warehouses: this.warehouseService.getAll(),
      stock: this.reportService.getStockByItemReport(),
      movements: this.reportService.getMovementReport(),
      lowStock: this.reportService.getLowStockReport()
    }).subscribe({
      next: ({ items, warehouses, stock, movements, lowStock }) => {
        this.items.set(items);
        this.warehouses.set(warehouses);
        this.stockDataSource.data = stock;
        this.movementDataSource.data = movements;
        this.lowStockDataSource.data = lowStock;
        this.loading.set(false);
      },
      error: err => {
        this.errorMessage.set(extractApiErrorMessage(err));
        this.loading.set(false);
      }
    });
  }

  fetchStockReport(): void {
    this.reportService.getStockByItemReport(this.stockItemId, this.stockWarehouseId, this.stockSearch).subscribe({
      next: rows => this.stockDataSource.data = rows,
      error: err => this.errorMessage.set(extractApiErrorMessage(err))
    });
  }

  fetchMovementReport(): void {
    this.reportService.getMovementReport({
      itemId: this.movItemId,
      warehouseId: this.movWarehouseId,
      movementType: this.movType,
      startDate: this.movStartDate ? formatIsoDate(this.movStartDate) : null,
      endDate: this.movEndDate ? formatIsoDate(this.movEndDate) : null,
      search: this.movSearch
    }).subscribe({
      next: rows => this.movementDataSource.data = rows,
      error: err => this.errorMessage.set(extractApiErrorMessage(err))
    });
  }

  fetchLowStockReport(): void {
    this.reportService.getLowStockReport(this.lowWarehouseId, this.lowStatus, this.lowSearch).subscribe({
      next: rows => this.lowStockDataSource.data = rows,
      error: err => this.errorMessage.set(extractApiErrorMessage(err))
    });
  }
}
