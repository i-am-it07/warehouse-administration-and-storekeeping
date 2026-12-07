import { Component, Inject, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { User, UserRole } from '../../models/warehouse.models';
import { UserService } from '../../services/user.service';
import { NotificationService } from '../../services/notification.service';
import { extractApiErrorMessage } from '../../core/utils/api-error.util';

function matchPasswords(group: AbstractControl): ValidationErrors | null {
  const p = group.get('password')?.value;
  const c = group.get('confirmPassword')?.value;
  if (p && c && p !== c) return { passwordMismatch: true };
  return null;
}

@Component({
  selector: 'app-user-dialog',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
    MatIconModule
  ],
  template: `
    <h2 mat-dialog-title>{{ isEdit ? 'Edit User Account' : 'Add New User' }}</h2>
    <form [formGroup]="form" (ngSubmit)="submit()">
      <mat-dialog-content class="dialog-grid">
        <div *ngIf="errorMessage()" class="error-banner full-span">{{ errorMessage() }}</div>

        <mat-form-field appearance="outline" class="full-span">
          <mat-label>Full Name</mat-label>
          <input matInput formControlName="fullName" placeholder="e.g., Alex Smith" maxlength="150" />
          <mat-error *ngIf="form.controls.fullName.hasError('required')">Full name is required</mat-error>
        </mat-form-field>

        <mat-form-field appearance="outline">
          <mat-label>Username</mat-label>
          <input matInput formControlName="username" placeholder="e.g., alex.smith" maxlength="80" />
          <mat-error *ngIf="form.controls.username.hasError('required')">Username is required</mat-error>
          <mat-error *ngIf="form.controls.username.hasError('pattern')">Letters, numbers, . _ - only</mat-error>
        </mat-form-field>

        <mat-form-field appearance="outline">
          <mat-label>Email</mat-label>
          <input matInput type="email" formControlName="email" placeholder="alex@warehouse.com" maxlength="150" />
          <mat-error *ngIf="form.controls.email.hasError('required')">Email is required</mat-error>
          <mat-error *ngIf="form.controls.email.hasError('email')">Enter a valid email address</mat-error>
        </mat-form-field>

        <ng-container *ngIf="!isEdit">
          <mat-form-field appearance="outline">
            <mat-label>Password</mat-label>
            <input matInput [type]="hidePass() ? 'password' : 'text'" formControlName="password" />
            <button mat-icon-button matSuffix type="button" (click)="hidePass.set(!hidePass())">
              <mat-icon>{{ hidePass() ? 'visibility_off' : 'visibility' }}</mat-icon>
            </button>
            <mat-hint>8+ chars, upper, lower &amp; number</mat-hint>
            <mat-error *ngIf="form.controls.password.hasError('required')">Password is required</mat-error>
            <mat-error *ngIf="form.controls.password.hasError('pattern')">Needs 8+ chars, upper, lower &amp; number</mat-error>
          </mat-form-field>

          <mat-form-field appearance="outline">
            <mat-label>Confirm Password</mat-label>
            <input matInput [type]="hidePass() ? 'password' : 'text'" formControlName="confirmPassword" />
            <mat-error *ngIf="form.controls.confirmPassword.hasError('required')">Confirm password is required</mat-error>
          </mat-form-field>

          <div *ngIf="form.hasError('passwordMismatch') && form.controls.confirmPassword.touched" class="mismatch full-span">
            Passwords do not match.
          </div>
        </ng-container>

        <mat-form-field appearance="outline">
          <mat-label>Role</mat-label>
          <mat-select formControlName="role">
            <mat-option value="ADMIN">ADMIN (Inventory Controller)</mat-option>
            <mat-option value="STOREKEEPER">STOREKEEPER</mat-option>
          </mat-select>
        </mat-form-field>

        <mat-form-field appearance="outline">
          <mat-label>Account Status</mat-label>
          <mat-select formControlName="active">
            <mat-option [value]="true">Active</mat-option>
            <mat-option [value]="false">Inactive</mat-option>
          </mat-select>
        </mat-form-field>
      </mat-dialog-content>

      <mat-dialog-actions align="end">
        <button mat-button type="button" (click)="dialogRef.close(false)" [disabled]="saving()">Cancel</button>
        <button mat-flat-button color="primary" type="submit" [disabled]="form.invalid || saving()">
          {{ saving() ? 'Saving...' : (isEdit ? 'Update User' : 'Create User') }}
        </button>
      </mat-dialog-actions>
    </form>
  `,
  styles: [`
    .dialog-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 12px;
      min-width: 480px;
      padding-top: 8px;
    }
    .full-span { grid-column: 1 / -1; }
    .mismatch { color: #dc3545; font-size: 12px; font-weight: 500; }
    @media (max-width: 560px) {
      .dialog-grid { grid-template-columns: 1fr; min-width: 260px; }
    }
  `]
})
export class UserDialogComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly userService = inject(UserService);
  private readonly notification = inject(NotificationService);

  readonly saving = signal(false);
  readonly hidePass = signal(true);
  readonly errorMessage = signal<string | null>(null);
  readonly isEdit: boolean;

  readonly form = this.fb.group({
    fullName: ['', [Validators.required, Validators.maxLength(150)]],
    username: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(80), Validators.pattern(/^[a-zA-Z0-9._-]+$/)]],
    email: ['', [Validators.required, Validators.email, Validators.maxLength(150)]],
    password: ['', [Validators.required, Validators.pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,100}$/)]],
    confirmPassword: ['', Validators.required],
    role: ['STOREKEEPER' as UserRole, Validators.required],
    active: [true, Validators.required]
  }, { validators: matchPasswords });

  constructor(
    public readonly dialogRef: MatDialogRef<UserDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public readonly data: User | null
  ) {
    this.isEdit = Boolean(data?.userId);
  }

  ngOnInit(): void {
    if (this.isEdit && this.data) {
      this.form.controls.password.clearValidators();
      this.form.controls.confirmPassword.clearValidators();
      this.form.clearValidators();
      this.form.patchValue({
        fullName: this.data.fullName,
        username: this.data.username,
        email: this.data.email,
        role: this.data.role,
        active: this.data.active
      });
      this.form.updateValueAndValidity();
    }
  }

  submit(): void {
    if (this.form.invalid) return;
    this.saving.set(true);
    this.errorMessage.set(null);

    const raw = this.form.getRawValue();
    if (this.isEdit && this.data) {
      this.userService.update(this.data.userId, {
        fullName: (raw.fullName || '').trim(),
        username: (raw.username || '').trim(),
        email: (raw.email || '').trim(),
        role: raw.role || 'STOREKEEPER',
        active: Boolean(raw.active)
      }).subscribe({
        next: () => {
          this.notification.success('User account updated.');
          this.dialogRef.close(true);
        },
        error: err => {
          this.errorMessage.set(extractApiErrorMessage(err));
          this.saving.set(false);
        }
      });
    } else {
      this.userService.create({
        fullName: (raw.fullName || '').trim(),
        username: (raw.username || '').trim(),
        email: (raw.email || '').trim(),
        password: raw.password || '',
        confirmPassword: raw.confirmPassword || '',
        role: raw.role || 'STOREKEEPER',
        active: Boolean(raw.active)
      }).subscribe({
        next: () => {
          this.notification.success('User account created.');
          this.dialogRef.close(true);
        },
        error: err => {
          this.errorMessage.set(extractApiErrorMessage(err));
          this.saving.set(false);
        }
      });
    }
  }
}
