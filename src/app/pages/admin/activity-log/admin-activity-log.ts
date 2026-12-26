import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivityEntry } from '../../../models/iadmin';
import { AdminApiService } from '../../../services/admin-api-service';
import { I18nService } from '../../../services/i18n-service';

const ACTIONS = ['', 'login', 'create', 'update', 'delete', 'status-change'];
const ENTITIES = ['', 'product', 'order', 'admin'];

@Component({
  selector: 'app-admin-activity-log',
  standalone: true,
  template: `
    <section class="page-head">
      <div>
        <h1 class="page-title">{{ i18n.t('admin.activity.title') }}</h1>
      </div>
      <span class="count-chip">{{ i18n.t('admin.activity.count', { count: total() }) }}</span>
    </section>

    <div class="toolbar">
      <input
        class="field-input toolbar__search"
        type="search"
        [placeholder]="i18n.t('admin.activity.searchPlaceholder')"
        (input)="onSearch($event)"
      />

      <select class="field-select toolbar__select" (change)="onAction($event)">
        @for (item of actions; track item) {
          <option [value]="item">
            {{ item === '' ? i18n.t('admin.activity.allActions') : i18n.t('admin.activity.actions.' + item) }}
          </option>
        }
      </select>

      <select class="field-select toolbar__select" (change)="onEntity($event)">
        @for (item of entities; track item) {
          <option [value]="item">
            {{ item === '' ? i18n.t('admin.activity.allEntities') : i18n.t('admin.activity.entities.' + item) }}
          </option>
        }
      </select>
    </div>

    @if (loading()) {
      <div class="table-wrap skeleton" style="block-size: 300px"></div>
    } @else if (error()) {
      <div class="state-panel">
        <p class="state-panel__text">{{ error() }}</p>
        <button class="btn btn-primary" type="button" (click)="load()">
          {{ i18n.t('controls.retry') }}
        </button>
      </div>
    } @else if (entries().length === 0) {
      <div class="state-panel">
        <h2 class="state-panel__title">{{ i18n.t('admin.activity.emptyTitle') }}</h2>
        <p class="state-panel__text">{{ i18n.t('admin.activity.emptyBody') }}</p>
      </div>
    } @else {
      <div class="table-wrap">
        <table class="table">
          <thead>
            <tr>
              <th>{{ i18n.t('admin.activity.when') }}</th>
              <th>{{ i18n.t('admin.activity.actor') }}</th>
              <th>{{ i18n.t('admin.activity.action') }}</th>
              <th>{{ i18n.t('admin.activity.entity') }}</th>
              <th>{{ i18n.t('admin.activity.target') }}</th>
              <th>{{ i18n.t('admin.activity.changes') }}</th>
              <th>{{ i18n.t('admin.activity.ip') }}</th>
            </tr>
          </thead>
          <tbody>
            @for (entry of entries(); track entry.id) {
              <tr>
                <td class="mono when">{{ formatDate(entry.createdAt) }}</td>
                <td>
                  <div class="actor">
                    <span class="actor__name">{{ entry.actor.name }}</span>
                    <span class="actor__mail" dir="ltr">{{ entry.actor.email }}</span>
                  </div>
                </td>
                <td>
                  <span class="badge badge--{{ entry.action }}">
                    {{ i18n.t('admin.activity.actions.' + entry.action) }}
                  </span>
                </td>
                <td>{{ i18n.t('admin.activity.entities.' + entry.entity) }}</td>
                <td class="target">{{ entry.label }}</td>
                <td>
                  @if (entry.changes.length === 0) {
                    <span class="muted">—</span>
                  } @else {
                    <div class="changes">
                      @for (change of entry.changes; track change.field) {
                        <span class="changes__row">
                          <span class="changes__field">{{ change.field }}</span>
                          <span class="changes__from">{{ show(change.from) }}</span>
                          <span class="changes__arrow">→</span>
                          <span class="changes__to">{{ show(change.to) }}</span>
                        </span>
                      }
                    </div>
                  }
                </td>
                <td class="mono ip" dir="ltr">{{ entry.ip }}</td>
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

    .toolbar {
      display: flex;
      flex-wrap: wrap;
      gap: 12px;
      margin-block-end: 16px;
    }

    .toolbar__search {
      flex: 1 1 240px;
      max-inline-size: 360px;
    }

    .toolbar__select {
      flex: 0 0 190px;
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
      font-size: 0.8125rem;
      min-inline-size: 900px;
    }

    .table th {
      text-align: start;
      font-size: 0.75rem;
      font-weight: 600;
      color: var(--text-muted);
      padding: 12px 14px;
      border-block-end: 1px solid var(--hairline);
      white-space: nowrap;
    }

    .table td {
      padding: 10px 14px;
      border-block-end: 1px solid var(--hairline);
      vertical-align: top;
    }

    .table tr:last-child td {
      border-block-end: 0;
    }

    .mono {
      font-variant-numeric: tabular-nums;
    }

    .when {
      white-space: nowrap;
      color: var(--text-muted);
    }

    .actor {
      display: flex;
      flex-direction: column;
    }

    .actor__name {
      font-weight: 500;
    }

    .actor__mail {
      font-size: 0.6875rem;
      color: var(--text-muted);
    }

    .badge {
      display: inline-flex;
      padding: 2px 8px;
      border-radius: var(--radius-xs);
      border: 1px solid var(--hairline-strong);
      font-size: 0.6875rem;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      color: var(--text-muted);
      white-space: nowrap;
    }

    .badge--create {
      color: var(--accent);
      border-color: var(--accent);
      background-color: var(--accent-glow);
    }

    .badge--update {
      color: #7cc4ff;
      border-color: rgba(124, 196, 255, 0.4);
      background-color: rgba(124, 196, 255, 0.1);
    }

    .badge--delete {
      color: var(--danger);
      border-color: var(--danger-border);
      background-color: var(--danger-bg);
    }

    .badge--status-change {
      color: #f0b429;
      border-color: rgba(240, 180, 41, 0.4);
      background-color: rgba(240, 180, 41, 0.1);
    }

    .target {
      max-inline-size: 220px;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .changes {
      display: flex;
      flex-direction: column;
      gap: 3px;
    }

    .changes__row {
      display: inline-flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 6px;
      font-size: 0.75rem;
    }

    .changes__field {
      color: var(--text-muted);
      border-block-end: 1px dotted var(--hairline-strong);
    }

    .changes__from {
      color: var(--danger);
      text-decoration: line-through;
      opacity: 0.8;
    }

    .changes__to {
      color: var(--accent);
    }

    .changes__arrow {
      color: var(--text-muted);
    }

    .muted {
      color: var(--text-muted);
    }

    .ip {
      color: var(--text-muted);
      font-size: 0.75rem;
      white-space: nowrap;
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

    .note {
      margin-block-start: 18px;
      font-size: 0.8125rem;
      color: var(--text-muted);
      border-inline-start: 2px solid var(--accent);
      padding-inline-start: 12px;
    }

    @media (max-width: 599px) {
      .toolbar__select {
        flex: 1 1 100%;
      }
    }
  `,
})
export class AdminActivityLogComponent implements OnInit {
  readonly i18n = inject(I18nService);
  private readonly api = inject(AdminApiService);

