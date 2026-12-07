import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-status-badge',
  standalone: true,
  imports: [CommonModule],
  template: `<span class="status-pill" [ngClass]="badgeClass">{{ label }}</span>`,
  styles: [`
    .status-pill {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      padding: 3px 10px;
      border-radius: 999px;
      font-size: 11px;
      font-weight: 700;
      letter-spacing: 0.04em;
      text-transform: uppercase;
      white-space: nowrap;
    }
    .badge-receipt, .badge-in-stock {
      background-color: #16a36a;
      color: #ffffff;
    }
    .badge-issue {
      background-color: #f59e0b;
      color: #ffffff;
    }
    .badge-low {
      background-color: #f5b942;
      color: #ffffff;
    }
    .badge-critical, .badge-out {
      background-color: #dc3545;
      color: #ffffff;
    }
  `]
})
export class StatusBadgeComponent {
  @Input({ required: true }) status!: string;

  get label(): string {
    switch (this.status) {
      case 'IN_STOCK': return 'IN STOCK';
      case 'OUT_OF_STOCK': return 'OUT OF STOCK';
      default: return this.status;
    }
  }

  get badgeClass(): string {
    switch (this.status) {
      case 'RECEIPT': return 'badge-receipt';
      case 'ISSUE': return 'badge-issue';
      case 'IN_STOCK': return 'badge-in-stock';
      case 'LOW': return 'badge-low';
      case 'CRITICAL': return 'badge-critical';
      case 'OUT_OF_STOCK': return 'badge-out';
      default: return 'badge-in-stock';
    }
  }
}
