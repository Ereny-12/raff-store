import { Component, OnInit, inject, signal } from '@angular/core';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { AdminProduct } from '../../../models/iadmin';
import { AdminApiService } from '../../../services/admin-api-service';
import { I18nService } from '../../../services/i18n-service';
import { PriceService } from '../../../services/price-service';
import { ToastService } from '../../../services/toast-service';

const CATEGORIES = ['sports', 'clothes', 'electronics', 'general'];

// The same conditions the shop-api's product schema enforces.
function isPositive(control: AbstractControl): ValidationErrors | null {
  const value = Number(control.value);
  return Number.isFinite(value) && value > 0 ? null : { positive: true };
}

function isWholeNumber(control: AbstractControl): ValidationErrors | null {
  const value = Number(control.value);
  return Number.isInteger(value) ? null : { whole: true };
}

@Component({
  selector: 'app-admin-products',
  standalone: true,
  imports: [ReactiveFormsModule],
  template: `
    <section class="page-head">
      <div>
        <h1 class="page-title">{{ i18n.t('admin.products.title') }}</h1>
      </div>
      <button class="btn btn-primary" type="button" (click)="openCreate()">
        + {{ i18n.t('admin.products.add') }}
      </button>
    </section>

    <div class="toolbar">
      <input
        class="field-input toolbar__search"
        type="search"
        [placeholder]="i18n.t('admin.products.searchPlaceholder')"
        [value]="search()"
        (input)="onSearch($event)"
      />
      <select class="field-select toolbar__select" [value]="category()" (change)="onCategory($event)">
        <option value="">{{ i18n.t('admin.products.allCategories') }}</option>
        @for (item of categories; track item) {
          <option [value]="item">{{ i18n.categoryLabel(item) }}</option>
        }
      </select>
      <span class="toolbar__count">
        {{ i18n.t('admin.products.count', { count: total() }) }}
      </span>
    </div>

    @if (loading()) {
      <div class="table-wrap skeleton" style="block-size: 320px"></div>
    } @else if (error()) {
      <div class="state-panel">
        <p class="state-panel__text">{{ error() }}</p>
        <button class="btn btn-primary" type="button" (click)="load()">
          {{ i18n.t('controls.retry') }}
        </button>
      </div>
    } @else if (products().length === 0) {
      <div class="state-panel">
        <h2 class="state-panel__title">{{ i18n.t('admin.products.emptyTitle') }}</h2>
        <p class="state-panel__text">{{ i18n.t('admin.products.emptyBody') }}</p>
      </div>
    } @else {
      <div class="table-wrap">
        <table class="table">
          <thead>
            <tr>
              <th>{{ i18n.t('admin.products.colProduct') }}</th>
              <th>{{ i18n.t('admin.products.colCategory') }}</th>
              <th>{{ i18n.t('admin.products.colPrice') }}</th>
              <th>{{ i18n.t('admin.products.colStock') }}</th>
              <th class="table__actions">{{ i18n.t('admin.products.colActions') }}</th>
            </tr>
          </thead>
          <tbody>
            @for (product of products(); track product.id) {
              <tr>
                <td>
                  <div class="product-cell">
                    @if (product.imageUrl) {
                      <img class="product-cell__img" [src]="product.imageUrl" [alt]="product.name" />
                    } @else {
                      <span class="product-cell__img product-cell__img--empty"></span>
                    }
                    <div class="product-cell__text">
                      <span class="product-cell__name">{{ product.name }}</span>
                      <span class="product-cell__slug" dir="ltr">{{ product.slug }}</span>
                    </div>
                  </div>
                </td>
                <td>{{ i18n.categoryLabel(product.category) }}</td>
                <td class="mono">{{ price.format(product.price) }}</td>
                <td>
                  <span class="stock" [class.stock--low]="product.stock > 0 && product.stock <= 5" [class.stock--out]="product.stock === 0">
                    {{ product.stock }}
                  </span>
                </td>
                <td class="table__actions">
                  <button class="link-btn" type="button" (click)="openEdit(product)">
                    {{ i18n.t('admin.products.edit') }}
                  </button>
                  <button class="link-btn link-btn--danger" type="button" (click)="askDelete(product)">
                    {{ i18n.t('admin.products.delete') }}
                  </button>
                </td>
              </tr>
            }
          </tbody>
        </table>
      </div>

      @if (pages() > 1) {
        <div class="pager">
          <button
            class="btn btn-secondary"
            type="button"
            [disabled]="page() <= 1"
            (click)="goToPage(page() - 1)"
          >
            {{ i18n.t('admin.common.previous') }}
          </button>
          <span class="pager__label">
            {{ i18n.t('admin.common.pageOf', { page: page(), pages: pages() }) }}
          </span>
          <button
            class="btn btn-secondary"
            type="button"
            [disabled]="page() >= pages()"
            (click)="goToPage(page() + 1)"
          >
            {{ i18n.t('admin.common.next') }}
          </button>
        </div>
      }
    }

    @if (formOpen()) {
      <div class="modal" role="dialog" aria-modal="true">
        <div class="modal__backdrop" (click)="closeForm()"></div>
        <form class="modal__card" [formGroup]="form" (ngSubmit)="save()">
          <h2 class="modal__title">
            {{ editing() ? i18n.t('admin.products.editTitle') : i18n.t('admin.products.createTitle') }}
          </h2>

          <div class="modal__grid">
            <label class="field">
              <span class="field-label">{{ i18n.t('admin.products.name') }}</span>
              <input class="field-input" type="text" formControlName="name" />
              @if (form.controls.name.touched && form.controls.name.invalid) {
                <span class="field-error">
                  @if (form.controls.name.hasError('required')) {
                    {{ i18n.t('admin.products.nameRequired') }}
                  } @else if (form.controls.name.hasError('maxlength')) {
                    {{ i18n.t('admin.products.nameLong') }}
                  } @else {
                    {{ i18n.t('admin.products.nameShort') }}
                  }
                </span>
              }
            </label>

            <label class="field">
              <span class="field-label">{{ i18n.t('admin.products.price') }}</span>
              <input class="field-input" type="number" min="0" step="1" formControlName="price" dir="ltr" />
              @if (form.controls.price.touched && form.controls.price.invalid) {
                <span class="field-error">
                  {{
                    form.controls.price.hasError('required')
                      ? i18n.t('admin.products.priceRequired')
                      : i18n.t('admin.products.pricePositive')
                  }}
                </span>
              }
            </label>

            <label class="field">
              <span class="field-label">{{ i18n.t('admin.products.category') }}</span>
              <select class="field-select" formControlName="category">
                @for (item of categories; track item) {
                  <option [value]="item">{{ i18n.categoryLabel(item) }}</option>
                }
              </select>
            </label>

            <label class="field">
              <span class="field-label">{{ i18n.t('admin.products.stock') }}</span>
              <input class="field-input" type="number" min="0" step="1" formControlName="stock" dir="ltr" />
              @if (form.controls.stock.touched && form.controls.stock.invalid) {
                <span class="field-error">
                  {{
                    form.controls.stock.hasError('whole')
                      ? i18n.t('admin.products.stockWhole')
                      : i18n.t('admin.products.stockNegative')
                  }}
                </span>
              }
            </label>

            <label class="field modal__full">
              <span class="field-label">{{ i18n.t('admin.products.imageUrl') }}</span>
              <input class="field-input" type="text" formControlName="imageUrl" dir="ltr" placeholder="/images/product.svg" />
            </label>

            <label class="field modal__full">
              <span class="field-label">{{ i18n.t('admin.products.description') }}</span>
              <textarea class="field-textarea" rows="4" formControlName="description"></textarea>
              @if (form.controls.description.touched && form.controls.description.invalid) {
                <span class="field-error">{{ i18n.t('admin.products.descriptionLong') }}</span>
              }
            </label>
          </div>

          @if (formError()) {
            <p class="alert-banner">{{ formError() }}</p>
          }

          <div class="modal__actions">
            <button class="btn btn-secondary" type="button" (click)="closeForm()">
              {{ i18n.t('admin.common.cancel') }}
            </button>
            <button class="btn btn-primary" type="submit" [disabled]="saving()">
              {{ saving() ? i18n.t('admin.common.saving') : i18n.t('admin.common.save') }}
            </button>
          </div>
        </form>
      </div>
    }

    @if (deleteTarget(); as target) {
      <div class="modal" role="dialog" aria-modal="true">
        <div class="modal__backdrop" (click)="cancelDelete()"></div>
        <div class="modal__card modal__card--small">
          <h2 class="modal__title">{{ i18n.t('admin.products.deleteTitle') }}</h2>
          <p class="modal__text">{{ i18n.t('admin.products.deleteBody', { name: target.name }) }}</p>
          <div class="modal__actions">
            <button class="btn btn-secondary" type="button" (click)="cancelDelete()">
              {{ i18n.t('admin.common.cancel') }}
            </button>
            <button class="btn btn-danger" type="button" [disabled]="saving()" (click)="confirmDelete()">
              {{ i18n.t('admin.products.delete') }}
            </button>
          </div>
        </div>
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

    .toolbar {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 12px;
      margin-block-end: 16px;
    }

    .toolbar__search {
      flex: 1 1 240px;
      max-inline-size: 360px;
    }

    .toolbar__select {
      flex: 0 0 180px;
    }

    .toolbar__count {
      font-size: 0.8125rem;
      color: var(--text-muted);
      margin-inline-start: auto;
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
      min-inline-size: 640px;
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
      padding: 10px 16px;
      border-block-end: 1px solid var(--hairline);
      vertical-align: middle;
    }

    .table tr:last-child td {
      border-block-end: 0;
    }

    .table__actions {
      text-align: end;
      white-space: nowrap;
    }

    .product-cell {
      display: flex;
      align-items: center;
      gap: 12px;
      min-inline-size: 0;
    }

    .product-cell__img {
      inline-size: 40px;
      block-size: 40px;
      border-radius: var(--radius-xs);
      object-fit: cover;
      background-color: var(--surface-elevated);
      flex-shrink: 0;
    }

    .product-cell__img--empty {
      border: 1px dashed var(--hairline-strong);
    }

    .product-cell__text {
      display: flex;
      flex-direction: column;
      min-inline-size: 0;
    }

    .product-cell__name {
      font-weight: 500;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .product-cell__slug {
      font-size: 0.75rem;
      color: var(--text-muted);
    }

    .mono {
      font-variant-numeric: tabular-nums;
    }

    .stock {
      display: inline-flex;
      min-inline-size: 32px;
      justify-content: center;
      padding: 2px 8px;
      border-radius: var(--radius-pill);
      border: 1px solid var(--hairline-strong);
      font-size: 0.75rem;
      font-variant-numeric: tabular-nums;
    }

    .stock--low {
      color: #f0b429;
      border-color: rgba(240, 180, 41, 0.4);
    }

    .stock--out {
      color: var(--danger);
      border-color: var(--danger-border);
    }

    .link-btn {
      border: 0;
      background: transparent;
      color: var(--text);
      font-size: 0.8125rem;
      font-weight: 600;
      padding: 4px 6px;
      border-block-end: 1px solid var(--hairline-strong);
      margin-inline-start: 6px;
    }

    .link-btn:hover {
      color: var(--accent);
      border-color: var(--accent);
    }

    .link-btn--danger {
      color: var(--danger);
      border-color: var(--danger-border);
    }

    .link-btn--danger:hover {
      color: var(--danger);
      border-color: var(--danger);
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

    .modal {
      position: fixed;
      inset: 0;
      z-index: 100;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 20px;
    }

    .modal__backdrop {
      position: absolute;
      inset: 0;
      background-color: var(--overlay);
    }

    .modal__card {
      position: relative;
      inline-size: 100%;
      max-inline-size: 620px;
      max-block-size: 90dvh;
      overflow-y: auto;
      display: flex;
      flex-direction: column;
      gap: 18px;
      padding: 24px;
      border: 1px solid var(--hairline-strong);
      border-radius: var(--radius-sm);
      background-color: var(--surface-elevated);
      box-shadow: var(--shadow-card);
    }

    .modal__card--small {
      max-inline-size: 420px;
    }

    .modal__title {
      font-size: 1.25rem;
    }

    .modal__text {
      color: var(--text-muted);
      font-size: 0.9375rem;
    }

    .modal__grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 14px;
    }

    .modal__full {
      grid-column: 1 / -1;
    }

    .modal__actions {
      display: flex;
      justify-content: flex-end;
      gap: 10px;
    }

    .btn-danger {
      background-color: var(--danger);
      color: #fff;
      border-color: var(--danger);
    }

    @media (max-width: 599px) {
      .modal__grid {
        grid-template-columns: minmax(0, 1fr);
      }

      .toolbar__select {
        flex: 1 1 100%;
      }
    }
  `,
})
export class AdminProductsComponent implements OnInit {
  readonly i18n = inject(I18nService);
  readonly price = inject(PriceService);
  private readonly api = inject(AdminApiService);
  private readonly fb = inject(FormBuilder);
  private readonly toast = inject(ToastService);

