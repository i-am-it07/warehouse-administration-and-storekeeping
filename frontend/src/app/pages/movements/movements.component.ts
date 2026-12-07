import { Component, OnInit, ViewChild, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { forkJoin } from 'rxjs';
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
import { Item, MovementType, StockMovement, Warehouse } from '../../models/warehouse.models';
import { MovementService } from '../../services/movement.service';
import { ItemService } from '../../services/item.service';
import { WarehouseService } from '../../services/warehouse.service';
import { StatusBadgeComponent } from '../../shared/components/status-badge/status-badge.component';
import { extractApiErrorMessage, formatIsoDate } from '../../core/utils/api-error.util';

@Component({
  selector: 'app-movements',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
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
        <h1 class="page-title">Stock Movement History</h1>
        <p class="page-subtitle">Immutable, append-only audit ledger of all stock receipts and issues</p>
      </div>
    </div>

    <div *ngIf="errorMessage()" class="error-banner">
      <mat-icon>error_outline</mat-icon>
      <span>{{ errorMessage() }}</span>
    </div>

    <div class="enterprise-card">
      <div class="table-toolbar">
        <mat-form-field appearance="outline" class="search-field compact-field">
          <mat-label>Search</mat-label>
          <mat-icon matPrefix>search</mat-icon>
          <input matInput [(ngModel)]="searchTerm" (ngModelChange)="fetchMovements()" placeholder="Reference no., item, or warehouse..." />
        </mat-form-field>

        <mat-form-field appearance="outline" class="filter-field compact-field">
          <mat-label>Item</mat-label>
          <mat-select [(ngModel)]="selectedItemId" (ngModelChange)="fetchMovements()">
            <mat-option [value]="null">All Items</mat-option>
            <mat-option *ngFor="let i of items()" [value]="i.itemId">{{ i.itemName }}</mat-option>
          </mat-select>
        </mat-form-field>

        <mat-form-field appearance="outline" class="filter-field compact-field">
          <mat-label>Warehouse</mat-label>
          <mat-select [(ngModel)]="selectedWarehouseId" (ngModelChange)="fetchMovements()">
            <mat-option [value]="null">All Warehouses</mat-option>
            <mat-option *ngFor="let w of warehouses()" [value]="w.warehouseId">{{ w.warehouseName }}</mat-option>
          </mat-select>
        </mat-form-field>

        <mat-form-field appearance="outline" class="filter-field compact-field">
          <mat-label>Movement Type</mat-label>
          <mat-select [(ngModel)]="selectedType" (ngModelChange)="fetchMovements()">
            <mat-option value="">All Types</mat-option>
            <mat-option value="RECEIPT">RECEIPT</mat-option>
            <mat-option value="ISSUE">ISSUE</mat-option>
          </mat-select>
        </mat-form-field>

        <mat-form-field appearance="outline" class="date-field compact-field">
          <mat-label>From Date</mat-label>
          <input matInput [matDatepicker]="fromPicker" [(ngModel)]="startDate" (dateChange)="fetchMovements()" />
          <mat-datepicker-toggle matIconSuffix [for]="fromPicker"></mat-datepicker-toggle>
          <mat-datepicker #fromPicker></mat-datepicker>
        </mat-form-field>

        <mat-form-field appearance="outline" class="date-field compact-field">
          <mat-label>To Date</mat-label>
          <input matInput [matDatepicker]="toPicker" [(ngModel)]="endDate" (dateChange)="fetchMovements()" />
          <mat-datepicker-toggle matIconSuffix [for]="toPicker"></mat-datepicker-toggle>
          <mat-datepicker #toPicker></mat-datepicker>
        </mat-form-field>

        <button mat-stroked-button (click)="clearFilters()">Clear</button>
      </div>

      <div *ngIf="loading()" class="loading-container">
        <mat-spinner diameter="40"></mat-spinner>
      </div>

      <div *ngIf="!loading()" class="table-wrapper">
        <table mat-table [dataSource]="dataSource" matSort class="full-width-table">
          <ng-container matColumnDef="movementDate">
            <th mat-header-cell *matHeaderCellDef mat-sort-header>Movement Date</th>
            <td mat-cell *matCellDef="let row">{{ row.movementDate | date:'MMM d, y' }}</td>
          </ng-container>

          <ng-container matColumnDef="referenceNo">
            <th mat-header-cell *matHeaderCellDef mat-sort-header>Reference Number</th>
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
            <th mat-header-cell *matHeaderCellDef mat-sort-header>Movement Type</th>
            <td mat-cell *matCellDef="let row"><app-status-badge [status]="row.movementType"></app-status-badge></td>
          </ng-container>

          <ng-container matColumnDef="quantity">
            <th mat-header-cell *matHeaderCellDef mat-sort-header>Quantity</th>
            <td mat-cell *matCellDef="let row" class="numeric-cell">
              <strong>{{ row.quantity }}</strong> {{ row.unit }}
            </td>
          </ng-container>

          <tr mat-header-row *matHeaderRowDef="displayedColumns"></tr>
          <tr mat-row *matRowDef="let row; columns: displayedColumns;"></tr>
        </table>

        <div *ngIf="dataSource.data.length === 0" class="empty-state">
          <mat-icon>swap_horiz</mat-icon>
          <p>No stock movements match the selected filters.</p>
        </div>

        <mat-paginator [pageSizeOptions]="[10, 25, 50]" showFirstLastButtons></mat-paginator>
      </div>
    </div>
  `,
  styles: [`
    .date-field { flex: 0 1 165px; min-width: 150px; }
    .mono { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 12px; color: #475569; }
  `]
})
export class MovementsComponent implements OnInit {
  private readonly movementService = inject(MovementService);
  private readonly itemService = inject(ItemService);
  private readonly warehouseService = inject(WarehouseService);

  readonly displayedColumns = ['movementDate', 'referenceNo', 'itemName', 'warehouseName', 'movementType', 'quantity'];
  readonly dataSource = new MatTableDataSource<StockMovement>([]);
  readonly items = signal<Item[]>([]);
  readonly warehouses = signal<Warehouse[]>([]);
  readonly loading = signal(true);
  readonly errorMessage = signal<string | null>(null);

  searchTerm = '';
  selectedItemId: number | null = null;
  selectedWarehouseId: number | null = null;
  selectedType: MovementType | '' = '';
  startDate: Date | null = null;
  endDate: Date | null = null;

  @ViewChild(MatPaginator) set paginator(p: MatPaginator) {
    if (p) this.dataSource.paginator = p;
  }
  @ViewChild(MatSort) set sort(s: MatSort) {
    if (s) this.dataSource.sort = s;
  }

  ngOnInit(): void {
    this.loading.set(true);
    forkJoin({
      items: this.itemService.getAll(),
      warehouses: this.warehouseService.getAll(),
      movements: this.movementService.getMovements()
    }).subscribe({
      next: ({ items, warehouses, movements }) => {
        this.items.set(items);
        this.warehouses.set(warehouses);
        this.dataSource.data = movements;
        this.loading.set(false);
      },
      error: err => {
        this.errorMessage.set(extractApiErrorMessage(err));
        this.loading.set(false);
      }
    });
  }

  fetchMovements(): void {
    this.errorMessage.set(null);
    this.movementService.getMovements({
      itemId: this.selectedItemId,
      warehouseId: this.selectedWarehouseId,
      movementType: this.selectedType,
      startDate: this.startDate ? formatIsoDate(this.startDate) : null,
      endDate: this.endDate ? formatIsoDate(this.endDate) : null,
      search: this.searchTerm
    }).subscribe({
      next: rows => {
        this.dataSource.data = rows;
        if (this.dataSource.paginator) {
          this.dataSource.paginator.firstPage();
        }
      },
      error: err => this.errorMessage.set(extractApiErrorMessage(err))
    });
  }

  clearFilters(): void {
    this.searchTerm = '';
    this.selectedItemId = null;
    this.selectedWarehouseId = null;
    this.selectedType = '';
    this.startDate = null;
    this.endDate = null;
    this.fetchMovements();
  }
}
