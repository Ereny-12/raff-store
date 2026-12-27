import { Component, OnDestroy, OnInit, computed, inject, signal } from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { Title } from '@angular/platform-browser';
import { ActivatedRoute, Params, Router } from '@angular/router';
import { Subscription, firstValueFrom } from 'rxjs';
import { PRODUCT_REPOSITORY } from '../../../services/product-repository';
import { I18nService } from '../../../services/i18n-service';
import { CartService } from '../../../services/cart-service';
import { ErrorMapperService } from '../../../services/error-mapper-service';
import { IProduct } from '../../../models/iproduct';
import { ChipComponent } from '../../../components/global/chip/chip';
import { ProductCardComponent } from '../../../components/products/card/card';

@Component({
  selector: 'app-shop-page',
  standalone: true,
  imports: [ChipComponent, ProductCardComponent],
  template: `
    <div class="shop-header">
      <div class="container">
        <h1 class="shop-title">{{ i18n.t('shop.title') }}</h1>
      </div>
    </div>

    <div class="filter-bar">
      <div class="container filter-bar__inner">
        <div
          class="category-chips"
          role="group"
          [attr.aria-label]="i18n.t('shop.categoryGroup')"
        >
          <app-chip
            [label]="i18n.t('categories.all')"
            [active]="selectedCategory() === ''"
            [count]="allCategoryCount()"
            (selected)="setCategory('')"
          />
          @for (cat of availableCategories(); track cat.key) {
            <app-chip
              [label]="i18n.categoryLabel(cat.key)"
              [active]="selectedCategory() === cat.key"
              [count]="cat.count"
              (selected)="setCategory(cat.key)"
            />
          }
        </div>

        <div class="filter-controls">
          <div class="filter-search">
            <label class="sr-only" for="shop-search">{{ i18n.t('shop.searchLabel') }}</label>
            <input
              id="shop-search"
              type="search"
              class="field-input"
              [value]="searchText()"
              [placeholder]="i18n.t('shop.searchPlaceholder')"
              (input)="onSearchInput($event)"
            />
          </div>

          <div class="filter-price">
            <label class="sr-only" for="shop-min-price">{{ i18n.t('shop.minPrice') }}</label>
            <input
              id="shop-min-price"
              type="number"
              min="0"
              class="field-input"
              [value]="minPriceInput()"
              [placeholder]="i18n.t('shop.minPrice')"
              (input)="onMinPriceInput($event)"
            />
            <span class="filter-price__sep" aria-hidden="true">–</span>
            <label class="sr-only" for="shop-max-price">{{ i18n.t('shop.maxPrice') }}</label>
            <input
              id="shop-max-price"
              type="number"
              min="0"
              class="field-input"
              [value]="maxPriceInput()"
              [placeholder]="i18n.t('shop.maxPrice')"
              (input)="onMaxPriceInput($event)"
            />
          </div>

          <div class="filter-sort">
            <label class="sr-only" for="shop-sort">{{ i18n.t('shop.sortLabel') }}</label>
            <select
              id="shop-sort"
              class="field-select"
              [value]="selectedSort()"
              (change)="onSortChange($event)"
            >
              <option value="-createdAt">{{ i18n.t('shop.sortDefault') }}</option>
              <option value="price">{{ i18n.t('shop.sortPriceAsc') }}</option>
              <option value="-price">{{ i18n.t('shop.sortPriceDesc') }}</option>
              <option value="name">{{ i18n.t('shop.sortNameAsc') }}</option>
            </select>
          </div>
        </div>
      </div>
    </div>

    <section class="container shop-content">
      <div class="shop-meta">
        <p class="result-count">
          @if (!loading() && !errorKey()) {
            @if (totalCount() === 1) {
              {{ i18n.t('shop.resultCountOne') }}
            } @else {
              {{ i18n.t('shop.resultCount', { count: totalCount() }) }}
            }
            @if (totalPages() > 1) {
              <span class="result-pages">
                {{ i18n.t('shop.pageStatus', { page: page(), pages: totalPages() }) }}
              </span>
            }
          }
        </p>
        @if (hasActiveFilters()) {
          <button type="button" class="reset-link" (click)="resetFilters()">
            {{ i18n.t('controls.reset') }}
          </button>
        }
      </div>

      @if (loading()) {
        <div class="product-grid">
          @for (i of skeletons; track i) {
            <div class="skeleton card-skeleton"></div>
          }
        </div>
      } @else if (errorKey()) {
        <div class="state-panel">
          <h2 class="state-panel__title">{{ i18n.t('errors.title') }}</h2>
          <p class="state-panel__text">{{ i18n.t(errorKey()!) }}</p>
          <button type="button" class="btn btn-primary" (click)="retry()">
            {{ i18n.t('controls.retry') }}
          </button>
        </div>
      } @else if (products().length === 0) {
        <div class="state-panel">
          <h2 class="state-panel__title">{{ i18n.t('shop.emptyTitle') }}</h2>
          <p class="state-panel__text">{{ i18n.t('shop.emptyBody') }}</p>
          <button type="button" class="btn btn-primary" (click)="resetFilters()">
            {{ i18n.t('controls.reset') }}
          </button>
        </div>
      } @else {
        <div class="product-grid">
          @for (product of products(); track product.id) {
            <app-product-card [product]="product" />
          }
        </div>

        @if (totalPages() > 1) {
          <nav class="pager" [attr.aria-label]="i18n.t('shop.pagination')">
            <button
              type="button"
              class="pager__btn pager__btn--text"
              [disabled]="page() === 1"
              (click)="goToPage(page() - 1)"
            >
              {{ i18n.t('shop.prevPage') }}
            </button>

            @for (number of pageNumbers(); track number) {
              <button
                type="button"
                class="pager__btn"
                [class.pager__btn--active]="number === page()"
                [attr.aria-current]="number === page() ? 'page' : null"
                [attr.aria-label]="i18n.t('shop.goToPage', { page: number })"
                (click)="goToPage(number)"
              >
                {{ number }}
              </button>
            }

            <button
              type="button"
              class="pager__btn pager__btn--text"
              [disabled]="page() === totalPages()"
              (click)="goToPage(page() + 1)"
            >
              {{ i18n.t('shop.nextPage') }}
            </button>
          </nav>
        }
      }
    </section>
  `,
  styles: `
    .shop-header {
      padding-block: 48px 28px;
    }

    .shop-title {
      font-size: clamp(1.875rem, 4vw, 2.75rem);
      margin-block-end: 8px;
    }

    .shop-subtitle {
      color: var(--text-muted);
      font-size: 1rem;
      max-inline-size: 56ch;
    }

    .filter-bar {
      position: sticky;
      inset-block-start: var(--header-height);
      z-index: 30;
      background-color: var(--bg);
      border-block: 1px solid var(--hairline);
      padding-block: 16px;
    }

    .filter-bar__inner {
      display: flex;
      flex-direction: column;
      gap: 14px;
    }

    .category-chips {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
    }

    .filter-controls {
      display: grid;
      grid-template-columns: minmax(200px, 1.4fr) minmax(200px, 1fr) minmax(180px, 0.9fr);
      gap: 12px;
      align-items: center;
    }

    .filter-price {
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .filter-price__sep {
      color: var(--text-muted);
      flex-shrink: 0;
    }

    @media (max-width: 899px) {
      .filter-bar {
        position: static;
      }

      .filter-controls {
        grid-template-columns: minmax(0, 1fr);
      }
    }

    .shop-content {
      padding-block: 28px 96px;
    }

    @media (max-width: 767px) {
      .shop-content {
        padding-block: 24px 56px;
      }
    }

    .shop-meta {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      min-block-size: 28px;
      margin-block-end: 20px;
    }

    .result-count {
      font-size: 0.875rem;
      color: var(--text-muted);
      font-variant-numeric: tabular-nums;
    }

    .result-pages {
      margin-inline-start: 10px;
      padding-inline-start: 10px;
      border-inline-start: 1px solid var(--hairline-strong);
    }

    .reset-link {
      border: 0;
      background: transparent;
      color: var(--text);
      font-size: 0.875rem;
      font-weight: 600;
      padding: 4px 0;
      border-block-end: 1px solid var(--hairline-strong);
    }

    .reset-link:hover {
      border-color: var(--text);
    }

    .card-skeleton {
      aspect-ratio: 3 / 4;
    }

    .pager {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: center;
      gap: 6px;
      margin-block-start: 36px;
    }

    .pager__btn {
      min-inline-size: 40px;
      block-size: 40px;
      padding-inline: 12px;
      border: 1px solid var(--hairline-strong);
      border-radius: var(--radius-xs);
      background-color: var(--surface);
      color: var(--text);
      font-family: inherit;
      font-size: 0.875rem;
      font-weight: 600;
      font-variant-numeric: tabular-nums;
      transition:
        background-color var(--motion-fast),
        color var(--motion-fast),
        border-color var(--motion-fast);
    }

    .pager__btn:hover:not(:disabled) {
      background-color: var(--surface-hover);
    }

    .pager__btn:disabled {
      opacity: 0.4;
      cursor: not-allowed;
    }

    .pager__btn--text {
      padding-inline: 16px;
    }

    .pager__btn--active,
    .pager__btn--active:hover:not(:disabled) {
      background-color: var(--accent);
      border-color: var(--accent);
      color: var(--on-accent);
    }
  `,
})
export class ShopPageComponent implements OnInit, OnDestroy {
  private readonly productRepo = inject(PRODUCT_REPOSITORY);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly cart = inject(CartService);
  private readonly errorMapper = inject(ErrorMapperService);
  private readonly title = inject(Title);
  private readonly document = inject(DOCUMENT);
  readonly i18n = inject(I18nService);

