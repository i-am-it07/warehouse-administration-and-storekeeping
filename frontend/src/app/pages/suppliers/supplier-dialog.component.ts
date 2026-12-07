import { Component, Inject, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { Supplier } from '../../models/warehouse.models';
import { SupplierService } from '../../services/supplier.service';
import { NotificationService } from '../../services/notification.service';
import { extractApiErrorMessage } from '../../core/utils/api-error.util';

@Component({
  selector: 'app-supplier-dialog',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, MatDialogModule, MatFormFieldModule, MatInputModule, MatButtonModule],
  template: `
    <h2 mat-dialog-title>{{ isEdit ? 'Edit Supplier' : 'Add Supplier' }}</h2>
    <form [formGroup]="form" (ngSubmit)="submit()">
      <mat-dialog-content class="dialog-stack">
        <div *ngIf="errorMessage()" class="error-banner">{{ errorMessage() }}</div>

        <mat-form-field appearance="outline">
          <mat-label>Supplier Name</mat-label>
          <input matInput formControlName="supplierName" placeholder="e.g., Apex Industrial Supplies" maxlength="150" />
          <mat-error *ngIf="form.controls.supplierName.hasError('required')">Supplier name is required</mat-error>
        </mat-form-field>

        <mat-form-field appearance="outline">
          <mat-label>Contact Person</mat-label>
          <input matInput formControlName="contactPerson" placeholder="e.g., Rajesh Mehta" maxlength="150" />
          <mat-error *ngIf="form.controls.contactPerson.hasError('required')">Contact person is required</mat-error>
        </mat-form-field>

        <mat-form-field appearance="outline">
          <mat-label>Phone</mat-label>
          <input matInput formControlName="phone" placeholder="e.g., +91-9820112233" maxlength="20" />
          <mat-error *ngIf="form.controls.phone.hasError('required')">Phone number is required</mat-error>
          <mat-error *ngIf="form.controls.phone.hasError('pattern')">Enter a valid phone number (7-20 digits/symbols)</mat-error>
        </mat-form-field>

        <mat-form-field appearance="outline">
          <mat-label>Email</mat-label>
          <input matInput type="email" formControlName="email" placeholder="e.g., sales@apexindustrial.com" maxlength="150" />
          <mat-error *ngIf="form.controls.email.hasError('required')">Email is required</mat-error>
          <mat-error *ngIf="form.controls.email.hasError('email')">Enter a valid email address</mat-error>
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
    .dialog-stack { display: flex; flex-direction: column; gap: 10px; min-width: 400px; padding-top: 8px; }
    @media (max-width: 480px) { .dialog-stack { min-width: 260px; } }
  `]
})
export class SupplierDialogComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly supplierService = inject(SupplierService);
  private readonly notification = inject(NotificationService);

  readonly saving = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly isEdit: boolean;

  readonly form = this.fb.nonNullable.group({
    supplierName: ['', [Validators.required, Validators.maxLength(150)]],
    contactPerson: ['', [Validators.required, Validators.maxLength(150)]],
    phone: ['', [Validators.required, Validators.pattern(/^[+0-9()\s-]{7,20}$/)]],
    email: ['', [Validators.required, Validators.email, Validators.maxLength(150)]]
  });

  constructor(
    public readonly dialogRef: MatDialogRef<SupplierDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public readonly data: Supplier | null
  ) {
    this.isEdit = Boolean(data?.supplierId);
  }

  ngOnInit(): void {
    if (this.data) {
      this.form.patchValue({
        supplierName: this.data.supplierName,
        contactPerson: this.data.contactPerson,
        phone: this.data.phone,
        email: this.data.email
      });
    }
  }

  submit(): void {
    if (this.form.invalid) return;
    this.saving.set(true);
    this.errorMessage.set(null);

    const raw = this.form.getRawValue();
    const payload: Supplier = {
      supplierName: raw.supplierName.trim(),
      contactPerson: raw.contactPerson.trim(),
      phone: raw.phone.trim(),
      email: raw.email.trim().toLowerCase()
    };

    const req$ = this.isEdit && this.data?.supplierId
      ? this.supplierService.update(this.data.supplierId, payload)
      : this.supplierService.create(payload);

    req$.subscribe({
      next: () => {
        this.notification.success(this.isEdit ? 'Supplier updated successfully.' : 'Supplier created successfully.');
        this.dialogRef.close(true);
      },
      error: err => {
        this.errorMessage.set(extractApiErrorMessage(err));
        this.saving.set(false);
      }
    });
  }
}
