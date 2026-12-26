import { Component, OnInit, inject, signal } from '@angular/core';
import { AdminOrder, AdminOrderStatus } from '../../../models/iadmin';
import { AdminApiService } from '../../../services/admin-api-service';
import { I18nService } from '../../../services/i18n-service';
import { PriceService } from '../../../services/price-service';
import { ToastService } from '../../../services/toast-service';

const STATUSES: Array<AdminOrderStatus | ''> = ['', 'pending', 'confirmed', 'cancelled'];

@Component({
  selector: 'app-admin-orders',
  standalone: true,
  template: `
    <section class="page-head">
      <div>
        <h1 class="page-title">{{ i18n.t('admin.orders.title') }}</h1>
      </div>
      <span class="count-chip">{{ i18n.t('admin.orders.count', { count: total() }) }}</span>
    </section>

    <div class="tabs" role="tablist">
      @for (item of statuses; track item) {
        <button
          type="button"
          role="tab"
          class="tabs__tab"
          [class.tabs__tab--active]="status() === item"
          [attr.aria-selected]="status() === item"
          (click)="setStatus(item)"
        >
          {{ item === '' ? i18n.t('admin.orders.all') : i18n.t('admin.orders.status_' + item) }}
        </button>
      }
    </div>

    @if (loading()) {
      <div class="table-wrap skeleton" style="block-size: 280px"></div>
    } @else if (error()) {
      <div class="state-panel">
        <p class="state-panel__text">{{ error() }}</p>
        <button class="btn btn-primary" type="button" (click)="load()">
          {{ i18n.t('controls.retry') }}
        </button>
      </div>
    } @else if (orders().length === 0) {
      <div class="state-panel">
        <h2 class="state-panel__title">{{ i18n.t('admin.orders.emptyTitle') }}</h2>
        <p class="state-panel__text">{{ i18n.t('admin.orders.emptyBody') }}</p>
      </div>
    } @else {
      <div class="table-wrap">
        <table class="table">
          <thead>
            <tr>
              <th>{{ i18n.t('admin.orders.orderNumber') }}</th>
              <th>{{ i18n.t('admin.orders.customer') }}</th>
              <th>{{ i18n.t('admin.orders.items') }}</th>
              <th>{{ i18n.t('admin.orders.subtotal') }}</th>
              <th>{{ i18n.t('admin.orders.date') }}</th>
              <th>{{ i18n.t('admin.orders.status') }}</th>
            </tr>
          </thead>
          <tbody>
            @for (order of orders(); track order.id) {
              <tr>
                <td class="mono">#{{ order.id.slice(-6).toUpperCase() }}</td>
                <td>
                  <div class="customer">
                    <span class="customer__name">{{ order.customer.fullName }}</span>
                    <span class="customer__meta" dir="ltr">{{ order.customer.phone }}</span>
                    @if (order.customer.city) {
                      <span class="customer__meta">{{ order.customer.city }}</span>
                    }
                  </div>
                </td>
                <td>
                  <div class="lines">
                    @for (line of order.items; track line.productId) {
                      <span class="lines__row">{{ line.quantity }} × {{ line.name }}</span>
                    }
                  </div>
                </td>
                <td class="mono">{{ price.format(order.subtotal) }}</td>
                <td class="mono date">{{ formatDate(order.createdAt) }}</td>
                <td>
                  <select
                    class="field-select status-select"
                    [value]="order.status"
                    [disabled]="updating() === order.id"
                    (change)="changeStatus(order, $event)"
                  >
                    @for (item of statuses; track item) {
                      @if (item !== '') {
                        <option [value]="item">{{ i18n.t('admin.orders.status_' + item) }}</option>
                      }
                    }
                  </select>
                </td>
              </tr>
            }
          </tbody>
        </table>
      </div>

      @if (pages() > 1) {
        <div class="pager">
          <button class="btn btn-secondary" type="button" [disabled]="page() <= 1" (click)="goToPage(page() - 1)">
            {{ i18n.t('admin.common.previous') }}
          </button>
          <span class="pager__label">
            {{ i18n.t('admin.common.pageOf', { page: page(), pages: pages() }) }}
          </span>
          <button class="btn btn-secondary" type="button" [disabled]="page() >= pages()" (click)="goToPage(page() + 1)">
            {{ i18n.t('admin.common.next') }}
          </button>
        </div>
      }
    }
  `,
  styles: `
    .page-head {
      display: flex;
      flex-wrap: wrap;
      align-items: flex-start;
      justify-content: space-between;
      gap: 16px;
      margin-block-end: 20px;
    }

    .page-title {
      font-size: 1.75rem;
      margin-block-end: 6px;
    }

    .page-sub {
      color: var(--text-muted);
      font-size: 0.9375rem;
    }

    .count-chip {
      padding: 6px 12px;
      border: 1px solid var(--hairline-strong);
      border-radius: var(--radius-pill);
      font-size: 0.75rem;
      color: var(--text-muted);
    }

    .tabs {
      display: inline-flex;
      gap: 4px;
      padding: 4px;
      margin-block-end: 16px;
      border: 1px solid var(--hairline);
      border-radius: var(--radius-xs);
      background-color: var(--surface);
    }

    .tabs__tab {
      min-block-size: 34px;
      padding-inline: 14px;
      border: 0;
      border-radius: var(--radius-xs);
      background: transparent;
      color: var(--text-muted);
      font-size: 0.8125rem;
      font-weight: 600;
    }

    .tabs__tab--active {
      background-color: var(--surface-elevated);
      color: var(--text);
    }

    .table-wrap {
      border: 1px solid var(--hairline);
      border-radius: var(--radius-sm);
      background-color: var(--surface);
      overflow-x: auto;
    }

    .table {
      inline-size: 100%;
      border-collapse: collapse;
      font-size: 0.875rem;
      min-inline-size: 760px;
    }

    .table th {
      text-align: start;
      font-size: 0.75rem;
      font-weight: 600;
      color: var(--text-muted);
      padding: 12px 16px;
      border-block-end: 1px solid var(--hairline);
      white-space: nowrap;
    }

    .table td {
      padding: 12px 16px;
      border-block-end: 1px solid var(--hairline);
      vertical-align: top;
    }

    .table tr:last-child td {
      border-block-end: 0;
    }

    .mono {
      font-variant-numeric: tabular-nums;
    }

    .date {
      white-space: nowrap;
      color: var(--text-muted);
      font-size: 0.8125rem;
    }

    .customer {
      display: flex;
      flex-direction: column;
      gap: 2px;
    }

    .customer__name {
      font-weight: 500;
    }

    .customer__meta {
      font-size: 0.75rem;
      color: var(--text-muted);
    }

    .lines {
      display: flex;
      flex-direction: column;
      gap: 2px;
      font-size: 0.8125rem;
    }

    .lines__row {
      color: var(--text-muted);
    }

    .status-select {
      min-block-size: 34px;
      padding-block: 4px;
      padding-inline: 10px;
      font-size: 0.8125rem;
      inline-size: auto;
      min-inline-size: 130px;
    }

    .pager {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 16px;
      margin-block-start: 20px;
    }

    .pager__label {
      font-size: 0.8125rem;
      color: var(--text-muted);
    }
  `,
})
export class AdminOrdersComponent implements OnInit {
  readonly i18n = inject(I18nService);
  readonly price = inject(PriceService);
  private readonly api = inject(AdminApiService);
  private readonly toast = inject(ToastService);