  /** Ten products a page; the API does the paging. */
  readonly pageSize = 10;
  readonly skeletons = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

  readonly loading = signal(true);
  readonly errorKey = signal<string | null>(null);
  readonly products = signal<IProduct[]>([]);
  readonly allCategories = signal<{ key: string; count: number }[]>([]);
  readonly allCategoryCount = signal<number | null>(null);

  readonly selectedCategory = signal('');
  readonly searchText = signal('');
  readonly minPriceInput = signal('');
  readonly maxPriceInput = signal('');
  readonly selectedSort = signal('-createdAt');

  readonly page = signal(1);
  readonly totalCount = signal(0);
  readonly totalPages = computed(() => Math.max(1, Math.ceil(this.totalCount() / this.pageSize)));
  readonly pageNumbers = computed(() =>
    Array.from({ length: this.totalPages() }, (_, index) => index + 1),
  );

  readonly availableCategories = computed(() => this.allCategories());
  readonly hasActiveFilters = computed(() =>
    Boolean(
      this.selectedCategory() ||
        this.searchText().trim() ||
        this.minPriceInput().trim() ||
        this.maxPriceInput().trim() ||
        this.selectedSort() !== '-createdAt',
    ),
  );

  private querySub: Subscription | null = null;
  private filterTimer: ReturnType<typeof setTimeout> | null = null;
  private catalogLoaded = false;

