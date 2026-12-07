import { Component, OnInit, ViewChild, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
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
import { User, UserRole } from '../../models/warehouse.models';
import { UserService } from '../../services/user.service';
import { AuthService } from '../../services/auth.service';
import { NotificationService } from '../../services/notification.service';
import { ConfirmDialogComponent } from '../../shared/components/confirm-dialog/confirm-dialog.component';
import { UserDialogComponent } from './user-dialog.component';
import { ResetPasswordDialogComponent } from './reset-password-dialog.component';
import { extractApiErrorMessage } from '../../core/utils/api-error.util';

@Component({
  selector: 'app-users',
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
        <h1 class="page-title">User Management</h1>
        <p class="page-subtitle">Manage Admin and Storekeeper accounts, roles, and access status</p>
      </div>
      <button mat-flat-button class="btn-primary-navy" (click)="openUserDialog()">
        <mat-icon>person_add</mat-icon>
        Add User
      </button>
    </div>

    <div *ngIf="errorMessage()" class="error-banner">
      <mat-icon>error_outline</mat-icon>
      <span>{{ errorMessage() }}</span>
    </div>

    <div class="enterprise-card">
      <div class="table-toolbar">
        <mat-form-field appearance="outline" class="search-field compact-field">
          <mat-label>Search users</mat-label>
          <mat-icon matPrefix>search</mat-icon>
          <input matInput [(ngModel)]="searchTerm" (ngModelChange)="loadUsers()" placeholder="Full name, username, or email..." />
        </mat-form-field>

        <mat-form-field appearance="outline" class="filter-field compact-field">
          <mat-label>Filter by Role</mat-label>
          <mat-select [(ngModel)]="roleFilter" (ngModelChange)="loadUsers()">
            <mat-option value="">All Roles</mat-option>
            <mat-option value="ADMIN">ADMIN</mat-option>
            <mat-option value="STOREKEEPER">STOREKEEPER</mat-option>
          </mat-select>
        </mat-form-field>

        <mat-form-field appearance="outline" class="filter-field compact-field">
          <mat-label>Filter by Status</mat-label>
          <mat-select [(ngModel)]="statusFilter" (ngModelChange)="loadUsers()">
            <mat-option [value]="null">All Statuses</mat-option>
            <mat-option [value]="true">Active</mat-option>
            <mat-option [value]="false">Inactive</mat-option>
          </mat-select>
        </mat-form-field>
      </div>

      <div *ngIf="loading()" class="loading-container">
        <mat-spinner diameter="40"></mat-spinner>
      </div>

      <div *ngIf="!loading()" class="table-wrapper">
        <table mat-table [dataSource]="dataSource" matSort class="full-width-table">
          <ng-container matColumnDef="userId">
            <th mat-header-cell *matHeaderCellDef mat-sort-header>User ID</th>
            <td mat-cell *matCellDef="let row" class="numeric-cell">#{{ row.userId }}</td>
          </ng-container>

          <ng-container matColumnDef="fullName">
            <th mat-header-cell *matHeaderCellDef mat-sort-header>Full Name</th>
            <td mat-cell *matCellDef="let row">
              <strong>{{ row.fullName }}</strong>
              <span *ngIf="isSelf(row)" class="you-tag">You</span>
            </td>
          </ng-container>

          <ng-container matColumnDef="email">
            <th mat-header-cell *matHeaderCellDef mat-sort-header>Email</th>
            <td mat-cell *matCellDef="let row">{{ row.email }}</td>
          </ng-container>

          <ng-container matColumnDef="username">
            <th mat-header-cell *matHeaderCellDef mat-sort-header>Username</th>
            <td mat-cell *matCellDef="let row" class="mono">{{ row.username }}</td>
          </ng-container>

          <ng-container matColumnDef="role">
            <th mat-header-cell *matHeaderCellDef mat-sort-header>Role</th>
            <td mat-cell *matCellDef="let row">
              <span class="role-pill" [class.admin-pill]="row.role === 'ADMIN'">{{ row.role }}</span>
            </td>
          </ng-container>

          <ng-container matColumnDef="active">
            <th mat-header-cell *matHeaderCellDef mat-sort-header>Account Status</th>
            <td mat-cell *matCellDef="let row">
              <span class="status-pill" [class.active-pill]="row.active">{{ row.active ? 'ACTIVE' : 'INACTIVE' }}</span>
            </td>
          </ng-container>

          <ng-container matColumnDef="createdAt">
            <th mat-header-cell *matHeaderCellDef mat-sort-header>Date Created</th>
            <td mat-cell *matCellDef="let row">{{ row.createdAt | date:'MMM d, y' }}</td>
          </ng-container>

          <ng-container matColumnDef="actions">
            <th mat-header-cell *matHeaderCellDef>Actions</th>
            <td mat-cell *matCellDef="let row">
              <button mat-icon-button color="primary" matTooltip="Edit user" (click)="openUserDialog(row)">
                <mat-icon>edit</mat-icon>
              </button>
              <button mat-icon-button matTooltip="Reset password" (click)="openResetPassword(row)">
                <mat-icon>lock_reset</mat-icon>
              </button>
              <button
                mat-icon-button
                [color]="row.active ? 'warn' : 'primary'"
                [disabled]="isSelf(row) && row.active"
                [matTooltip]="isSelf(row) ? 'Cannot deactivate your own account' : (row.active ? 'Deactivate account' : 'Activate account')"
                (click)="toggleStatus(row)"
              >
                <mat-icon>{{ row.active ? 'person_off' : 'how_to_reg' }}</mat-icon>
              </button>
            </td>
          </ng-container>

          <tr mat-header-row *matHeaderRowDef="displayedColumns"></tr>
          <tr mat-row *matRowDef="let row; columns: displayedColumns;"></tr>
        </table>

        <div *ngIf="dataSource.data.length === 0" class="empty-state">
          <mat-icon>manage_accounts</mat-icon>
          <p>No users match the selected filters.</p>
        </div>

        <mat-paginator [pageSizeOptions]="[10, 25, 50]" showFirstLastButtons></mat-paginator>
      </div>
    </div>
  `,
  styles: [`
    .mono { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 12.5px; }
    .you-tag {
      margin-left: 6px;
      padding: 1px 7px;
      border-radius: 999px;
      font-size: 10px;
      font-weight: 700;
      background: #dbeafe;
      color: #1d4ed8;
    }
    .role-pill {
      display: inline-block;
      padding: 3px 10px;
      border-radius: 999px;
      font-size: 11px;
      font-weight: 700;
      background: #e0f2fe;
      color: #0369a1;
    }
    .role-pill.admin-pill { background: #ede9fe; color: #6d28d9; }
    .status-pill {
      display: inline-block;
      padding: 3px 10px;
      border-radius: 999px;
      font-size: 11px;
      font-weight: 700;
      background: #fee2e2;
      color: #b91c1c;
    }
    .status-pill.active-pill { background: #dcfce7; color: #15803d; }
  `]
})
export class UsersComponent implements OnInit {
  private readonly userService = inject(UserService);
  private readonly authService = inject(AuthService);
  private readonly notification = inject(NotificationService);
  private readonly dialog = inject(MatDialog);

  readonly displayedColumns = ['userId', 'fullName', 'email', 'username', 'role', 'active', 'createdAt', 'actions'];
  readonly dataSource = new MatTableDataSource<User>([]);
  readonly loading = signal(true);
  readonly errorMessage = signal<string | null>(null);

  searchTerm = '';
  roleFilter: UserRole | '' = '';
  statusFilter: boolean | null = null;

  @ViewChild(MatPaginator) set paginator(p: MatPaginator) { if (p) this.dataSource.paginator = p; }
  @ViewChild(MatSort) set sort(s: MatSort) { if (s) this.dataSource.sort = s; }

  ngOnInit(): void {
    this.loadUsers();
  }

  isSelf(user: User): boolean {
    return this.authService.currentUser()?.userId === user.userId;
  }

  loadUsers(): void {
    this.errorMessage.set(null);
    this.userService.getAll(this.searchTerm, this.roleFilter, this.statusFilter).subscribe({
      next: rows => {
        this.dataSource.data = rows;
        this.loading.set(false);
      },
      error: err => {
        this.errorMessage.set(extractApiErrorMessage(err));
        this.loading.set(false);
      }
    });
  }

  openUserDialog(user?: User): void {
    const ref = this.dialog.open(UserDialogComponent, {
      width: '540px',
      data: user ?? null
    });
    ref.afterClosed().subscribe(saved => {
      if (saved) this.loadUsers();
    });
  }

  openResetPassword(user: User): void {
    this.dialog.open(ResetPasswordDialogComponent, {
      width: '430px',
      data: user
    });
  }

  toggleStatus(user: User): void {
    const nextActive = !user.active;
    const actionLabel = nextActive ? 'Activate' : 'Deactivate';
    const ref = this.dialog.open(ConfirmDialogComponent, {
      width: '410px',
      data: {
        title: `${actionLabel} User Account`,
        message: `Are you sure you want to ${actionLabel.toLowerCase()} "${user.fullName}" (${user.username})?`,
        confirmLabel: actionLabel,
        confirmColor: nextActive ? 'primary' : 'warn'
      }
    });
    ref.afterClosed().subscribe(confirmed => {
      if (!confirmed) return;
      this.userService.updateStatus(user.userId, nextActive).subscribe({
        next: () => {
          this.notification.success(`User ${user.username} ${nextActive ? 'activated' : 'deactivated'}.`);
          this.loadUsers();
        },
        error: err => this.notification.error(extractApiErrorMessage(err))
      });
    });
  }
}
