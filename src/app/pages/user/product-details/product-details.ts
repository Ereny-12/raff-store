import { Component, OnDestroy, OnInit, computed, inject, signal } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Subscription, firstValueFrom } from 'rxjs';
import { PRODUCT_REPOSITORY } from '../../../services/product-repository';
import { I18nService } from '../../../services/i18n-service';
import { CartService } from '../../../services/cart-service';
import { WishlistService } from '../../../services/wishlist-service';
import { ErrorMapperService } from '../../../services/error-mapper-service';
import { IProduct } from '../../../models/iproduct';
import { ChipComponent } from '../../../components/global/chip/chip';
import { PriceComponent } from '../../../components/global/price/price';
import { StepperComponent } from '../../../components/global/stepper/stepper';
import { ProductCardComponent } from '../../../components/products/card/card';

@Component({
  selector: 'app-product-detail-page',
  standalone: true,
  imports: [RouterLink, ChipComponent, PriceComponent, StepperComponent, ProductCardComponent],
  template: `
    <div class="container detail-page">
      <nav class="breadcrumb" aria-label="Breadcrumb">
        <a routerLink="/shop" class="breadcrumb__link">{{ i18n.t('product.breadcrumbShop') }}</a>
        <span aria-hidden="true">/</span>
        @if (product()) {
          <span class="breadcrumb__current">{{ product()!.name }}</span>
        }
      </nav>

      @if (loading()) {
        <div class="detail-grid">
          <div class="skeleton detail-media-skeleton"></div>
          <div class="detail-info-skeleton">
            <div class="skeleton line-sm"></div>
            <div class="skeleton line-lg"></div>
            <div class="skeleton line-md"></div>
            <div class="skeleton block-md"></div>
            <div class="skeleton line-btn"></div>
          </div>
        </div>
      } @else if (errorKey()) {
        <div class="state-panel">
          <h1 class="state-panel__title">{{ i18n.t('errors.title') }}</h1>
          <p class="state-panel__text">{{ i18n.t(errorKey()!) }}</p>
          <button type="button" class="btn btn-primary" (click)="reload()">
            {{ i18n.t('controls.retry') }}
          </button>
        </div>
      } @else if (product(); as p) {
        <div class="detail-grid">
          <div class="detail-media">
            @if (p.imageUrl && !imageFailed()) {
              <img
                [src]="p.imageUrl"
                [alt]="p.name"
                loading="lazy"
                decoding="async"
                (error)="imageFailed.set(true)"
              />
            } @else {
              <div class="detail-placeholder" aria-hidden="true">
                <svg width="48" height="48" viewBox="0 0 24 24" fill="none">
                  <rect x="3" y="3" width="18" height="18" rx="2" stroke="currentColor" stroke-width="1.3" />
                  <circle cx="9" cy="9" r="1.5" stroke="currentColor" stroke-width="1.3" />
                  <path d="M21 15L16.5 10.5L7 20" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" />
                </svg>
              </div>
            }
          </div>

          <div class="detail-info">
            <div class="detail-meta-row">
              <app-chip
                [label]="i18n.categoryLabel(p.category)"
                [interactive]="false"
              />
              <span class="stock-label" [class.stock-label--out]="p.stock === 0" [class.stock-label--low]="isLowStock()">
                {{ stockText() }}
              </span>
              <button
                type="button"
                class="detail-wish"
                [class.detail-wish--on]="wishlist.has(p.id)"
                [attr.aria-pressed]="wishlist.has(p.id)"
                (click)="wishlist.toggle(p.id)"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <path
                    d="M12 20s-7-4.35-7-9.5A4.5 4.5 0 0 1 12 7a4.5 4.5 0 0 1 7 3.5C19 15.65 12 20 12 20Z"
                    stroke="currentColor"
                    stroke-width="1.7"
                    stroke-linejoin="round"
                    [attr.fill]="wishlist.has(p.id) ? 'currentColor' : 'none'"
                  />
                </svg>
                <span>{{ wishlist.has(p.id) ? i18n.t('wishlist.remove') : i18n.t('wishlist.add') }}</span>
              </button>
            </div>

            <h1 class="detail-title" dir="ltr" style="text-align: match-parent">{{ p.name }}</h1>

            <div class="detail-price-pill">
              <app-price [amount]="p.price" />
            </div>

            <div class="detail-description">
              <h2 class="detail-sublabel">{{ i18n.t('product.detailsLabel') }}</h2>
              <p dir="ltr" style="text-align: match-parent">{{ p.description }}</p>
            </div>

            <div class="detail-purchase">
              <div class="qty-block">
                <span class="qty-label">{{ i18n.t('product.quantity') }}</span>
                <app-stepper
                  [value]="selectedQty()"
                  [min]="1"
                  [max]="p.stock"
                  [disabled]="p.stock === 0"
                  (valueChange)="selectedQty.set($event)"
                />
              </div>

              <button
                type="button"
                class="btn btn-primary btn-full add-btn"
                [disabled]="p.stock === 0 || maxInCart()"
                (click)="addToCart()"
              >
                @if (p.stock === 0) {
                  {{ i18n.t('product.outOfStock') }}
                } @else {
                  {{ i18n.t('product.addToCart') }}
                }
              </button>
            </div>

            @if (maxInCart() && p.stock !== 0) {
              <p class="limit-note">{{ i18n.t('product.maxReached') }}</p>
            }

            <dl class="detail-specs">
              <div class="spec-row">
                <dt>{{ i18n.t('product.skuLabel') }}</dt>
                <dd dir="ltr">{{ p.slug }}</dd>
              </div>
            </dl>
          </div>
        </div>

        @if (related().length > 0) {
          <section class="related-section">
            <h2 class="related-title">{{ i18n.t('product.relatedTitle') }}</h2>
            <div class="product-grid">
              @for (item of related(); track item.id) {
                <app-product-card [product]="item" />
              }
            </div>
          </section>
        }
      }
    </div>
  `,
  styles: `
    .detail-wish {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding-block: 6px;
      padding-inline: 12px;
      border: 1px solid var(--hairline-strong);
      border-radius: var(--radius-pill);
      background: transparent;
      color: var(--text-muted);
      font-size: 0.8125rem;
      font-weight: 600;
      transition: color var(--motion-fast), border-color var(--motion-fast);
    }

    .detail-wish:hover {
      color: var(--text);
      border-color: var(--text);
    }

    .detail-wish--on {
      color: var(--accent);
      border-color: var(--accent);
    }

    .detail-page {
      padding-block: 36px 96px;
    }

    .breadcrumb {
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 0.875rem;
      color: var(--text-muted);
      margin-block-end: 28px;
    }

    .breadcrumb__link:hover {
      color: var(--text);
      text-decoration: underline;
    }

    .breadcrumb__current {
      color: var(--text);
    }

    .detail-grid {
      display: grid;
      grid-template-columns: minmax(0, 1.05fr) minmax(0, 1fr);
      gap: 48px;
      align-items: start;
    }

    @media (max-width: 899px) {
      .detail-grid {
        grid-template-columns: minmax(0, 1fr);
        gap: 28px;
      }

      .detail-page {
        padding-block: 24px 56px;
      }
    }

    .detail-media {
      aspect-ratio: 4 / 5;
      border-radius: var(--radius-xs);
      overflow: hidden;
      border: 1px solid var(--hairline);
      background-color: #141417;
    }

    .detail-media img {
      inline-size: 100%;
      block-size: 100%;
      object-fit: cover;
    }

    .detail-placeholder {
      inline-size: 100%;
      block-size: 100%;
      display: flex;
      align-items: center;
      justify-content: center;
      color: var(--text-muted);
      background-color: var(--surface);
    }

    .detail-info {
      display: flex;
      flex-direction: column;
      gap: 20px;
    }

    .detail-meta-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      flex-wrap: wrap;
    }

    .stock-label {
      font-size: 0.875rem;
      font-weight: 500;
      color: var(--text-muted);
    }

    .stock-label--out,
    .stock-label--low {
      color: var(--danger);
    }

    .detail-title {
      font-size: clamp(1.75rem, 3.6vw, 2.5rem);
      line-height: 1.15;
    }

    .detail-price-pill {
      display: inline-flex;
      align-self: flex-start;
      padding-block: 6px;
      padding-inline: 16px;
      border-radius: var(--radius-pill);
      background-color: var(--price-bg);
      color: var(--price-fg);
      font-size: 1.25rem;
      font-weight: 700;
    }

    .detail-description {
      display: flex;
      flex-direction: column;
      gap: 6px;
      padding-block: 18px;
      border-block: 1px solid var(--hairline);
      color: var(--text-muted);
      line-height: 1.65;
    }

    .detail-sublabel {
      font-family: var(--font-body);
      font-size: 0.8125rem;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.06em;
      color: var(--text);
    }

    .detail-purchase {
      display: flex;
      flex-wrap: wrap;
      align-items: flex-end;
      gap: 16px;
    }

    .qty-block {
      display: flex;
      flex-direction: column;
      gap: 6px;
    }

    .qty-label {
      font-size: 0.8125rem;
      color: var(--text-muted);
      font-weight: 500;
    }

    .add-btn {
      flex: 1;
      min-inline-size: 200px;
      min-block-size: 46px;
    }

    .limit-note {
      font-size: 0.875rem;
      color: var(--danger);
    }

    .detail-specs {
      margin: 0;
      padding-block-start: 8px;
    }

    .spec-row {
      display: flex;
      justify-content: space-between;
      gap: 12px;
      font-size: 0.875rem;
      color: var(--text-muted);
    }

    .spec-row dd {
      margin: 0;
      font-family: monospace;
      color: var(--text);
    }

    .related-section {
      margin-block-start: 80px;
      padding-block-start: 48px;
      border-block-start: 1px solid var(--hairline);
    }

    .related-title {
      font-size: clamp(1.375rem, 2.5vw, 1.75rem);
      margin-block-end: 24px;
    }

    .detail-media-skeleton {
      aspect-ratio: 4 / 5;
    }

    .detail-info-skeleton {
      display: flex;
      flex-direction: column;
      gap: 16px;
    }

    .line-sm { block-size: 22px; inline-size: 110px; }
    .line-lg { block-size: 42px; inline-size: 80%; }
    .line-md { block-size: 32px; inline-size: 140px; }
    .block-md { block-size: 96px; inline-size: 100%; }
    .line-btn { block-size: 48px; inline-size: 100%; }
  `,
})
export class ProductDetailPageComponent implements OnInit, OnDestroy {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly productRepo = inject(PRODUCT_REPOSITORY);
  private readonly cart = inject(CartService);
  private readonly errorMapper = inject(ErrorMapperService);
  private readonly title = inject(Title);
  readonly i18n = inject(I18nService);
  readonly wishlist = inject(WishlistService);

