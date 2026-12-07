import { Routes } from '@angular/router';
import { LayoutComponent } from './components/layout/layout.component';
import { authGuard, guestGuard, roleGuard } from './core/guards/auth.guard';

export const routes: Routes = [
  {
    path: 'login',
    canActivate: [guestGuard],
    loadComponent: () => import('./pages/login/login.component').then(m => m.LoginComponent)
  },
  {
    path: '',
    component: LayoutComponent,
    canActivate: [authGuard],
    children: [
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
      { path: 'dashboard', loadComponent: () => import('./pages/dashboard/dashboard.component').then(m => m.DashboardComponent) },
      { path: 'items', loadComponent: () => import('./pages/items/items.component').then(m => m.ItemsComponent) },
      {
        path: 'categories',
        canActivate: [roleGuard],
        data: { roles: ['ADMIN'] },
        loadComponent: () => import('./pages/categories/categories.component').then(m => m.CategoriesComponent)
      },
      {
        path: 'warehouses',
        canActivate: [roleGuard],
        data: { roles: ['ADMIN'] },
        loadComponent: () => import('./pages/warehouses/warehouses.component').then(m => m.WarehousesComponent)
      },
      {
        path: 'suppliers',
        canActivate: [roleGuard],
        data: { roles: ['ADMIN'] },
        loadComponent: () => import('./pages/suppliers/suppliers.component').then(m => m.SuppliersComponent)
      },
      { path: 'receipts', loadComponent: () => import('./pages/receipts/receipts.component').then(m => m.ReceiptsComponent) },
      { path: 'issues', loadComponent: () => import('./pages/issues/issues.component').then(m => m.IssuesComponent) },
      { path: 'movements', loadComponent: () => import('./pages/movements/movements.component').then(m => m.MovementsComponent) },
      { path: 'reports', loadComponent: () => import('./pages/reports/reports.component').then(m => m.ReportsComponent) },
      {
        path: 'users',
        canActivate: [roleGuard],
        data: { roles: ['ADMIN'] },
        loadComponent: () => import('./pages/users/users.component').then(m => m.UsersComponent)
      },
      { path: 'profile', loadComponent: () => import('./pages/profile/profile.component').then(m => m.ProfileComponent) }
    ]
  },
  { path: '**', redirectTo: 'dashboard' }
];
