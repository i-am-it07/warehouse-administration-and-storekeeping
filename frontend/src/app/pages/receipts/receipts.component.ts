import { Component, OnInit, ViewChild, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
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
import { MatTooltipModule } from '@angular/material/tooltip';
import { Item, StockReceipt, Supplier, Warehouse } from '../../models/warehouse.models';
import { StockReceiptService } from '../../services/stock-receipt.service';
import { ItemService } from '../../services/item.service';
import { WarehouseService } from '../../services/warehouse.service';
import { SupplierService } from '../../services/supplier.service';
import { StockService } from '../../services/stock.service';
import { NotificationService } from '../../services/notification.service';
import { extractApiErrorMessage, formatIsoDate } from '../../core/utils/api-error.util';

@Component({
  selector: 'app-receipts',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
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
    MatTooltipModule
  ],
  template: `
    <div class="page-header">
      <div>
        <h1 class="page-title">Stock Receipts</h1>
        <p class="page-subtitle">Record incoming supplier deliveries and automatically update warehouse balances</p>
      </div>
    </div>

    <div class="receipts-grid">
      <!-- Receipt Entry Form -->
      <section class="enterprise-card">
        <div class="section-heading">
          <mat-icon class="receipt-accent">add_box</mat-icon>
          <h2>New Stock Receipt</h2>
        </div>

        <div *ngIf="formError()" class="error-banner">
          <mat-icon>error_outline</mat-icon>
          <span>{{ formError() }}</span>
        </div>

        <form [formGroup]="form" (ngSubmit)="submitReceipt()" class="form-grid">
          <mat-form-field appearance="outline">
            <mat-label>Receipt Date</mat-label>
            <input matInput [matDatepicker]="picker" formControlName="receiptDate" />
            <mat-datepicker-toggle matIconSuffix [for]="picker"></mat-datepicker-toggle>
            <mat-datepicker #picker></mat-datepicker>
            <mat-error *ngIf="form.controls.receiptDate.hasError('required')">Receipt date is required</mat-error>
          </mat-form-field>

          <mat-form-field appearance="outline">
            <mat-label>Reference Number</mat-label>
            <input matInput formControlName="referenceNo" placeholder="Auto-generated if blank" maxlength="50" />
            <button
              mat-icon-button
              matSuffix
              type="button"
              matTooltip="Generate reference number"
              (click)="generateReference()"
            >
              <mat-icon>autorenew</mat-icon>
            </button>
          </mat-form-field>

          <mat-form-field appearance="outline">
            <mat-label>Warehouse</mat-label>
            <mat-select formControlName="warehouseId" (selectionChange)="refreshStockPreview()">
              <mat-option *ngFor="let w of warehouses()" [value]="w.warehouseId">
                {{ w.warehouseName }}
              </mat-option>
            </mat-select>
            <mat-error *ngIf="form.controls.warehouseId.hasError('required')">Warehouse is required</mat-error>
          </mat-form-field>

          <mat-form-field appearance="outline">
            <mat-label>Item</mat-label>
            <mat-select formControlName="itemId" (selectionChange)="onItemSelected()">
              <mat-option *ngFor="let item of items()" [value]="item.itemId">
                {{ item.itemName }} ({{ item.unit }})
              </mat-option>
            </mat-select>
            <mat-error *ngIf="form.controls.itemId.hasError('required')">Item is required</mat-error>
          </mat-form-field>

          <mat-form-field appearance="outline" class="full-span">
            <mat-label>Supplier</mat-label>
            <mat-select formControlName="supplierId">
              <mat-option *ngFor="let s of suppliers()" [value]="s.supplierId">
                {{ s.supplierName }} ({{ s.contactPerson }})
              </mat-option>
            </mat-select>
            <mat-error *ngIf="form.controls.supplierId.hasError('required')">Supplier is required</mat-error>
          </mat-form-field>

          <mat-form-field appearance="outline">
            <mat-label>Quantity</mat-label>
            <input matInput type="number" formControlName="quantity" min="1" />
            <mat-error *ngIf="form.controls.quantity.hasError('required')">Quantity is required</mat-error>
            <mat-error *ngIf="form.controls.quantity.hasError('min')">Quantity must be greater than zero</mat-error>
          </mat-form-field>

          <mat-form-field appearance="outline">
            <mat-label>Unit Cost ($)</mat-label>
            <input matInput type="number" step="0.01" formControlName="unitCost" min="0" />
            <mat-error *ngIf="form.controls.unitCost.hasError('required')">Unit cost is required</mat-error>
            <mat-error *ngIf="form.controls.unitCost.hasError('min')">Unit cost cannot be negative</mat-error>
          </mat-form-field>

          <!-- Stock Calculation Preview -->
          <div class="stock-preview full-span" *ngIf="availableBefore() !== null">
            <div class="preview-stat">
              <span class="lbl">Available Stock Before</span>
              <span class="val">{{ availableBefore() }} {{ selectedUnit() }}</span>
            </div>
            <mat-icon class="arrow-icon">arrow_forward</mat-icon>
            <div class="preview-stat">
              <span class="lbl">Expected Stock After</span>
              <span class="val expected">{{ expectedAfter() }} {{ selectedUnit() }}</span>
            </div>
          </div>

          <div class="form-actions full-span">
            <button mat-button type="button" (click)="resetForm()">Reset</button>
            <button mat-flat-button class="btn-receipt-green" type="submit" [disabled]="form.invalid || submitting()">
              <mat-icon>check_circle</mat-icon>
              {{ submitting() ? 'Posting Receipt...' : 'Save Stock Receipt' }}
            </button>
          </div>
        </form>
      </section>

      <!-- Receipt History Table -->
      <section class="enterprise-card">
        <div class="section-heading">
          <mat-icon class="navy-accent">receipt_long</mat-icon>
          <h2>Receipt History</h2>
        </div>

        <div class="table-toolbar">
          <mat-form-field appearance="outline" class="search-field compact-field">
            <mat-label>Search receipts</mat-label>
            <mat-icon matPrefix>search</mat-icon>
            <input matInput [(ngModel)]="searchTerm" (ngModelChange)="applyFilter()" placeholder="Reference, item, warehouse, supplier..." />
          </mat-form-field>
        </div>

        <div *ngIf="loading()" class="loading-container">
          <mat-spinner diameter="40"></mat-spinner>
        </div>

        <div *ngIf="!loading()" class="table-wrapper">
          <table mat-table [dataSource]="dataSource" matSort class="full-width-table">
            <ng-container matColumnDef="receiptDate">
              <th mat-header-cell *matHeaderCellDef mat-sort-header>Date</th>
              <td mat-cell *matCellDef="let row">{{ row.receiptDate | date:'MMM d, y' }}</td>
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

            <ng-container matColumnDef="supplierName">
              <th mat-header-cell *matHeaderCellDef mat-sort-header>Supplier</th>
              <td mat-cell *matCellDef="let row">{{ row.supplierName }}</td>
            </ng-container>

            <ng-container matColumnDef="quantity">
              <th mat-header-cell *matHeaderCellDef mat-sort-header>Qty</th>
              <td mat-cell *matCellDef="let row" class="numeric-cell qty-in">+{{ row.quantity }}</td>
            </ng-container>

            <ng-container matColumnDef="unitCost">
              <th mat-header-cell *matHeaderCellDef mat-sort-header>Unit Cost</th>
              <td mat-cell *matCellDef="let row" class="numeric-cell">{{ row.unitCost | currency:'USD':'symbol':'1.2-2' }}</td>
            </ng-container>

            <tr mat-header-row *matHeaderRowDef="displayedColumns"></tr>
            <tr mat-row *matRowDef="let row; columns: displayedColumns;"></tr>
          </table>

          <div *ngIf="dataSource.filteredData.length === 0" class="empty-state">
            <mat-icon>inventory</mat-icon>
            <p>No stock receipts recorded yet.</p>
          </div>

          <mat-paginator [pageSizeOptions]="[10, 25, 50]" showFirstLastButtons></mat-paginator>
        </div>
      </section>
    </div>
  `,
  styles: [`
    .receipts-grid {
      display: grid;
      grid-template-columns: 440px 1fr;
      gap: 20px;
      align-items: start;
    }
    .section-heading {
      display: flex;
      align-items: center;
      gap: 8px;
      margin-bottom: 16px;
    }
    .section-heading h2 {
      margin: 0;
      font-size: 16px;
      font-weight: 700;
      color: var(--primary-navy);
    }
    .receipt-accent { color: var(--receipt-green); }
    .navy-accent { color: var(--primary-blue); }
    .form-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 10px;
    }
    .full-span { grid-column: 1 / -1; }
    .stock-preview {
      display: flex;
      align-items: center;
      justify-content: space-between;
      background: #f0fdf4;
      border: 1px solid #bbf7d0;
      border-radius: 10px;
      padding: 12px 16px;
      margin-bottom: 4px;
    }
    .preview-stat { display: flex; flex-direction: column; }
    .preview-stat .lbl { font-size: 11px; text-transform: uppercase; color: #166534; font-weight: 600; }
    .preview-stat .val { font-size: 18px; font-weight: 700; color: #14532d; }
    .preview-stat .val.expected { color: #16a36a; }
    .arrow-icon { color: #16a36a; }
    .form-actions {
      display: flex;
      justify-content: flex-end;
      gap: 10px;
      margin-top: 4px;
    }
    .mono { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 12px; }
    .qty-in { color: #16a36a; font-weight: 700; }
    @media (max-width: 1180px) {
      .receipts-grid { grid-template-columns: 1fr; }
    }
    @media (max-width: 540px) {
      .form-grid { grid-template-columns: 1fr; }
    }
  `]
})
export class ReceiptsComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly receiptService = inject(StockReceiptService);
  private readonly itemService = inject(ItemService);
  private readonly warehouseService = inject(WarehouseService);
  private readonly supplierService = inject(SupplierService);
  private readonly stockService = inject(StockService);
  private readonly notification = inject(NotificationService);
  private readonly route = inject(ActivatedRoute);

  readonly displayedColumns = ['receiptDate', 'referenceNo', 'itemName', 'warehouseName', 'supplierName', 'quantity', 'unitCost'];
  readonly dataSource = new MatTableDataSource<StockReceipt>([]);
  readonly items = signal<Item[]>([]);
  readonly warehouses = signal<Warehouse[]>([]);
  readonly suppliers = signal<Supplier[]>([]);
  readonly loading = signal(true);
  readonly submitting = signal(false);
  readonly formError = signal<string | null>(null);
  readonly availableBefore = signal<number | null>(null);
  searchTerm = '';

  readonly form = this.fb.group({
    receiptDate: [new Date(), Validators.required],
    warehouseId: [null as number | null, Validators.required],
    itemId: [null as number | null, Validators.required],
    supplierId: [null as number | null, Validators.required],
    quantity: [1, [Validators.required, Validators.min(1)]],
    unitCost: [0, [Validators.required, Validators.min(0)]],
    referenceNo: ['', Validators.maxLength(50)]
  });

  @ViewChild(MatPaginator) set paginator(p: MatPaginator) {
    if (p) this.dataSource.paginator = p;
  }
  @ViewChild(MatSort) set sort(s: MatSort) {
    if (s) this.dataSource.sort = s;
  }

  ngOnInit(): void {
    this.loadData();
  }

  loadData(): void {
    this.loading.set(true);
    forkJoin({
      items: this.itemService.getAll(),
      warehouses: this.warehouseService.getAll(),
      suppliers: this.supplierService.getAll(),
      receipts: this.receiptService.getAll()
    }).subscribe({
      next: ({ items, warehouses, suppliers, receipts }) => {
        this.items.set(items);
        this.warehouses.set(warehouses);
        this.suppliers.set(suppliers);
        this.dataSource.data = receipts;
        this.loading.set(false);

        const qItem = Number(this.route.snapshot.queryParamMap.get('itemId'));
        const qWarehouse = Number(this.route.snapshot.queryParamMap.get('warehouseId'));
        if (qItem && qWarehouse) {
          this.form.patchValue({ itemId: qItem, warehouseId: qWarehouse });
          this.onItemSelected();
        }
      },
      error: err => {
        this.formError.set(extractApiErrorMessage(err));
        this.loading.set(false);
      }
    });
  }

  onItemSelected(): void {
    const itemId = this.form.controls.itemId.value;
    const item = this.items().find(i => i.itemId === itemId);
    if (item) {
      this.form.patchValue({ unitCost: item.unitPrice });
    }
    this.refreshStockPreview();
  }

  refreshStockPreview(): void {
    const itemId = this.form.controls.itemId.value;
    const warehouseId = this.form.controls.warehouseId.value;
    if (!itemId || !warehouseId) {
      this.availableBefore.set(null);
      return;
    }
    this.stockService.getStockLevels(itemId, warehouseId).subscribe({
      next: levels => {
        this.availableBefore.set(levels.length > 0 ? levels[0].availableStock : 0);
      },
      error: () => this.availableBefore.set(null)
    });
  }

  selectedUnit(): string {
    const itemId = this.form.controls.itemId.value;
    return this.items().find(i => i.itemId === itemId)?.unit || 'Units';
  }

  expectedAfter(): number {
    const before = this.availableBefore() ?? 0;
    const qty = Number(this.form.controls.quantity.value) || 0;
    return before + Math.max(0, qty);
  }

  generateReference(): void {
    const dateVal = this.form.controls.receiptDate.value || new Date();
    const dateStr = formatIsoDate(dateVal).replaceAll('-', '');
    const rand = Math.random().toString(36).substring(2, 6).toUpperCase();
    this.form.patchValue({ referenceNo: `RCPT-${dateStr}-${rand}` });
  }

  resetForm(): void {
    this.form.reset({
      receiptDate: new Date(),
      warehouseId: null,
      itemId: null,
      supplierId: null,
      quantity: 1,
      unitCost: 0,
      referenceNo: ''
    });
    this.availableBefore.set(null);
    this.formError.set(null);
  }

  applyFilter(): void {
    this.dataSource.filter = this.searchTerm.trim().toLowerCase();
    if (this.dataSource.paginator) {
      this.dataSource.paginator.firstPage();
    }
  }

  submitReceipt(): void {
    if (this.form.invalid) return;
    const raw = this.form.getRawValue();
    if (!raw.itemId || !raw.warehouseId || !raw.supplierId || !raw.receiptDate) return;

    this.submitting.set(true);
    this.formError.set(null);

    this.receiptService.create({
      itemId: raw.itemId,
      warehouseId: raw.warehouseId,
      supplierId: raw.supplierId,
      quantity: Number(raw.quantity),
      unitCost: Number(raw.unitCost),
      receiptDate: formatIsoDate(raw.receiptDate),
      referenceNo: raw.referenceNo?.trim() || undefined
    }).subscribe({
      next: saved => {
        this.notification.success(`Receipt ${saved.referenceNo} posted. New stock: ${saved.availableStockAfter ?? ''}.`);
        this.submitting.set(false);
        this.form.patchValue({ quantity: 1, referenceNo: '' });
        this.refreshStockPreview();
        this.receiptService.getAll().subscribe(rows => {
          this.dataSource.data = rows;
        });
      },
      error: err => {
        const msg = extractApiErrorMessage(err);
        this.formError.set(msg);
        this.notification.error(msg);
        this.submitting.set(false);
      }
    });
  }
}