  readonly loading = signal(true);
  readonly errorKey = signal<string | null>(null);
  readonly product = signal<IProduct | null>(null);
  readonly related = signal<IProduct[]>([]);
  readonly selectedQty = signal(1);
  readonly imageFailed = signal(false);

  private currentSlug = '';
  private routeSub: Subscription | null = null;

  readonly isLowStock = computed(() => {
    const s = this.product()?.stock ?? null;
    return s !== null && s > 0 && s <= 5;
  });

  readonly stockText = computed(() => {
    const stock = this.product()?.stock ?? null;
    if (stock === null) {
      return this.i18n.t('product.available');
    }
    if (stock === 0) {
      return this.i18n.t('product.outOfStock');
    }
    if (stock <= 5) {
      return this.i18n.t('product.lowStock', { count: stock });
    }
    return this.i18n.t('product.availableCount', { count: stock });
  });

  readonly maxInCart = computed(() => {
    const p = this.product();
    if (!p || p.stock === null) {
      return false;
    }
    return this.cart.quantityInCart(p.id) >= p.stock;
  });

  ngOnInit(): void {
    this.routeSub = this.route.paramMap.subscribe((params) => {
      const slug = params.get('slug') ?? '';
      this.currentSlug = slug;
      void this.loadProduct(slug);
    });
  }