  readonly categories = CATEGORIES;

  readonly products = signal<AdminProduct[]>([]);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly total = signal(0);
  readonly page = signal(1);
  readonly pages = signal(1);
  readonly search = signal('');
  readonly category = signal('');

  readonly formOpen = signal(false);
  readonly editing = signal<AdminProduct | null>(null);
  readonly saving = signal(false);
  readonly formError = signal<string | null>(null);
  readonly deleteTarget = signal<AdminProduct | null>(null);

  readonly form = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(80)]],
    price: [0, [Validators.required, isPositive]],
    category: ['general'],
    stock: [0, [isWholeNumber, Validators.min(0)]],
    imageUrl: [''],
    description: ['', [Validators.maxLength(500)]],
  });

  private searchTimer: ReturnType<typeof setTimeout> | null = null;

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);

    this.api
      .products({ search: this.search(), category: this.category(), page: this.page(), limit: 20 })
      .subscribe({
        next: (result) => {
          this.products.set(result.products);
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
    const value = (event.target as HTMLInputElement).value;
    this.search.set(value);
    if (this.searchTimer) {
      clearTimeout(this.searchTimer);
    }
    this.searchTimer = setTimeout(() => {
      this.page.set(1);
      this.load();
    }, 300);
  }

  onCategory(event: Event): void {
    this.category.set((event.target as HTMLSelectElement).value);
    this.page.set(1);
    this.load();
  }

  goToPage(page: number): void {
    this.page.set(page);
    this.load();
  }

  openCreate(): void {
    this.editing.set(null);
    this.formError.set(null);
    this.form.reset({ name: '', price: 0, category: 'general', stock: 0, imageUrl: '', description: '' });
    this.formOpen.set(true);
  }

  openEdit(product: AdminProduct): void {
    this.editing.set(product);
    this.formError.set(null);
    this.form.reset({
      name: product.name,
      price: product.price,
      category: product.category,
      stock: product.stock,
      imageUrl: product.imageUrl,
      description: product.description,
    });
    this.formOpen.set(true);
  }

  closeForm(): void {
    this.formOpen.set(false);
    this.editing.set(null);
  }

  save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const value = this.form.getRawValue();
    const payload = {
      name: value.name.trim(),
      price: Number(value.price),
      category: value.category,
      stock: Number(value.stock),
      imageUrl: value.imageUrl.trim(),
      description: value.description.trim(),
    };

    this.saving.set(true);
    this.formError.set(null);

    const target = this.editing();
    const request = target
      ? this.api.updateProduct(target.id, payload)
      : this.api.createProduct(payload);

    request.subscribe({
      next: () => {
        this.saving.set(false);
        this.closeForm();
        this.toast.show(
          this.i18n.t(target ? 'admin.products.updated' : 'admin.products.created', {
            name: payload.name,
          }),
        );
        this.load();
      },
      error: (error) => {
        this.saving.set(false);
        this.formError.set(this.messageFor(error));
      },
    });
  }

  askDelete(product: AdminProduct): void {
    this.deleteTarget.set(product);
  }

  cancelDelete(): void {
    this.deleteTarget.set(null);
  }

  confirmDelete(): void {
    const target = this.deleteTarget();
    if (!target) {
      return;
    }

    this.saving.set(true);
    this.api.deleteProduct(target.id).subscribe({
      next: () => {
        this.saving.set(false);
        this.deleteTarget.set(null);
        this.toast.show(this.i18n.t('admin.products.deleted', { name: target.name }));
        this.load();
      },
      error: (error) => {
        this.saving.set(false);
        this.deleteTarget.set(null);
        this.toast.show(this.messageFor(error), 'error');
      },
    });
  }

  private messageFor(error: unknown): string {
    const body = (error as { error?: { message?: string } })?.error;
    if (body?.message) {
      return body.message;
    }
    return this.i18n.t('errors.generic');
  }
}
