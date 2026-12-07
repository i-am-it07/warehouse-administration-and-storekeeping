import { Component, Inject, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { Category, Item } from '../../models/warehouse.models';
import { ItemService } from '../../services/item.service';
import { NotificationService } from '../../services/notification.service';
import { extractApiErrorMessage } from '../../core/utils/api-error.util';

export interface ItemDialogData {
  item: Item | null;
  categories: Category[];
}

@Component({
  selector: 'app-item-dialog',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule
  ],
  template: `
    <h2 mat-dialog-title>{{ isEdit ? 'Edit Inventory Item' : 'Add Inventory Item' }}</h2>
    <form [formGroup]="form" (ngSubmit)="submit()">
      <mat-dialog-content class="dialog-grid">
        <div *ngIf="errorMessage()" class="error-banner full-span">{{ errorMessage() }}</div>

        <mat-form-field appearance="outline" class="full-span">
          <mat-label>Item Name</mat-label>
          <input matInput formControlName="itemName" placeholder="e.g., Hex Bolts M10" maxlength="150" />
          <mat-error *ngIf="form.controls.itemName.hasError('required')">Item name is required</mat-error>
        </mat-form-field>

        <mat-form-field appearance="outline">
          <mat-label>Category</mat-label>
          <mat-select formControlName="categoryId">
            <mat-option *ngFor="let c of data.categories" [value]="c.categoryId">
              {{ c.categoryName }}
            </mat-option>
          </mat-select>
          <mat-error *ngIf="form.controls.categoryId.hasError('required')">Category is required</mat-error>
        </mat-form-field>

        <mat-form-field appearance="outline">
          <mat-label>Unit</mat-label>
          <input matInput formControlName="unit" placeholder="e.g., Units, Boxes, Drums" maxlength="50" />
          <mat-error *ngIf="form.controls.unit.hasError('required')">Unit is required</mat-error>
        </mat-form-field>

        <mat-form-field appearance="outline">
          <mat-label>Reorder Level</mat-label>
          <input matInput type="number" formControlName="reorderLevel" min="0" />
          <mat-error *ngIf="form.controls.reorderLevel.hasError('required')">Reorder level is required</mat-error>
          <mat-error *ngIf="form.controls.reorderLevel.hasError('min')">Must be 0 or greater</mat-error>
        </mat-form-field>

        <mat-form-field appearance="outline">
          <mat-label>Unit Price ($)</mat-label>
          <input matInput type="number" step="0.01" formControlName="unitPrice" min="0" />
          <mat-error *ngIf="form.controls.unitPrice.hasError('required')">Unit price is required</mat-error>
          <mat-error *ngIf="form.controls.unitPrice.hasError('min')">Must be 0 or greater</mat-error>
        </mat-form-field>
      </mat-dialog-content>

      <mat-dialog-actions align="end">
        <button mat-button type="button" (click)="dialogRef.close(false)" [disabled]="saving()">Cancel</button>
        <button mat-flat-button color="primary" type="submit" [disabled]="form.invalid || saving()">
          {{ saving() ? 'Saving...' : (isEdit ? 'Update Item' : 'Create Item') }}
        </button>
      </mat-dialog-actions>
    </form>
  `,
  styles: [`
    .dialog-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 12px;
      padding-top: 8px;
      min-width: 460px;
    }
    .full-span { grid-column: 1 / -1; }
    @media (max-width: 560px) {
      .dialog-grid { grid-template-columns: 1fr; min-width: 280px; }
    }
  `]
})
export class ItemDialogComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly itemService = inject(ItemService);
  private readonly notification = inject(NotificationService);

  readonly saving = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly isEdit: boolean;

  readonly form = this.fb.group({
    itemName: ['', [Validators.required, Validators.maxLength(150)]],
    categoryId: [null as number | null, Validators.required],
    unit: ['', [Validators.required, Validators.maxLength(50)]],
    reorderLevel: [10, [Validators.required, Validators.min(0)]],
    unitPrice: [0, [Validators.required, Validators.min(0)]]
  });

  constructor(
    public readonly dialogRef: MatDialogRef<ItemDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public readonly data: ItemDialogData
  ) {
    this.isEdit = Boolean(data.item?.itemId);
  }

  ngOnInit(): void {
    if (this.data.item) {
      this.form.patchValue({
        itemName: this.data.item.itemName,
        categoryId: this.data.item.categoryId,
        unit: this.data.item.unit,
        reorderLevel: this.data.item.reorderLevel,
        unitPrice: this.data.item.unitPrice
      });
    }
  }

  submit(): void {
    if (this.form.invalid) return;
    const raw = this.form.getRawValue();
    if (raw.categoryId == null) return;

    this.saving.set(true);
    this.errorMessage.set(null);

    const payload: Item = {
      itemName: (raw.itemName || '').trim(),
      categoryId: raw.categoryId,
      unit: (raw.unit || '').trim(),
      reorderLevel: Number(raw.reorderLevel),
      unitPrice: Number(raw.unitPrice)
    };

    const req$ = this.isEdit && this.data.item?.itemId
      ? this.itemService.update(this.data.item.itemId, payload)
      : this.itemService.create(payload);

    req$.subscribe({
      next: () => {
        this.notification.success(this.isEdit ? 'Item updated successfully.' : 'Item created successfully.');
        this.dialogRef.close(true);
      },
      error: err => {
        this.errorMessage.set(extractApiErrorMessage(err));
        this.saving.set(false);
      }
    });
  }
}