  ngOnDestroy(): void {
    this.routeSub?.unsubscribe();
  }

  reload(): void {
    void this.loadProduct(this.currentSlug);
  }

  addToCart(): void {
    const p = this.product();
    if (!p || p.stock === 0) {
      return;
    }
    this.cart.addItem(p, this.selectedQty(), false);
  }

  private async loadProduct(slug: string): Promise<void> {
    this.loading.set(true);
    this.errorKey.set(null);
    this.imageFailed.set(false);
    this.selectedQty.set(1);

    try {
      const product = await firstValueFrom(this.productRepo.getBySlug(slug));
      this.product.set(product);
      this.cart.registerProduct(product);
      this.title.setTitle(`${product.name} — ${this.i18n.t('brand.name')}`);

      const sameCategory = await firstValueFrom(
        this.productRepo.list({ category: product.category, limit: 100 }),
      );
      this.related.set(
        sameCategory.products.filter((item) => item.id !== product.id).slice(0, 3),
      );
      this.cart.syncCatalogProducts(sameCategory.products);
    } catch (err) {
      const mapped = this.errorMapper.map(err);
      if (mapped.statusCode === 404) {
        await this.router.navigate(['/404'], { skipLocationChange: true });
        return;
      }
      this.errorKey.set(mapped.i18nKey);
    } finally {
      this.loading.set(false);
    }
  }
}
