import { Component, OnInit, ViewChild, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { forkJoin } from 'rxjs';
import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { MatPaginator, MatPaginatorModule } from '@angular/material/paginator';
import { MatSort, MatSortModule } from '@angular/material/sort';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Category, Item } from '../../models/warehouse.models';
import { ItemService } from '../../services/item.service';
import { CategoryService } from '../../services/category.service';
import { AuthService } from '../../services/auth.service';
import { NotificationService } from '../../services/notification.service';
import { ConfirmDialogComponent } from '../../shared/components/confirm-dialog/confirm-dialog.component';
import { ItemDialogComponent } from './item-dialog.component';
import { ItemDetailDialogComponent } from './item-detail-dialog.component';
import { extractApiErrorMessage } from '../../core/utils/api-error.util';

@Component({
  selector: 'app-items',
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
    MatButtonModule,
    MatIconModule,
    MatDialogModule,
    MatProgressSpinnerModule,
    MatTooltipModule
  ],
  template: `
    <div class="page-header">
      <div>
        <h1 class="page-title">{{ authService.isAdmin() ? 'Inventory Items' : 'Inventory Catalog' }}</h1>
        <p class="page-subtitle">
          {{ authService.isAdmin() ? 'Manage item master records, reorder thresholds, and pricing' : 'Read-only inventory lookup, availability, and warehouse stock details' }}
        </p>
      </div>
      <button *ngIf="authService.isAdmin()" mat-flat-button class="btn-primary-navy" (click)="openDialog()">
        <mat-icon>add</mat-icon>
        Add Item
      </button>
    </div>

    <div *ngIf="errorMessage()" class="error-banner">
      <mat-icon>error_outline</mat-icon>
      <span>{{ errorMessage() }}</span>
    </div>

    <div class="enterprise-card">
      <div class="table-toolbar">
        <mat-form-field appearance="outline" class="search-field compact-field">
          <mat-label>Search items by name</mat-label>
          <mat-icon matPrefix>search</mat-icon>
          <input matInput [(ngModel)]="searchTerm" (ngModelChange)="fetchItems()" placeholder="Search item name..." />
        </mat-form-field>

        <mat-form-field appearance="outline" class="filter-field compact-field">
          <mat-label>Filter by Category</mat-label>
          <mat-select [(ngModel)]="selectedCategoryId" (ngModelChange)="fetchItems()">
            <mat-option [value]="null">All Categories</mat-option>
            <mat-option *ngFor="let c of categories()" [value]="c.categoryId">
              {{ c.categoryName }}
            </mat-option>
          </mat-select>
        </mat-form-field>
      </div>

      <div *ngIf="loading()" class="loading-container">
        <mat-spinner diameter="40"></mat-spinner>
      </div>

      <div *ngIf="!loading()" class="table-wrapper">
        <table mat-table [dataSource]="dataSource" matSort class="full-width-table">
          <ng-container matColumnDef="itemName">
            <th mat-header-cell *matHeaderCellDef mat-sort-header>Item Name</th>
            <td mat-cell *matCellDef="let row"><strong>{{ row.itemName }}</strong></td>
          </ng-container>

          <ng-container matColumnDef="categoryName">
            <th mat-header-cell *matHeaderCellDef mat-sort-header>Category</th>
            <td mat-cell *matCellDef="let row">{{ row.categoryName }}</td>
          </ng-container>

          <ng-container matColumnDef="unit">
            <th mat-header-cell *matHeaderCellDef mat-sort-header>Unit</th>
            <td mat-cell *matCellDef="let row">{{ row.unit }}</td>
          </ng-container>

          <ng-container matColumnDef="reorderLevel">
            <th mat-header-cell *matHeaderCellDef mat-sort-header>Reorder Level</th>
            <td mat-cell *matCellDef="let row" class="numeric-cell">{{ row.reorderLevel }}</td>
          </ng-container>

          <ng-container matColumnDef="unitPrice">
            <th mat-header-cell *matHeaderCellDef mat-sort-header>Unit Price</th>
            <td mat-cell *matCellDef="let row" class="numeric-cell">{{ row.unitPrice | currency:'USD':'symbol':'1.2-2' }}</td>
          </ng-container>

          <ng-container matColumnDef="totalAvailableStock">
            <th mat-header-cell *matHeaderCellDef mat-sort-header>Available Stock</th>
            <td mat-cell *matCellDef="let row" class="numeric-cell">
              <strong>{{ row.totalAvailableStock ?? 0 }}</strong> {{ row.unit }}
            </td>
          </ng-container>

          <ng-container matColumnDef="actions">
            <th mat-header-cell *matHeaderCellDef>Actions</th>
            <td mat-cell *matCellDef="let row">
              <button mat-icon-button matTooltip="View stock breakdown" (click)="openDetails(row)">
                <mat-icon>visibility</mat-icon>
              </button>
              <button *ngIf="authService.isAdmin()" mat-icon-button color="primary" matTooltip="Edit item" (click)="openDialog(row)">
                <mat-icon>edit</mat-icon>
              </button>
              <button *ngIf="authService.isAdmin()" mat-icon-button color="warn" matTooltip="Delete item" (click)="deleteItem(row)">
                <mat-icon>delete</mat-icon>
              </button>
            </td>
          </ng-container>

          <tr mat-header-row *matHeaderRowDef="displayedColumns"></tr>
          <tr mat-row *matRowDef="let row; columns: displayedColumns;"></tr>
        </table>

        <div *ngIf="dataSource.data.length === 0" class="empty-state">
          <mat-icon>inventory_2</mat-icon>
          <p>No inventory items match the current search or filter.</p>
        </div>

        <mat-paginator [pageSizeOptions]="[10, 25, 50]" showFirstLastButtons></mat-paginator>
      </div>
    </div>
  `
})
export class ItemsComponent implements OnInit {
  private readonly itemService = inject(ItemService);
  private readonly categoryService = inject(CategoryService);
  readonly authService = inject(AuthService);
  private readonly notification = inject(NotificationService);
  private readonly dialog = inject(MatDialog);
  private readonly route = inject(ActivatedRoute);