  readonly statuses = STATUSES;

  readonly orders = signal<AdminOrder[]>([]);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly status = signal<AdminOrderStatus | ''>('');
  readonly total = signal(0);
  readonly page = signal(1);
  readonly pages = signal(1);
  readonly updating = signal<string | null>(null);

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);

    this.api.orders({ status: this.status(), page: this.page(), limit: 20 }).subscribe({
      next: (result) => {
        this.orders.set(result.orders);
        this.total.set(result.total);
        this.pages.set(result.pages);
        this.loading.set(false);
      },
      error: () => {
        this.error.set(this.i18n.t('errors.network'));
        this.loading.set(false);
      },
    });
  }

  setStatus(status: AdminOrderStatus | ''): void {
    this.status.set(status);
    this.page.set(1);
    this.load();
  }

  goToPage(page: number): void {
    this.page.set(page);
    this.load();
  }

  changeStatus(order: AdminOrder, event: Event): void {
    const next = (event.target as HTMLSelectElement).value as AdminOrderStatus;
    if (next === order.status) {
      return;
    }

    this.updating.set(order.id);
    this.api.updateOrderStatus(order.id, next).subscribe({
      next: (updated) => {
        this.updating.set(null);
        this.orders.update((items) =>
          items.map((item) => (item.id === updated.id ? updated : item)),
        );
        this.toast.show(this.i18n.t('admin.orders.statusUpdated'));
      },
      error: (error) => {
        this.updating.set(null);
        const message = (error as { error?: { message?: string } })?.error?.message;
        this.toast.show(message || this.i18n.t('errors.generic'), 'error');
        this.load();
      },
    });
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
