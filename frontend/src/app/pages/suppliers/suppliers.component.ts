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
import { Supplier } from '../../models/warehouse.models';
import { SupplierService } from '../../services/supplier.service';
import { NotificationService } from '../../services/notification.service';
import { ConfirmDialogComponent } from '../../shared/components/confirm-dialog/confirm-dialog.component';
import { SupplierDialogComponent } from './supplier-dialog.component';
import { extractApiErrorMessage } from '../../core/utils/api-error.util';

@Component({
  selector: 'app-suppliers',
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
        <h1 class="page-title">Suppliers</h1>
        <p class="page-subtitle">Manage vendor directory, contacts, and procurement sources</p>
      </div>
      <button mat-flat-button class="btn-primary-navy" (click)="openDialog()">
        <mat-icon>add</mat-icon>
        Add Supplier
      </button>
    </div>

    <div *ngIf="errorMessage()" class="error-banner">
      <mat-icon>error_outline</mat-icon>
      <span>{{ errorMessage() }}</span>
    </div>

    <div class="enterprise-card">
      <div class="table-toolbar">
        <mat-form-field appearance="outline" class="search-field compact-field">
          <mat-label>Search suppliers</mat-label>
          <mat-icon matPrefix>search</mat-icon>
          <input matInput [(ngModel)]="searchTerm" (ngModelChange)="applyFilter()" placeholder="Filter by supplier, contact, or email..." />
        </mat-form-field>
      </div>

      <div *ngIf="loading()" class="loading-container">
        <mat-spinner diameter="40"></mat-spinner>
      </div>

      <div *ngIf="!loading()" class="table-wrapper">
        <table mat-table [dataSource]="dataSource" matSort class="full-width-table">
          <ng-container matColumnDef="supplierName">
            <th mat-header-cell *matHeaderCellDef mat-sort-header>Supplier Name</th>
            <td mat-cell *matCellDef="let row"><strong>{{ row.supplierName }}</strong></td>
          </ng-container>

          <ng-container matColumnDef="contactPerson">
            <th mat-header-cell *matHeaderCellDef mat-sort-header>Contact Person</th>
            <td mat-cell *matCellDef="let row">{{ row.contactPerson }}</td>
          </ng-container>

          <ng-container matColumnDef="phone">
            <th mat-header-cell *matHeaderCellDef mat-sort-header>Phone</th>
            <td mat-cell *matCellDef="let row">{{ row.phone }}</td>
          </ng-container>

          <ng-container matColumnDef="email">
            <th mat-header-cell *matHeaderCellDef mat-sort-header>Email</th>
            <td mat-cell *matCellDef="let row">{{ row.email }}</td>
          </ng-container>

          <ng-container matColumnDef="actions">
            <th mat-header-cell *matHeaderCellDef>Actions</th>
            <td mat-cell *matCellDef="let row">
              <button mat-icon-button color="primary" matTooltip="Edit supplier" (click)="openDialog(row)">
                <mat-icon>edit</mat-icon>
              </button>
              <button mat-icon-button color="warn" matTooltip="Delete supplier" (click)="deleteSupplier(row)">
                <mat-icon>delete</mat-icon>
              </button>
            </td>
          </ng-container>

          <tr mat-header-row *matHeaderRowDef="displayedColumns"></tr>
          <tr mat-row *matRowDef="let row; columns: displayedColumns;"></tr>
        </table>

        <div *ngIf="dataSource.filteredData.length === 0" class="empty-state">
          <mat-icon>groups</mat-icon>
          <p>No suppliers found.</p>
        </div>

        <mat-paginator [pageSizeOptions]="[10, 25, 50]" showFirstLastButtons></mat-paginator>
      </div>
    </div>
  `
})
export class SuppliersComponent implements OnInit {
  private readonly supplierService = inject(SupplierService);
  private readonly notification = inject(NotificationService);
  private readonly dialog = inject(MatDialog);

  readonly displayedColumns = ['supplierName', 'contactPerson', 'phone', 'email', 'actions'];
  readonly dataSource = new MatTableDataSource<Supplier>([]);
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
    this.loadSuppliers();
  }

  loadSuppliers(): void {
    this.loading.set(true);
    this.errorMessage.set(null);
    this.supplierService.getAll().subscribe({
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

  openDialog(supplier?: Supplier): void {
    const ref = this.dialog.open(SupplierDialogComponent, {
      width: '460px',
      data: supplier ?? null
    });
    ref.afterClosed().subscribe(saved => {
      if (saved) this.loadSuppliers();
    });
  }

  deleteSupplier(supplier: Supplier): void {
    if (!supplier.supplierId) return;
    const ref = this.dialog.open(ConfirmDialogComponent, {
      width: '400px',
      data: {
        title: 'Delete Supplier',
        message: `Delete "${supplier.supplierName}"? Suppliers referenced by stock receipts cannot be deleted.`
      }
    });
    ref.afterClosed().subscribe(confirmed => {
      if (!confirmed || !supplier.supplierId) return;
      this.supplierService.delete(supplier.supplierId).subscribe({
        next: () => {
          this.notification.success('Supplier deleted successfully.');
          this.loadSuppliers();
        },
        error: err => this.notification.error(extractApiErrorMessage(err))
      });
    });
  }
}