  readonly displayedColumns = ['itemName', 'categoryName', 'unit', 'reorderLevel', 'unitPrice', 'totalAvailableStock', 'actions'];
  readonly dataSource = new MatTableDataSource<Item>([]);
  readonly categories = signal<Category[]>([]);
  readonly loading = signal(true);
  readonly errorMessage = signal<string | null>(null);

  searchTerm = '';
  selectedCategoryId: number | null = null;

  @ViewChild(MatPaginator) set paginator(p: MatPaginator) {
    if (p) this.dataSource.paginator = p;
  }
  @ViewChild(MatSort) set sort(s: MatSort) {
    if (s) this.dataSource.sort = s;
  }

  ngOnInit(): void {
    this.route.queryParams.subscribe(params => {
      if (params['search'] !== undefined) {
        this.searchTerm = params['search'] || '';
      }
      this.loadInitialData();
    });
  }

  loadInitialData(): void {
    this.loading.set(true);
    this.errorMessage.set(null);
    forkJoin({
      categories: this.categoryService.getAll(),
      items: this.itemService.getAll(this.searchTerm, this.selectedCategoryId)
    }).subscribe({
      next: ({ categories, items }) => {
        this.categories.set(categories);
        this.dataSource.data = items;
        this.loading.set(false);
      },
      error: err => {
        this.errorMessage.set(extractApiErrorMessage(err));
        this.loading.set(false);
      }
    });
  }

  fetchItems(): void {
    this.itemService.getAll(this.searchTerm, this.selectedCategoryId).subscribe({
      next: items => {
        this.dataSource.data = items;
        if (this.dataSource.paginator) {
          this.dataSource.paginator.firstPage();
        }
      },
      error: err => this.notification.error(extractApiErrorMessage(err))
    });
  }

  openDialog(item?: Item): void {
    const ref = this.dialog.open(ItemDialogComponent, {
      width: '520px',
      data: { item: item ?? null, categories: this.categories() }
    });
    ref.afterClosed().subscribe(saved => {
      if (saved) this.fetchItems();
    });
  }

  openDetails(item: Item): void {
    this.dialog.open(ItemDetailDialogComponent, {
      width: '560px',
      data: item
    });
  }

  deleteItem(item: Item): void {
    if (!item.itemId) return;
    const ref = this.dialog.open(ConfirmDialogComponent, {
      width: '400px',
      data: {
        title: 'Delete Item',
        message: `Delete "${item.itemName}"? Items with existing stock receipts, issues, or movements cannot be deleted.`
      }
    });
    ref.afterClosed().subscribe(confirmed => {
      if (!confirmed || !item.itemId) return;
      this.itemService.delete(item.itemId).subscribe({
        next: () => {
          this.notification.success('Item deleted successfully.');
          this.fetchItems();
        },
        error: err => this.notification.error(extractApiErrorMessage(err))
      });
    });
  }
}
