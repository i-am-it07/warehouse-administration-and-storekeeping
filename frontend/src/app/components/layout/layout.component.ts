import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { BreakpointObserver } from '@angular/cdk/layout';
import { MatSidenavModule } from '@angular/material/sidenav';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatListModule } from '@angular/material/list';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatBadgeModule } from '@angular/material/badge';
import { MatMenuModule } from '@angular/material/menu';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatDividerModule } from '@angular/material/divider';
import { DashboardService } from '../../services/dashboard.service';
import { AuthService } from '../../services/auth.service';
import { LowStockAlert } from '../../models/warehouse.models';
import { StatusBadgeComponent } from '../../shared/components/status-badge/status-badge.component';

interface NavItem {
  label: string;
  route: string;
  icon: string;
}

@Component({
  selector: 'app-layout',
  standalone: true,
  imports: [
    CommonModule,
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    FormsModule,
    MatSidenavModule,
    MatToolbarModule,
    MatListModule,
    MatIconModule,
    MatButtonModule,
    MatBadgeModule,
    MatMenuModule,
    MatTooltipModule,
    MatDividerModule,
    StatusBadgeComponent
  ],
  templateUrl: './layout.component.html',
  styleUrl: './layout.component.css'
})
export class LayoutComponent implements OnInit {
  private readonly breakpointObserver = inject(BreakpointObserver);
  private readonly dashboardService = inject(DashboardService);
  private readonly router = inject(Router);
  readonly authService = inject(AuthService);

  readonly isMobile = signal(false);
  readonly sidenavOpened = signal(true);
  readonly lowStockAlerts = signal<LowStockAlert[]>([]);
  searchQuery = '';

  readonly navItems = computed<NavItem[]>(() => {
    if (this.authService.isAdmin()) {
      return [
        { label: 'Dashboard', route: '/dashboard', icon: 'home' },
        { label: 'Items', route: '/items', icon: 'inventory_2' },
        { label: 'Categories', route: '/categories', icon: 'grid_view' },
        { label: 'Warehouses', route: '/warehouses', icon: 'warehouse' },
        { label: 'Suppliers', route: '/suppliers', icon: 'groups' },
        { label: 'Stock Receipts', route: '/receipts', icon: 'add_box' },
        { label: 'Stock Issues', route: '/issues', icon: 'indeterminate_check_box' },
        { label: 'Stock Movements', route: '/movements', icon: 'swap_horiz' },
        { label: 'Reports', route: '/reports', icon: 'description' },
        { label: 'User Management', route: '/users', icon: 'manage_accounts' },
        { label: 'My Profile', route: '/profile', icon: 'account_circle' }
      ];
    }
    return [
      { label: 'Dashboard', route: '/dashboard', icon: 'home' },
      { label: 'Inventory', route: '/items', icon: 'inventory_2' },
      { label: 'Stock Receipts', route: '/receipts', icon: 'add_box' },
      { label: 'Stock Issues', route: '/issues', icon: 'indeterminate_check_box' },
      { label: 'Stock Movements', route: '/movements', icon: 'swap_horiz' },
      { label: 'Reports', route: '/reports', icon: 'description' },
      { label: 'My Profile', route: '/profile', icon: 'account_circle' }
    ];
  });

  ngOnInit(): void {
    this.breakpointObserver.observe(['(max-width: 960px)']).subscribe(result => {
      this.isMobile.set(result.matches);
      this.sidenavOpened.set(!result.matches);
    });
    this.refreshAlerts();
  }

  refreshAlerts(): void {
    this.dashboardService.getLowStockAlerts().subscribe({
      next: alerts => this.lowStockAlerts.set(alerts),
      error: () => this.lowStockAlerts.set([])
    });
  }

  toggleSidenav(): void {
    this.sidenavOpened.update(v => !v);
  }

  onNavClick(): void {
    if (this.isMobile()) {
      this.sidenavOpened.set(false);
    }
    this.refreshAlerts();
  }

  onGlobalSearch(): void {
    const q = this.searchQuery.trim();
    this.router.navigate(['/items'], { queryParams: q ? { search: q } : {} });
  }

  goToRestock(alert: LowStockAlert): void {
    this.router.navigate(['/receipts'], {
      queryParams: { itemId: alert.itemId, warehouseId: alert.warehouseId }
    });
  }

  goToLowStockReport(): void {
    this.router.navigate(['/reports'], { queryParams: { tab: 'low-stock' } });
  }

  logout(): void {
    this.authService.logout();
  }
}
