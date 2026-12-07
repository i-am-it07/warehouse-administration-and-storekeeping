import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { AuthService } from '../../services/auth.service';
import { NotificationService } from '../../services/notification.service';
import { extractApiErrorMessage } from '../../core/utils/api-error.util';

function passwordsMatchValidator(group: AbstractControl): ValidationErrors | null {
  const newPass = group.get('newPassword')?.value;
  const confirm = group.get('confirmPassword')?.value;
  if (newPass && confirm && newPass !== confirm) {
    return { passwordMismatch: true };
  }
  return null;
}

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule
  ],
  template: `
    <div class="page-header">
      <div>
        <h1 class="page-title">My Profile</h1>
        <p class="page-subtitle">View your account details and update your password</p>
      </div>
    </div>

    <div class="profile-grid">
      <!-- Account Summary Card -->
      <section class="enterprise-card" *ngIf="authService.currentUser() as user">
        <div class="profile-hero">
          <div class="big-avatar">{{ authService.userInitials() }}</div>
          <div>
            <h2>{{ user.fullName }}</h2>
            <span class="role-badge" [class.admin-badge]="user.role === 'ADMIN'">
              {{ user.role }}
            </span>
          </div>
        </div>

        <div class="details-list">
          <div class="detail-row">
            <span class="lbl">User ID</span>
            <span class="val">#{{ user.userId }}</span>
          </div>
          <div class="detail-row">
            <span class="lbl">Username</span>
            <span class="val">{{ user.username }}</span>
          </div>
          <div class="detail-row">
            <span class="lbl">Email</span>
            <span class="val">{{ user.email }}</span>
          </div>
          <div class="detail-row">
            <span class="lbl">Account Status</span>
            <span class="status-pill" [class.active]="user.active">{{ user.active ? 'ACTIVE' : 'INACTIVE' }}</span>
          </div>
          <div class="detail-row">
            <span class="lbl">Member Since</span>
            <span class="val">{{ user.createdAt | date:'mediumDate' }}</span>
          </div>
        </div>
      </section>

      <!-- Change Password Card -->
      <section class="enterprise-card">
        <div class="section-heading">
          <mat-icon>lock_reset</mat-icon>
          <h2>Change Password</h2>
        </div>

        <div *ngIf="errorMessage()" class="error-banner">
          <mat-icon>error_outline</mat-icon>
          <span>{{ errorMessage() }}</span>
        </div>

        <form [formGroup]="passwordForm" (ngSubmit)="submitPassword()" class="password-form">
          <mat-form-field appearance="outline">
            <mat-label>Current Password</mat-label>
            <input matInput [type]="hideCurrent() ? 'password' : 'text'" formControlName="currentPassword" />
            <button mat-icon-button matSuffix type="button" (click)="hideCurrent.set(!hideCurrent())">
              <mat-icon>{{ hideCurrent() ? 'visibility_off' : 'visibility' }}</mat-icon>
            </button>
            <mat-error *ngIf="passwordForm.controls.currentPassword.hasError('required')">
              Current password is required
            </mat-error>
          </mat-form-field>

          <mat-form-field appearance="outline">
            <mat-label>New Password</mat-label>
            <input matInput [type]="hideNew() ? 'password' : 'text'" formControlName="newPassword" />
            <button mat-icon-button matSuffix type="button" (click)="hideNew.set(!hideNew())">
              <mat-icon>{{ hideNew() ? 'visibility_off' : 'visibility' }}</mat-icon>
            </button>
            <mat-hint>At least 8 chars with uppercase, lowercase, and a number</mat-hint>
            <mat-error *ngIf="passwordForm.controls.newPassword.hasError('required')">
              New password is required
            </mat-error>
            <mat-error *ngIf="passwordForm.controls.newPassword.hasError('pattern')">
              Include 8+ chars, uppercase, lowercase, and a number
            </mat-error>
          </mat-form-field>

          <mat-form-field appearance="outline">
            <mat-label>Confirm New Password</mat-label>
            <input matInput [type]="hideConfirm() ? 'password' : 'text'" formControlName="confirmPassword" />
            <button mat-icon-button matSuffix type="button" (click)="hideConfirm.set(!hideConfirm())">
              <mat-icon>{{ hideConfirm() ? 'visibility_off' : 'visibility' }}</mat-icon>
            </button>
            <mat-error *ngIf="passwordForm.controls.confirmPassword.hasError('required')">
              Please confirm your new password
            </mat-error>
          </mat-form-field>

          <div *ngIf="passwordForm.hasError('passwordMismatch') && passwordForm.controls.confirmPassword.touched" class="mismatch-note">
            New password and confirm password do not match.
          </div>

          <div class="form-actions">
            <button mat-flat-button class="btn-primary-navy" type="submit" [disabled]="passwordForm.invalid || saving()">
              <mat-icon>save</mat-icon>
              {{ saving() ? 'Updating...' : 'Update Password' }}
            </button>
          </div>
        </form>
      </section>
    </div>
  `,
  styles: [`
    .profile-grid {
      display: grid;
      grid-template-columns: 1fr 1.15fr;
      gap: 20px;
      align-items: start;
    }
    .profile-hero {
      display: flex;
      align-items: center;
      gap: 16px;
      padding-bottom: 18px;
      border-bottom: 1px solid var(--border-subtle);
      margin-bottom: 16px;
    }
    .big-avatar {
      width: 60px;
      height: 60px;
      border-radius: 50%;
      background: linear-gradient(135deg, #1f3864, #356ac3);
      color: #ffffff;
      font-size: 20px;
      font-weight: 700;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .profile-hero h2 { margin: 0 0 6px; font-size: 19px; color: var(--primary-navy); }
    .role-badge {
      display: inline-block;
      padding: 3px 10px;
      border-radius: 999px;
      font-size: 11px;
      font-weight: 700;
      background: #e0f2fe;
      color: #0369a1;
    }
    .role-badge.admin-badge {
      background: #ede9fe;
      color: #6d28d9;
    }
    .details-list { display: flex; flex-direction: column; gap: 12px; }
    .detail-row { display: flex; justify-content: space-between; align-items: center; font-size: 13.5px; }
    .lbl { color: var(--text-secondary); font-weight: 500; }
    .val { color: var(--text-primary); font-weight: 600; }
    .status-pill {
      padding: 2px 10px;
      border-radius: 999px;
      font-size: 11px;
      font-weight: 700;
      background: #fee2e2;
      color: #b91c1c;
    }
    .status-pill.active { background: #dcfce7; color: #15803d; }
    .section-heading { display: flex; align-items: center; gap: 8px; margin-bottom: 16px; }
    .section-heading h2 { margin: 0; font-size: 16px; font-weight: 700; color: var(--primary-navy); }
    .section-heading mat-icon { color: var(--primary-blue); }
    .password-form { display: flex; flex-direction: column; gap: 10px; }
    .mismatch-note { color: #dc3545; font-size: 12.5px; font-weight: 500; }
    .form-actions { display: flex; justify-content: flex-end; margin-top: 6px; }
    @media (max-width: 880px) { .profile-grid { grid-template-columns: 1fr; } }
  `]
})
export class ProfileComponent implements OnInit {
  readonly authService = inject(AuthService);
  private readonly fb = inject(FormBuilder);
  private readonly notification = inject(NotificationService);

  readonly hideCurrent = signal(true);
  readonly hideNew = signal(true);
  readonly hideConfirm = signal(true);
  readonly saving = signal(false);
  readonly errorMessage = signal<string | null>(null);

  readonly passwordForm = this.fb.nonNullable.group({
    currentPassword: ['', Validators.required],
    newPassword: ['', [Validators.required, Validators.pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,100}$/)]],
    confirmPassword: ['', Validators.required]
  }, { validators: passwordsMatchValidator });

  ngOnInit(): void {
    this.authService.refreshCurrentUser().subscribe({ error: () => {} });
  }

  submitPassword(): void {
    if (this.passwordForm.invalid) return;
    this.saving.set(true);
    this.errorMessage.set(null);

    this.authService.changePassword(this.passwordForm.getRawValue()).subscribe({
      next: () => {
        this.notification.success('Password updated successfully.');
        this.passwordForm.reset({ currentPassword: '', newPassword: '', confirmPassword: '' });
        this.saving.set(false);
      },
      error: err => {
        this.errorMessage.set(extractApiErrorMessage(err));
        this.saving.set(false);
      }
    });
  }
}
