import { Component, OnInit, ViewChild, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { MatPaginator, MatPaginatorModule } from '@angular/material/paginator';
import { MatSort, MatSortModule } from '@angular/material/sort';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Warehouse } from '../../models/warehouse.models';
import { WarehouseService } from '../../services/warehouse.service';
import { NotificationService } from '../../services/notification.service';
import { ConfirmDialogComponent } from '../../shared/components/confirm-dialog/confirm-dialog.component';
import { WarehouseDialogComponent } from './warehouse-dialog.component';
import { extractApiErrorMessage } from '../../core/utils/api-error.util';

@Component({
  selector: 'app-warehouses',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatTableModule,
    MatPaginatorModule,
    MatSortModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    MatDialogModule,
    MatProgressSpinnerModule,
    MatTooltipModule
  ],
  template: `
    <div class="page-header">
      <div>
        <h1 class="page-title">Warehouses</h1>
        <p class="page-subtitle">Manage storage facilities, locations, and unit capacities</p>
      </div>
      <button mat-flat-button class="btn-primary-navy" (click)="openDialog()">
        <mat-icon>add</mat-icon>
        Add Warehouse
      </button>
    </div>

    <div *ngIf="errorMessage()" class="error-banner">
      <mat-icon>error_outline</mat-icon>
      <span>{{ errorMessage() }}</span>
    </div>

    <div class="enterprise-card">
      <div class="table-toolbar">
        <mat-form-field appearance="outline" class="search-field compact-field">
          <mat-label>Search warehouses</mat-label>
          <mat-icon matPrefix>search</mat-icon>
          <input matInput [(ngModel)]="searchTerm" (ngModelChange)="applyFilter()" placeholder="Filter by name or location..." />
        </mat-form-field>
      </div>

      <div *ngIf="loading()" class="loading-container">
        <mat-spinner diameter="40"></mat-spinner>
      </div>

      <div *ngIf="!loading()" class="table-wrapper">
        <table mat-table [dataSource]="dataSource" matSort class="full-width-table">
          <ng-container matColumnDef="warehouseName">
            <th mat-header-cell *matHeaderCellDef mat-sort-header>Warehouse Name</th>
            <td mat-cell *matCellDef="let row"><strong>{{ row.warehouseName }}</strong></td>
          </ng-container>

          <ng-container matColumnDef="location">
            <th mat-header-cell *matHeaderCellDef mat-sort-header>Location</th>
            <td mat-cell *matCellDef="let row">{{ row.location }}</td>
          </ng-container>

          <ng-container matColumnDef="capacity">
            <th mat-header-cell *matHeaderCellDef mat-sort-header>Capacity</th>
            <td mat-cell *matCellDef="let row" class="numeric-cell">{{ row.capacity | number }}</td>
          </ng-container>

          <ng-container matColumnDef="currentStockUnits">
            <th mat-header-cell *matHeaderCellDef mat-sort-header>Current Stock Units</th>
            <td mat-cell *matCellDef="let row" class="numeric-cell">{{ (row.currentStockUnits ?? 0) | number }}</td>
          </ng-container>

          <ng-container matColumnDef="actions">
            <th mat-header-cell *matHeaderCellDef>Actions</th>
            <td mat-cell *matCellDef="let row">
              <button mat-icon-button color="primary" matTooltip="Edit warehouse" (click)="openDialog(row)">
                <mat-icon>edit</mat-icon>
              </button>
              <button mat-icon-button color="warn" matTooltip="Delete warehouse" (click)="deleteWarehouse(row)">
                <mat-icon>delete</mat-icon>
              </button>
            </td>
          </ng-container>

          <tr mat-header-row *matHeaderRowDef="displayedColumns"></tr>
          <tr mat-row *matRowDef="let row; columns: displayedColumns;"></tr>
        </table>

        <div *ngIf="dataSource.filteredData.length === 0" class="empty-state">
          <mat-icon>warehouse</mat-icon>
          <p>No warehouses found.</p>
        </div>

        <mat-paginator [pageSizeOptions]="[10, 25, 50]" showFirstLastButtons></mat-paginator>
      </div>
    </div>
  `
})
export class WarehousesComponent implements OnInit {
  private readonly warehouseService = inject(WarehouseService);
  private readonly notification = inject(NotificationService);
  private readonly dialog = inject(MatDialog);

  readonly displayedColumns = ['warehouseName', 'location', 'capacity', 'currentStockUnits', 'actions'];
  readonly dataSource = new MatTableDataSource<Warehouse>([]);
  readonly loading = signal(true);
  readonly errorMessage = signal<string | null>(null);
  searchTerm = '';

  @ViewChild(MatPaginator) set paginator(p: MatPaginator) {
    if (p) this.dataSource.paginator = p;
  }
  @ViewChild(MatSort) set sort(s: MatSort) {
    if (s) this.dataSource.sort = s;
  }

  ngOnInit(): void {
    this.loadWarehouses();
  }

  loadWarehouses(): void {
    this.loading.set(true);
    this.errorMessage.set(null);
    this.warehouseService.getAll().subscribe({
      next: rows => {
        this.dataSource.data = rows;
        this.applyFilter();
        this.loading.set(false);
      },
      error: err => {
        this.errorMessage.set(extractApiErrorMessage(err));
        this.loading.set(false);
      }
    });
  }

  applyFilter(): void {
    this.dataSource.filter = this.searchTerm.trim().toLowerCase();
    if (this.dataSource.paginator) {
      this.dataSource.paginator.firstPage();
    }
  }

  openDialog(warehouse?: Warehouse): void {
    const ref = this.dialog.open(WarehouseDialogComponent, {
      width: '450px',
      data: warehouse ?? null
    });
    ref.afterClosed().subscribe(saved => {
      if (saved) this.loadWarehouses();
    });
  }

  deleteWarehouse(warehouse: Warehouse): void {
    if (!warehouse.warehouseId) return;
    const ref = this.dialog.open(ConfirmDialogComponent, {
      width: '400px',
      data: {
        title: 'Delete Warehouse',
        message: `Delete "${warehouse.warehouseName}"? Warehouses with existing stock transactions cannot be deleted.`
      }
    });
    ref.afterClosed().subscribe(confirmed => {
      if (!confirmed || !warehouse.warehouseId) return;
      this.warehouseService.delete(warehouse.warehouseId).subscribe({
        next: () => {
          this.notification.success('Warehouse deleted successfully.');
          this.loadWarehouses();
        },
        error: err => this.notification.error(extractApiErrorMessage(err))
      });
    });
  }
}