  readonly actions = ACTIONS;
  readonly entities = ENTITIES;

  readonly entries = signal<ActivityEntry[]>([]);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly total = signal(0);
  readonly page = signal(1);
  readonly pages = signal(1);

  private action = signal('');
  private entity = signal('');
  private search = signal('');
  private searchTimer: ReturnType<typeof setTimeout> | null = null;

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);

    this.api
      .activity({
        action: this.action(),
        entity: this.entity(),
        search: this.search(),
        page: this.page(),
        limit: 25,
      })
      .subscribe({
        next: (result) => {
          this.entries.set(result.entries);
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

  onSearch(event: Event): void {
    this.search.set((event.target as HTMLInputElement).value);
    if (this.searchTimer) {
      clearTimeout(this.searchTimer);
    }
    this.searchTimer = setTimeout(() => {
      this.page.set(1);
      this.load();
    }, 300);
  }

  onAction(event: Event): void {
    this.action.set((event.target as HTMLSelectElement).value);
    this.page.set(1);
    this.load();
  }

  onEntity(event: Event): void {
    this.entity.set((event.target as HTMLSelectElement).value);
    this.page.set(1);
    this.load();
  }

  goToPage(page: number): void {
    this.page.set(page);
    this.load();
  }

  show(value: unknown): string {
    if (value === null || value === undefined || value === '') {
      return '—';
    }
    if (typeof value === 'object') {
      return JSON.stringify(value);
    }
    return String(value);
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