  ngOnInit(): void {
    this.title.setTitle(`${this.i18n.t('shop.title')} — ${this.i18n.t('brand.name')}`);
    void this.loadCategoryOptions();

    this.querySub = this.route.queryParams.subscribe((params) => {
      const cat = typeof params['category'] === 'string' ? params['category'].trim().toLowerCase() : '';
      const search = typeof params['search'] === 'string' ? params['search'] : '';
      const minP = typeof params['price[gte]'] === 'string' ? params['price[gte]'] : '';
      const maxP = typeof params['price[lte]'] === 'string' ? params['price[lte]'] : '';
      const sort = typeof params['sort'] === 'string' && params['sort'].trim() ? params['sort'].trim() : '-createdAt';
      const requestedPage = Number(params['page']);

      this.selectedCategory.set(cat);
      this.searchText.set(search);
      this.minPriceInput.set(minP);
      this.maxPriceInput.set(maxP);
      this.selectedSort.set(sort);
      this.page.set(Number.isFinite(requestedPage) && requestedPage >= 1 ? Math.floor(requestedPage) : 1);

      void this.loadProducts();
    });
  }

  ngOnDestroy(): void {
    this.querySub?.unsubscribe();
    if (this.filterTimer) {
      clearTimeout(this.filterTimer);
    }
  }

  setCategory(category: string): void {
    this.selectedCategory.set(category);
    this.page.set(1);
    void this.syncUrl();
  }

  onSearchInput(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.searchText.set(value);
    this.page.set(1);
    this.debouncedSyncUrl();
  }

  onMinPriceInput(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.minPriceInput.set(value);
    this.page.set(1);
    this.debouncedSyncUrl();
  }

