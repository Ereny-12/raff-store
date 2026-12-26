import { Component, OnDestroy, OnInit, computed, inject, signal } from '@angular/core';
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
            @if (products().length === 1) {
              {{ i18n.t('shop.resultCountOne') }}
            } @else {
              {{ i18n.t('shop.resultCount', { count: products().length }) }}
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
          @for (i of [1, 2, 3, 4, 5, 6, 7, 8]; track i) {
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
  `,
})
export class ShopPageComponent implements OnInit, OnDestroy {
  private readonly productRepo = inject(PRODUCT_REPOSITORY);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly cart = inject(CartService);
  private readonly errorMapper = inject(ErrorMapperService);
  private readonly title = inject(Title);
  readonly i18n = inject(I18nService);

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

      this.selectedCategory.set(cat);
      this.searchText.set(search);
      this.minPriceInput.set(minP);
      this.maxPriceInput.set(maxP);
      this.selectedSort.set(sort);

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
    void this.syncUrl();
  }

  onSearchInput(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.searchText.set(value);
    this.debouncedSyncUrl();
  }

  onMinPriceInput(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.minPriceInput.set(value);
    this.debouncedSyncUrl();
  }

  onMaxPriceInput(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.maxPriceInput.set(value);
    this.debouncedSyncUrl();
  }

  onSortChange(event: Event): void {
    const value = (event.target as HTMLSelectElement).value;
    this.selectedSort.set(value);
    void this.syncUrl();
  }

  resetFilters(): void {
    this.selectedCategory.set('');
    this.searchText.set('');
    this.minPriceInput.set('');
    this.maxPriceInput.set('');
    this.selectedSort.set('-createdAt');
    void this.syncUrl();
  }

  retry(): void {
    void this.loadCategoryOptions();
    void this.loadProducts();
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
        this.productRepo.list({
          category: this.selectedCategory() || undefined,
          search: this.searchText().trim() || undefined,
          priceGte: parsedMin !== null && Number.isFinite(parsedMin) ? parsedMin : null,
          priceLte: parsedMax !== null && Number.isFinite(parsedMax) ? parsedMax : null,
          sort: this.selectedSort(),
          limit: 100,
        }),
      );
      this.products.set(result.products);
      this.cart.syncCatalogProducts(result.products);
    } catch (err) {
      this.errorKey.set(this.errorMapper.map(err).i18nKey);
    } finally {
      this.loading.set(false);
    }
  }
}
