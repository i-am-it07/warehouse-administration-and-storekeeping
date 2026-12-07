import { Component, Inject, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { Category } from '../../models/warehouse.models';
import { CategoryService } from '../../services/category.service';
import { NotificationService } from '../../services/notification.service';
import { extractApiErrorMessage } from '../../core/utils/api-error.util';

@Component({
  selector: 'app-category-dialog',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule
  ],
  template: `
    <h2 mat-dialog-title>{{ isEdit ? 'Edit Category' : 'Add Category' }}</h2>
    <form [formGroup]="form" (ngSubmit)="submit()">
      <mat-dialog-content class="dialog-form">
        <div *ngIf="errorMessage()" class="error-banner">{{ errorMessage() }}</div>
        <mat-form-field appearance="outline" class="full-field">
          <mat-label>Category Name</mat-label>
          <input matInput formControlName="categoryName" placeholder="e.g., Fasteners & Hardware" maxlength="100" />
          <mat-error *ngIf="form.controls.categoryName.hasError('required')">Category name is required</mat-error>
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
    .dialog-form { min-width: 340px; padding-top: 8px; }
    .full-field { width: 100%; }
  `]
})
export class CategoryDialogComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly categoryService = inject(CategoryService);
  private readonly notification = inject(NotificationService);

  readonly saving = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly isEdit: boolean;

  readonly form = this.fb.nonNullable.group({
    categoryName: ['', [Validators.required, Validators.maxLength(100)]]
  });

  constructor(
    public readonly dialogRef: MatDialogRef<CategoryDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public readonly data: Category | null
  ) {
    this.isEdit = Boolean(data?.categoryId);
  }

  ngOnInit(): void {
    if (this.data) {
      this.form.patchValue({ categoryName: this.data.categoryName });
    }
  }

  submit(): void {
    if (this.form.invalid) return;
    this.saving.set(true);
    this.errorMessage.set(null);

    const payload: Category = { categoryName: this.form.getRawValue().categoryName.trim() };
    const req$ = this.isEdit && this.data?.categoryId
      ? this.categoryService.update(this.data.categoryId, payload)
      : this.categoryService.create(payload);

    req$.subscribe({
      next: () => {
        this.notification.success(this.isEdit ? 'Category updated successfully.' : 'Category created successfully.');
        this.dialogRef.close(true);
      },
      error: err => {
        this.errorMessage.set(extractApiErrorMessage(err));
        this.saving.set(false);
      }
    });
  }
}