  onMaxPriceInput(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.maxPriceInput.set(value);
    this.page.set(1);
    this.debouncedSyncUrl();
  }

  onSortChange(event: Event): void {
    const value = (event.target as HTMLSelectElement).value;
    this.selectedSort.set(value);
    this.page.set(1);
    void this.syncUrl();
  }

  resetFilters(): void {
    this.selectedCategory.set('');
    this.searchText.set('');
    this.minPriceInput.set('');
    this.maxPriceInput.set('');
    this.selectedSort.set('-createdAt');
    this.page.set(1);
    void this.syncUrl();
  }

  goToPage(next: number): void {
    const target = Math.min(Math.max(1, Math.trunc(next)), this.totalPages());
    if (target === this.page()) {
      return;
    }
    this.page.set(target);
    this.scrollToResults();
    void this.syncUrl();
  }

  retry(): void {
    void this.loadCategoryOptions();
    void this.loadProducts();
  }

  private scrollToResults(): void {
    const target = this.document.querySelector('.shop-content');
    const view = this.document.defaultView;
    if (!target || !view) {
      return;
    }
    const top = target.getBoundingClientRect().top + view.scrollY - 96;
    view.scrollTo({ top: Math.max(top, 0), behavior: 'smooth' });
  }

  private debouncedSyncUrl(): void {
    if (this.filterTimer) {
      clearTimeout(this.filterTimer);
    }
    this.filterTimer = setTimeout(() => {
      void this.syncUrl();
    }, 220);
  }

  private async syncUrl(): Promise<void> {
    const queryParams: Params = {
      category: this.selectedCategory() || null,
      search: this.searchText().trim() || null,
      'price[gte]': this.minPriceInput().trim() || null,
      'price[lte]': this.maxPriceInput().trim() || null,
      sort: this.selectedSort() !== '-createdAt' ? this.selectedSort() : null,
      page: this.page() > 1 ? this.page() : null,
    };

    await this.router.navigate([], {
      relativeTo: this.route,
      queryParams,
      replaceUrl: true,
    });
  }

  private async loadCategoryOptions(): Promise<void> {
    if (this.catalogLoaded) {
      return;
    }
    try {
      const result = await firstValueFrom(this.productRepo.list({ limit: 100 }));
      this.catalogLoaded = true;
      this.cart.syncCatalogProducts(result.products);
      const map = new Map<string, number>();
      for (const product of result.products) {
        map.set(product.category, (map.get(product.category) ?? 0) + 1);
      }
      this.allCategories.set(
        Array.from(map.entries())
          .map(([key, count]) => ({ key, count }))
          .sort((a, b) => a.key.localeCompare(b.key)),
      );
      this.allCategoryCount.set(result.products.length);
    } catch {
      // Main product query displays error state if unreachable
    }
  }

  private async loadProducts(): Promise<void> {
    this.loading.set(true);
    this.errorKey.set(null);

    const parsedMin = this.minPriceInput().trim() ? Number(this.minPriceInput()) : null;
    const parsedMax = this.maxPriceInput().trim() ? Number(this.maxPriceInput()) : null;

    try {
      const result = await firstValueFrom(
        this.productRepo.paged(
          {
            category: this.selectedCategory() || undefined,
            search: this.searchText().trim() || undefined,
            priceGte: parsedMin !== null && Number.isFinite(parsedMin) ? parsedMin : null,
            priceLte: parsedMax !== null && Number.isFinite(parsedMax) ? parsedMax : null,
            sort: this.selectedSort(),
          },
          this.page(),
          this.pageSize,
        ),
      );

      // A page past the end (for example a stale link) falls back to the last real page.
      if (result.products.length === 0 && result.total > 0 && this.page() > 1) {
        const lastPage = Math.max(1, Math.ceil(result.total / this.pageSize));
        if (lastPage !== this.page()) {
          this.page.set(lastPage);
          await this.syncUrl();
          return;
        }
      }

      this.products.set(result.products);
      this.totalCount.set(result.total);
      // The full catalogue is synced once by loadCategoryOptions, so the cart can
      // resolve every saved line even while the shop shows a single page.
    } catch (err) {
      this.errorKey.set(this.errorMapper.map(err).i18nKey);
    } finally {
      this.loading.set(false);
    }
  }
}
