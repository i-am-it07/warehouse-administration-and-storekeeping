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
import { Category } from '../../models/warehouse.models';
import { CategoryService } from '../../services/category.service';
import { NotificationService } from '../../services/notification.service';
import { ConfirmDialogComponent } from '../../shared/components/confirm-dialog/confirm-dialog.component';
import { CategoryDialogComponent } from './category-dialog.component';
import { extractApiErrorMessage } from '../../core/utils/api-error.util';

@Component({
  selector: 'app-categories',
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
        <h1 class="page-title">Categories</h1>
        <p class="page-subtitle">Organize inventory items into standardized product categories</p>
      </div>
      <button mat-flat-button class="btn-primary-navy" (click)="openDialog()">
        <mat-icon>add</mat-icon>
        Add Category
      </button>
    </div>

    <div *ngIf="errorMessage()" class="error-banner">
      <mat-icon>error_outline</mat-icon>
      <span>{{ errorMessage() }}</span>
    </div>

    <div class="enterprise-card">
      <div class="table-toolbar">
        <mat-form-field appearance="outline" class="search-field compact-field">
          <mat-label>Search categories</mat-label>
          <mat-icon matPrefix>search</mat-icon>
          <input matInput [(ngModel)]="searchTerm" (ngModelChange)="applyFilter()" placeholder="Filter by category name..." />
        </mat-form-field>
      </div>

      <div *ngIf="loading()" class="loading-container">
        <mat-spinner diameter="40"></mat-spinner>
      </div>

      <div *ngIf="!loading()" class="table-wrapper">
        <table mat-table [dataSource]="dataSource" matSort class="full-width-table">
          <ng-container matColumnDef="categoryId">
            <th mat-header-cell *matHeaderCellDef mat-sort-header>ID</th>
            <td mat-cell *matCellDef="let row" class="numeric-cell">#{{ row.categoryId }}</td>
          </ng-container>

          <ng-container matColumnDef="categoryName">
            <th mat-header-cell *matHeaderCellDef mat-sort-header>Category Name</th>
            <td mat-cell *matCellDef="let row"><strong>{{ row.categoryName }}</strong></td>
          </ng-container>

          <ng-container matColumnDef="itemCount">
            <th mat-header-cell *matHeaderCellDef mat-sort-header>Assigned Items</th>
            <td mat-cell *matCellDef="let row" class="numeric-cell">{{ row.itemCount ?? 0 }}</td>
          </ng-container>

          <ng-container matColumnDef="actions">
            <th mat-header-cell *matHeaderCellDef>Actions</th>
            <td mat-cell *matCellDef="let row">
              <button mat-icon-button color="primary" matTooltip="Edit category" (click)="openDialog(row)">
                <mat-icon>edit</mat-icon>
              </button>
              <button mat-icon-button color="warn" matTooltip="Delete category" (click)="deleteCategory(row)">
                <mat-icon>delete</mat-icon>
              </button>
            </td>
          </ng-container>

          <tr mat-header-row *matHeaderRowDef="displayedColumns"></tr>
          <tr mat-row *matRowDef="let row; columns: displayedColumns;"></tr>
        </table>

        <div *ngIf="dataSource.filteredData.length === 0" class="empty-state">
          <mat-icon>category</mat-icon>
          <p>No categories found.</p>
        </div>

        <mat-paginator [pageSizeOptions]="[10, 25, 50]" showFirstLastButtons></mat-paginator>
      </div>
    </div>
  `
})
export class CategoriesComponent implements OnInit {
  private readonly categoryService = inject(CategoryService);
  private readonly notification = inject(NotificationService);
  private readonly dialog = inject(MatDialog);

  readonly displayedColumns = ['categoryId', 'categoryName', 'itemCount', 'actions'];
  readonly dataSource = new MatTableDataSource<Category>([]);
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
    this.loadCategories();
  }

  loadCategories(): void {
    this.loading.set(true);
    this.errorMessage.set(null);
    this.categoryService.getAll().subscribe({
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

  openDialog(category?: Category): void {
    const ref = this.dialog.open(CategoryDialogComponent, {
      width: '420px',
      data: category ?? null
    });
    ref.afterClosed().subscribe(saved => {
      if (saved) this.loadCategories();
    });
  }

  deleteCategory(category: Category): void {
    if (!category.categoryId) return;
    const ref = this.dialog.open(ConfirmDialogComponent, {
      width: '400px',
      data: {
        title: 'Delete Category',
        message: `Are you sure you want to delete "${category.categoryName}"? Categories referenced by existing items cannot be deleted.`
      }
    });
    ref.afterClosed().subscribe(confirmed => {
      if (!confirmed || !category.categoryId) return;
      this.categoryService.delete(category.categoryId).subscribe({
        next: () => {
          this.notification.success('Category deleted successfully.');
          this.loadCategories();
        },
        error: err => {
          this.notification.error(extractApiErrorMessage(err));
        }
      });
    });
  }
}
