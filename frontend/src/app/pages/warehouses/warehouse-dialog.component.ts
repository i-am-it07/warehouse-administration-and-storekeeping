import { Component, Inject, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { Warehouse } from '../../models/warehouse.models';
import { WarehouseService } from '../../services/warehouse.service';
import { NotificationService } from '../../services/notification.service';
import { extractApiErrorMessage } from '../../core/utils/api-error.util';

@Component({
  selector: 'app-warehouse-dialog',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, MatDialogModule, MatFormFieldModule, MatInputModule, MatButtonModule],
  template: `
    <h2 mat-dialog-title>{{ isEdit ? 'Edit Warehouse' : 'Add Warehouse' }}</h2>
    <form [formGroup]="form" (ngSubmit)="submit()">
      <mat-dialog-content class="dialog-stack">
        <div *ngIf="errorMessage()" class="error-banner">{{ errorMessage() }}</div>

        <mat-form-field appearance="outline">
          <mat-label>Warehouse Name</mat-label>
          <input matInput formControlName="warehouseName" placeholder="e.g., Central Distribution Hub" maxlength="150" />
          <mat-error *ngIf="form.controls.warehouseName.hasError('required')">Warehouse name is required</mat-error>
        </mat-form-field>

        <mat-form-field appearance="outline">
          <mat-label>Location</mat-label>
          <input matInput formControlName="location" placeholder="e.g., Sector 14, Industrial Estate" maxlength="200" />
          <mat-error *ngIf="form.controls.location.hasError('required')">Location is required</mat-error>
        </mat-form-field>

        <mat-form-field appearance="outline">
          <mat-label>Capacity (Units)</mat-label>
          <input matInput type="number" formControlName="capacity" min="1" />
          <mat-error *ngIf="form.controls.capacity.hasError('required')">Capacity is required</mat-error>
          <mat-error *ngIf="form.controls.capacity.hasError('min')">Capacity must be greater than zero</mat-error>
        </mat-form-field>
      </mat-dialog-content>
      <mat-dialog-actions align="end">
        <button mat-button type="button" (click)="dialogRef.close(false)" [disabled]="saving()">Cancel</button>
        <button mat-flat-button color="primary" type="submit" [disabled]="form.invalid || saving()">
          {{ saving() ? 'Saving...' : (isEdit ? 'Update' : 'Create') }}
        </button>
      </mat-dialog-actions>
    </form>
  `,
  styles: [`
    .dialog-stack { display: flex; flex-direction: column; gap: 10px; min-width: 380px; padding-top: 8px; }
    @media (max-width: 480px) { .dialog-stack { min-width: 260px; } }
  `]
})
export class WarehouseDialogComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly warehouseService = inject(WarehouseService);
  private readonly notification = inject(NotificationService);

  readonly saving = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly isEdit: boolean;

  readonly form = this.fb.nonNullable.group({
    warehouseName: ['', [Validators.required, Validators.maxLength(150)]],
    location: ['', [Validators.required, Validators.maxLength(200)]],
    capacity: [5000, [Validators.required, Validators.min(1)]]
  });

  constructor(
    public readonly dialogRef: MatDialogRef<WarehouseDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public readonly data: Warehouse | null
  ) {
    this.isEdit = Boolean(data?.warehouseId);
  }

  ngOnInit(): void {
    if (this.data) {
      this.form.patchValue({
        warehouseName: this.data.warehouseName,
        location: this.data.location,
        capacity: this.data.capacity
      });
    }
  }

  submit(): void {
    if (this.form.invalid) return;
    this.saving.set(true);
    this.errorMessage.set(null);

    const raw = this.form.getRawValue();
    const payload: Warehouse = {
      warehouseName: raw.warehouseName.trim(),
      location: raw.location.trim(),
      capacity: Number(raw.capacity)
    };

    const req$ = this.isEdit && this.data?.warehouseId
      ? this.warehouseService.update(this.data.warehouseId, payload)
      : this.warehouseService.create(payload);

    req$.subscribe({
      next: () => {
        this.notification.success(this.isEdit ? 'Warehouse updated successfully.' : 'Warehouse created successfully.');
        this.dialogRef.close(true);
      },
      error: err => {
        this.errorMessage.set(extractApiErrorMessage(err));
        this.saving.set(false);
      }
    });
  }
}
