import { Component, Inject, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { User } from '../../models/warehouse.models';
import { UserService } from '../../services/user.service';
import { NotificationService } from '../../services/notification.service';
import { extractApiErrorMessage } from '../../core/utils/api-error.util';

function matchResetPasswords(group: AbstractControl): ValidationErrors | null {
  const p = group.get('newPassword')?.value;
  const c = group.get('confirmPassword')?.value;
  if (p && c && p !== c) return { passwordMismatch: true };
  return null;
}

@Component({
  selector: 'app-reset-password-dialog',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule
  ],
  template: `
    <h2 mat-dialog-title>Reset Password &mdash; {{ user.fullName }}</h2>
    <form [formGroup]="form" (ngSubmit)="submit()">
      <mat-dialog-content class="dialog-stack">
        <div *ngIf="errorMessage()" class="error-banner">{{ errorMessage() }}</div>

        <mat-form-field appearance="outline">
          <mat-label>New Password</mat-label>
          <input matInput [type]="hide() ? 'password' : 'text'" formControlName="newPassword" />
          <button mat-icon-button matSuffix type="button" (click)="hide.set(!hide())">
            <mat-icon>{{ hide() ? 'visibility_off' : 'visibility' }}</mat-icon>
          </button>
          <mat-hint>8+ chars, uppercase, lowercase, and a number</mat-hint>
          <mat-error *ngIf="form.controls.newPassword.hasError('required')">New password is required</mat-error>
          <mat-error *ngIf="form.controls.newPassword.hasError('pattern')">Needs 8+ chars, upper, lower &amp; number</mat-error>
        </mat-form-field>

        <mat-form-field appearance="outline">
          <mat-label>Confirm Password</mat-label>
          <input matInput [type]="hide() ? 'password' : 'text'" formControlName="confirmPassword" />
          <mat-error *ngIf="form.controls.confirmPassword.hasError('required')">Confirm password is required</mat-error>
        </mat-form-field>

        <div *ngIf="form.hasError('passwordMismatch') && form.controls.confirmPassword.touched" class="mismatch">
          Passwords do not match.
        </div>
      </mat-dialog-content>

      <mat-dialog-actions align="end">
        <button mat-button type="button" (click)="dialogRef.close(false)" [disabled]="saving()">Cancel</button>
        <button mat-flat-button color="primary" type="submit" [disabled]="form.invalid || saving()">
          {{ saving() ? 'Resetting...' : 'Reset Password' }}
        </button>
      </mat-dialog-actions>
    </form>
  `,
  styles: [`
    .dialog-stack { display: flex; flex-direction: column; gap: 10px; min-width: 380px; padding-top: 8px; }
    .mismatch { color: #dc3545; font-size: 12px; font-weight: 500; }
    @media (max-width: 480px) { .dialog-stack { min-width: 260px; } }
  `]
})
export class ResetPasswordDialogComponent {
  private readonly fb = inject(FormBuilder);
  private readonly userService = inject(UserService);
  private readonly notification = inject(NotificationService);

  readonly hide = signal(true);
  readonly saving = signal(false);
  readonly errorMessage = signal<string | null>(null);

  readonly form = this.fb.nonNullable.group({
    newPassword: ['', [Validators.required, Validators.pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,100}$/)]],
    confirmPassword: ['', Validators.required]
  }, { validators: matchResetPasswords });

  constructor(
    public readonly dialogRef: MatDialogRef<ResetPasswordDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public readonly user: User
  ) {}

  submit(): void {
    if (this.form.invalid) return;
    this.saving.set(true);
    this.errorMessage.set(null);

    this.userService.resetPassword(this.user.userId, this.form.getRawValue()).subscribe({
      next: () => {
        this.notification.success(`Password reset for ${this.user.username}.`);
        this.dialogRef.close(true);
      },
      error: err => {
        this.errorMessage.set(extractApiErrorMessage(err));
        this.saving.set(false);
      }
    });
  }
}
