import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { DashboardService } from '../../services/dashboard.service';
import { ReportService } from '../../services/report.service';
import { AuthService } from '../../services/auth.service';
import {
  DashboardSummary,
  LowStockAlert,
  StockIssue,
  StockLevel,
  StockMovement,
  StockReceipt
} from '../../models/warehouse.models';
import { StatusBadgeComponent } from '../../shared/components/status-badge/status-badge.component';
import { extractApiErrorMessage } from '../../core/utils/api-error.util';

interface ChartBarGroup {
  label: string;
  warehouse: string;
  receipts: number;
  issues: number;
  receiptHeight: number;
  issueHeight: number;
}

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    MatIconModule,
    MatButtonModule,
    MatProgressSpinnerModule,
    MatTooltipModule,
    StatusBadgeComponent
  ],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.css'
})
export class DashboardComponent implements OnInit {
  private readonly dashboardService = inject(DashboardService);
  private readonly reportService = inject(ReportService);
  readonly authService = inject(AuthService);

  readonly loading = signal(true);
  readonly errorMessage = signal<string | null>(null);
  readonly summary = signal<DashboardSummary | null>(null);
  readonly lowStockAlerts = signal<LowStockAlert[]>([]);
  readonly recentMovements = signal<StockMovement[]>([]);
  readonly recentReceipts = signal<StockReceipt[]>([]);
  readonly recentIssues = signal<StockIssue[]>([]);
  readonly stockLevels = signal<StockLevel[]>([]);
  readonly now = new Date();

  readonly chartBars = computed<ChartBarGroup[]>(() => {
    const top = this.stockLevels().slice(0, 6);
    if (top.length === 0) return [];
    const maxVal = Math.max(...top.map(t => Math.max(t.totalReceipts, t.totalIssues)), 10);
    return top.map(t => ({
      label: t.itemName.length > 14 ? t.itemName.slice(0, 12) + '…' : t.itemName,
      warehouse: t.warehouseName,
      receipts: t.totalReceipts,
      issues: t.totalIssues,
      receiptHeight: Math.max(6, Math.round((t.totalReceipts / maxVal) * 115)),
      issueHeight: Math.max(6, Math.round((t.totalIssues / maxVal) * 115))
    }));
  });

  readonly donutSegments = computed(() => {
    const s = this.summary();
    if (!s || s.totalItems === 0) {
      return {
        inStockPct: 0,
        lowPct: 0,
        outPct: 0,
        inDash: '0 314.16',
        lowDash: '0 314.16',
        outDash: '0 314.16',
        lowOffset: 0,
        outOffset: 0
      };
    }
    const total = Math.max(s.inStockCount + s.lowStockBreakdownCount + s.outOfStockCount, 1);
    const circ = 2 * Math.PI * 50;
    const inPct = Math.round((s.inStockCount / total) * 100);
    const lowPct = Math.round((s.lowStockBreakdownCount / total) * 100);
    const outPct = Math.max(0, 100 - inPct - lowPct);

    const inLen = (s.inStockCount / total) * circ;
    const lowLen = (s.lowStockBreakdownCount / total) * circ;
    const outLen = (s.outOfStockCount / total) * circ;

    return {
      inStockPct: inPct,
      lowPct,
      outPct,
      inDash: `${inLen} ${circ}`,
      lowDash: `${lowLen} ${circ}`,
      outDash: `${outLen} ${circ}`,
      lowOffset: -inLen,
      outOffset: -(inLen + lowLen)
    };
  });

  ngOnInit(): void {
    this.loadDashboard();
  }

  loadDashboard(): void {
    this.loading.set(true);
    this.errorMessage.set(null);

    forkJoin({
      summary: this.dashboardService.getSummary(),
      lowStock: this.dashboardService.getLowStockAlerts(),
      recentMovements: this.dashboardService.getRecentMovements(5),
      recentReceipts: this.dashboardService.getRecentReceipts(5),
      recentIssues: this.dashboardService.getRecentIssues(5),
      stockByItem: this.reportService.getStockByItemReport()
    }).subscribe({
      next: ({ summary, lowStock, recentMovements, recentReceipts, recentIssues, stockByItem }) => {
        this.summary.set(summary);
        this.lowStockAlerts.set(lowStock.slice(0, 5));
        this.recentMovements.set(recentMovements);
        this.recentReceipts.set(recentReceipts);
        this.recentIssues.set(recentIssues);
        this.stockLevels.set(stockByItem);
        this.loading.set(false);
      },
      error: err => {
        this.errorMessage.set(extractApiErrorMessage(err, 'Failed to load dashboard data.'));
        this.loading.set(false);
      }
    });
  }
}
