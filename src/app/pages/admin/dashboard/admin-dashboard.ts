import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AdminStats } from '../../../models/iadmin';
import { AdminApiService } from '../../../services/admin-api-service';
import { I18nService } from '../../../services/i18n-service';
import { PriceService } from '../../../services/price-service';

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [RouterLink],
  template: `
    <section class="page-head">
      <div>
        <h1 class="page-title">{{ i18n.t('admin.dashboard.title') }}</h1>
      </div>
      <span class="live-chip">
        <span class="live-chip__dot"></span>
        {{ i18n.t('admin.dashboard.live') }}
      </span>
    </section>

    @if (loading()) {
      <div class="stat-grid">
        @for (item of [1, 2, 3, 4]; track item) {
          <div class="stat-card skeleton" style="block-size: 108px"></div>
        }
      </div>
    } @else if (error()) {
      <div class="state-panel">
        <h2 class="state-panel__title">{{ i18n.t('errors.title') }}</h2>
        <p class="state-panel__text">{{ error() }}</p>
        <button class="btn btn-primary" type="button" (click)="load()">
          {{ i18n.t('controls.retry') }}
        </button>
      </div>
    } @else if (stats(); as data) {
      <div class="stat-grid">
        <article class="stat-card">
          <span class="stat-card__label">{{ i18n.t('admin.dashboard.products') }}</span>
          <strong class="stat-card__value">{{ data.products }}</strong>
          <span class="stat-card__note">
            {{ i18n.t('admin.dashboard.lowStock') }}: {{ data.lowStock }} ·
            {{ i18n.t('admin.dashboard.outOfStock') }}: {{ data.outOfStock }}
          </span>
        </article>

        <article class="stat-card">
          <span class="stat-card__label">{{ i18n.t('admin.dashboard.orders') }}</span>
          <strong class="stat-card__value">{{ data.orders }}</strong>
          <span class="stat-card__note">
            {{ i18n.t('admin.dashboard.pendingOrders') }}: {{ data.pendingOrders }}
          </span>
        </article>

        <article class="stat-card stat-card--accent">
          <span class="stat-card__label">{{ i18n.t('admin.dashboard.revenue') }}</span>
          <strong class="stat-card__value">{{ price.format(data.revenue) }}</strong>
          <span class="stat-card__note">{{ i18n.t('admin.dashboard.revenueNote') }}</span>
        </article>

        <article class="stat-card">
          <span class="stat-card__label">{{ i18n.t('admin.dashboard.confirmedOrders') }}</span>
          <strong class="stat-card__value">{{ data.confirmedOrders }}</strong>
          <span class="stat-card__note">
            {{ i18n.t('admin.dashboard.pendingOrders') }}: {{ data.pendingOrders }} ·
            {{ i18n.t('admin.dashboard.cancelledOrders') }}: {{ data.cancelledOrders }}
          </span>
        </article>
      </div>

      <div class="panel-grid">
        <section class="panel">
          <header class="panel__head">
            <h2 class="panel__title">{{ i18n.t('admin.dashboard.recentOrders') }}</h2>
            <a class="panel__link" routerLink="/admin/orders">
              {{ i18n.t('admin.dashboard.viewAll') }}
            </a>
          </header>

          @if (data.recentOrders.length === 0) {
            <p class="panel__empty">{{ i18n.t('admin.dashboard.noOrders') }}</p>
          } @else {
            <table class="table">
              <thead>
                <tr>
                  <th>{{ i18n.t('admin.orders.orderNumber') }}</th>
                  <th>{{ i18n.t('admin.orders.customer') }}</th>
                  <th>{{ i18n.t('admin.orders.subtotal') }}</th>
                  <th>{{ i18n.t('admin.orders.status') }}</th>
                </tr>
              </thead>
              <tbody>
                @for (order of data.recentOrders; track order.id) {
                  <tr>
                    <td class="mono">#{{ order.id.slice(-6).toUpperCase() }}</td>
                    <td>{{ order.customer.fullName }}</td>
                    <td class="mono">{{ price.format(order.subtotal) }}</td>
                    <td>
                      <span class="status status--{{ order.status }}">
                        {{ i18n.t('admin.orders.status_' + order.status) }}
                      </span>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          }
        </section>

        <section class="panel">
          <header class="panel__head">
            <h2 class="panel__title">{{ i18n.t('admin.dashboard.recentActivity') }}</h2>
            <a class="panel__link" routerLink="/admin/activity-log">
              {{ i18n.t('admin.dashboard.viewAll') }}
            </a>
          </header>

          @if (visibleActivity(data.recentActivity).length === 0) {
            <p class="panel__empty">{{ i18n.t('admin.dashboard.noActivity') }}</p>
          } @else {
            <ul class="feed">
              @for (entry of visibleActivity(data.recentActivity); track entry.id) {
                <li class="feed__item">
                  <span class="feed__action feed__action--{{ entry.action }}">
                    {{ i18n.t('admin.activity.actions.' + entry.action) }}
                  </span>
                  <div class="feed__body">
                    <span class="feed__label">{{ entry.label }}</span>
                    <span class="feed__meta">
                      {{ entry.actor.name }} · {{ formatDate(entry.createdAt) }}
                    </span>
                  </div>
                </li>
              }
            </ul>
          }
        </section>
      </div>
    }
  `,
  styles: `
    .page-head {
      display: flex;
      flex-wrap: wrap;
      align-items: flex-start;
      justify-content: space-between;
      gap: 16px;
      margin-block-end: 24px;
    }

    .page-title {
      font-size: 1.75rem;
      margin-block-end: 6px;
    }

    .page-sub {
      color: var(--text-muted);
      font-size: 0.9375rem;
    }

    .live-chip {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 6px 12px;
      border: 1px solid var(--hairline-strong);
      border-radius: var(--radius-pill);
      font-size: 0.75rem;
      font-weight: 600;
      color: var(--text-muted);
    }

    .live-chip__dot {
      inline-size: 7px;
      block-size: 7px;
      border-radius: 50%;
      background-color: var(--accent);
      box-shadow: 0 0 0 3px var(--accent-glow);
    }

    .stat-grid {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: 16px;
      margin-block-end: 24px;
    }

    .stat-card {
      display: flex;
      flex-direction: column;
      gap: 6px;
      padding: 20px;
      border: 1px solid var(--hairline);
      border-radius: var(--radius-sm);
      background-color: var(--surface);
    }

    .stat-card--accent {
      border-color: var(--accent);
      box-shadow: inset 0 0 0 1px var(--accent-glow);
    }

    .stat-card__label {
      font-size: 0.8125rem;
      color: var(--text-muted);
    }

    .stat-card__value {
      font-family: var(--font-heading);
      font-size: 1.875rem;
      font-weight: 600;
      font-variant-numeric: tabular-nums;
    }

    .stat-card__note {
      font-size: 0.75rem;
      color: var(--text-muted);
    }

    .panel-grid {
      display: grid;
      grid-template-columns: minmax(0, 1.35fr) minmax(0, 1fr);
      gap: 16px;
    }

    .panel {
      border: 1px solid var(--hairline);
      border-radius: var(--radius-sm);
      background-color: var(--surface);
      overflow: hidden;
    }

    .panel__head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding: 16px 20px;
      border-block-end: 1px solid var(--hairline);
    }

    .panel__title {
      font-size: 1rem;
    }

    .panel__link {
      font-size: 0.8125rem;
      color: var(--text-muted);
      border-block-end: 1px solid var(--hairline-strong);
    }

    .panel__link:hover {
      color: var(--text);
    }

    .panel__empty {
      padding: 28px 20px;
      color: var(--text-muted);
      font-size: 0.875rem;
    }

    .table {
      inline-size: 100%;
      border-collapse: collapse;
      font-size: 0.875rem;
    }

    .table th {
      text-align: start;
      font-size: 0.75rem;
      font-weight: 600;
      color: var(--text-muted);
      padding: 10px 20px;
      border-block-end: 1px solid var(--hairline);
    }

    .table td {
      padding: 12px 20px;
      border-block-end: 1px solid var(--hairline);
    }

    .table tr:last-child td {
      border-block-end: 0;
    }

    .mono {
      font-variant-numeric: tabular-nums;
      font-feature-settings: 'tnum';
    }

    .status {
      display: inline-flex;
      padding: 2px 10px;
      border-radius: var(--radius-pill);
      font-size: 0.75rem;
      font-weight: 600;
      border: 1px solid var(--hairline-strong);
    }

    .status--pending {
      color: #f0b429;
      border-color: rgba(240, 180, 41, 0.4);
      background-color: rgba(240, 180, 41, 0.1);
    }

    .status--confirmed {
      color: var(--accent);
      border-color: var(--accent);
      background-color: var(--accent-glow);
    }

    .status--cancelled {
      color: var(--danger);
      border-color: var(--danger-border);
      background-color: var(--danger-bg);
    }

    .feed {
      list-style: none;
      margin: 0;
      padding: 0;
    }

    .feed__item {
      display: flex;
      gap: 12px;
      padding: 14px 20px;
      border-block-end: 1px solid var(--hairline);
    }

    .feed__item:last-child {
      border-block-end: 0;
    }

    .feed__action {
      flex-shrink: 0;
      align-self: flex-start;
      padding: 2px 8px;
      border-radius: var(--radius-xs);
      font-size: 0.6875rem;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      border: 1px solid var(--hairline-strong);
      color: var(--text-muted);
    }

    .feed__action--create {
      color: var(--accent);
      border-color: var(--accent);
    }

    .feed__action--delete {
      color: var(--danger);
      border-color: var(--danger-border);
    }

    .feed__action--status-change {
      color: #7cc4ff;
      border-color: rgba(124, 196, 255, 0.4);
    }

    .feed__body {
      display: flex;
      flex-direction: column;
      gap: 2px;
      min-inline-size: 0;
    }

    .feed__label {
      font-size: 0.875rem;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .feed__meta {
      font-size: 0.75rem;
      color: var(--text-muted);
    }

    .note {
      margin-block-start: 20px;
      font-size: 0.8125rem;
      color: var(--text-muted);
      border-inline-start: 2px solid var(--accent);
      padding-inline-start: 12px;
    }

    @media (max-width: 1099px) {
      .stat-grid {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }

      .panel-grid {
        grid-template-columns: minmax(0, 1fr);
      }
    }

    @media (max-width: 599px) {
      .stat-grid {
        grid-template-columns: minmax(0, 1fr);
      }
    }
  `,
})
export class AdminDashboardComponent implements OnInit {
  readonly i18n = inject(I18nService);
  readonly price = inject(PriceService);
  private readonly api = inject(AdminApiService);

  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly stats = signal<AdminStats | null>(null);

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);

    this.api.stats().subscribe({
      next: (stats) => {
        this.stats.set(stats);
        this.loading.set(false);
      },
      error: () => {
        this.error.set(this.i18n.t('errors.network'));
        this.loading.set(false);
      },
    });
  }

  visibleActivity(entries: AdminStats['recentActivity']): AdminStats['recentActivity'] {
    return entries.filter((entry) => entry.actor.email?.trim().toLowerCase() !== 'admin@raff.local');
  }

  formatDate(iso: string): string {
    if (!iso) {
      return '';
    }
    return new Intl.DateTimeFormat(this.i18n.lang() === 'ar' ? 'ar-EG' : 'en-GB', {
      dateStyle: 'medium',
      timeStyle: 'short',
      numberingSystem: 'latn',
    }).format(new Date(iso));
  }
}
