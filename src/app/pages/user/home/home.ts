import { Component, OnInit, computed, effect, inject, signal } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { PRODUCT_REPOSITORY } from '../../../services/product-repository';
import { I18nService } from '../../../services/i18n-service';
import { CartService } from '../../../services/cart-service';
import { ErrorMapperService } from '../../../services/error-mapper-service';
import { CategorySummary, IProduct } from '../../../models/iproduct';
import { ProductCardComponent } from '../../../components/products/card/card';
import { OrbitCarouselComponent } from '../../../components/global/orbit-carousel/orbit-carousel';
import { CurvedRailComponent } from '../../../components/global/curved-rail/curved-rail';
import { RevealDirective } from '../../../components/global/reveal/reveal';
import { PriceComponent } from '../../../components/global/price/price';

@Component({
  selector: 'app-home-page',
  standalone: true,
  imports: [
    RouterLink,
    ProductCardComponent,
    OrbitCarouselComponent,
    CurvedRailComponent,
    RevealDirective,
    PriceComponent,
  ],
  template: `
    <section class="hero">
      <span class="hero__aura" aria-hidden="true"></span>

      <div class="container hero__inner">
        <div class="hero__copy">
          <p class="hero__eyebrow" [appReveal]="0">{{ i18n.t('home.eyebrow') }}</p>

          <h1 class="hero__headline">
            @for (word of headlineWords(); track $index) {
              <span class="hero__word" [appReveal]="$index * 90">{{ word }}</span>
            }
          </h1>

          <p class="hero__subtext" [appReveal]="280">{{ i18n.t('home.subtext') }}</p>

          <div class="hero__cta-row" [appReveal]="380">
            <a class="btn btn-primary" routerLink="/shop">
              <span>{{ i18n.t('home.cta') }}</span>
              <span class="dir-icon" aria-hidden="true">
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                  <path d="M3 8H13M9 4L13 8L9 12" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />
                </svg>
              </span>
            </a>
            <a class="btn btn-secondary" routerLink="/shop">{{ i18n.t('home.ctaSecondary') }}</a>
          </div>

          <dl class="hero__stats" [appReveal]="480">
            <div class="hero__stat">
              <dt>{{ i18n.t('home.statProducts') }}</dt>
              <dd>{{ productCount() }}</dd>
            </div>
            <div class="hero__stat">
              <dt>{{ i18n.t('home.statCurrency') }}</dt>
              <dd>EGP</dd>
            </div>
            <div class="hero__stat">
              <dt>{{ i18n.t('home.statShipping') }}</dt>
              <dd>48h</dd>
            </div>
          </dl>
        </div>

        <div class="hero__visual" [appReveal]="160">
          @if (loading()) {
            <div class="hero__visual-skeleton skeleton"></div>
          } @else if (orbitItems().length > 0) {
            <app-orbit-carousel #orbit [items]="orbitItems()"  />

            @if (orbit.frontItem(); as front) {
              <div class="hero__caption">
                <span class="hero__caption-name">{{ front.name }}</span>
                <span class="hero__caption-price"><app-price [amount]="front.price" /></span>
              </div>
            }
          }
        </div>
      </div>
    </section>

    <div class="marquee" aria-hidden="true">
      <div class="marquee__track">
        @for (copy of [1, 2, 3, 4]; track copy) {
          <span class="marquee__item">{{ i18n.t('home.marquee') }}</span>
        }
      </div>
    </div>

    <section class="section categories-section">
      <div class="container">
        <h2 class="section-heading" [appReveal]="0">{{ i18n.t('home.categoriesTitle') }}</h2>

        @if (loading()) {
          <div class="category-strip">
            @for (i of [1, 2, 3]; track i) {
              <div class="skeleton category-skeleton"></div>
            }
          </div>
        } @else if (errorKey()) {
          <div class="state-panel">
            <h3 class="state-panel__title">{{ i18n.t('errors.title') }}</h3>
            <p class="state-panel__text">{{ i18n.t(errorKey()!) }}</p>
            <button type="button" class="btn btn-secondary" (click)="load()">
              {{ i18n.t('controls.retry') }}
            </button>
          </div>
        } @else {
          <div class="category-strip">
            @for (cat of categories(); track cat.key; let i = $index) {
              <a
                class="category-tile"
                [appReveal]="i * 110"
                [routerLink]="['/shop']"
                [queryParams]="{ category: cat.key }"
              >
                <div class="category-tile__top">
                  <span class="category-tile__count">{{ i18n.t('home.itemsCount', { count: cat.count }) }}</span>
                  <span class="dir-icon category-tile__arrow" aria-hidden="true">
                    <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                      <path d="M3.5 9H14.5M10 4.5L14.5 9L10 13.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" />
                    </svg>
                  </span>
                </div>
                <span class="category-tile__label">{{ i18n.categoryLabel(cat.key) }}</span>
              </a>
            }
          </div>
        }
      </div>
    </section>

    <section class="section rail-section">
      <div class="container">
        <div class="section-header-row" [appReveal]="0">
          <div>
            <h2 class="section-heading">{{ i18n.t('home.railTitle') }}</h2>
          </div>
          <a class="view-all-link" routerLink="/shop">
            <span>{{ i18n.t('home.viewAll') }}</span>
            <span class="dir-icon" aria-hidden="true">
              <svg width="15" height="15" viewBox="0 0 16 16" fill="none">
                <path d="M3 8H13M9 4L13 8L9 12" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" />
              </svg>
            </span>
          </a>
        </div>

        @if (loading()) {
          <div class="rail-skeleton skeleton"></div>
        } @else if (!errorKey() && railItems().length > 0) {
          <app-curved-rail [items]="railItems()" />
        }
      </div>
    </section>

    <section class="section featured-section">
      <div class="container">
        <div class="section-header-row" [appReveal]="0">
          <div>
            <h2 class="section-heading">{{ i18n.t('home.featuredTitle') }}</h2>
          </div>
          <a class="view-all-link" routerLink="/shop">
            <span>{{ i18n.t('home.viewAll') }}</span>
            <span class="dir-icon" aria-hidden="true">
              <svg width="15" height="15" viewBox="0 0 16 16" fill="none">
                <path d="M3 8H13M9 4L13 8L9 12" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" />
              </svg>
            </span>
          </a>
        </div>

        @if (loading()) {
          <div class="product-grid">
            @for (i of [1, 2, 3, 4]; track i) {
              <div class="skeleton card-skeleton"></div>
            }
          </div>
        } @else if (!errorKey()) {
          <div class="product-grid">
            @for (product of featured(); track product.id; let i = $index) {
              <div [appReveal]="i * 100">
                <app-product-card [product]="product" />
              </div>
            }
          </div>
        }
      </div>
    </section>
  `,
  styles: `
    .hero {
      position: relative;
      overflow: hidden;
      padding-block: 72px 64px;
      border-block-end: 1px solid var(--hairline);
    }

    .hero__aura {
      position: absolute;
      inset-block-start: -34%;
      inset-inline-end: -12%;
      inline-size: min(78vw, 880px);
      block-size: min(78vw, 880px);
      border-radius: 50%;
      background: radial-gradient(circle at center, var(--accent-glow), transparent 62%);
      filter: blur(8px);
      pointer-events: none;
      animation: auraPulse 9s ease-in-out infinite;
    }

    @keyframes auraPulse {
      0%,
      100% {
        transform: scale(1);
        opacity: 0.8;
      }
      50% {
        transform: scale(1.12);
        opacity: 1;
      }
    }

    .hero__inner {
      position: relative;
      display: grid;
      grid-template-columns: minmax(0, 1.05fr) minmax(0, 0.95fr);
      gap: 48px;
      align-items: center;
    }

    .hero__copy {
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      gap: 18px;
    }

    .hero__eyebrow {
      font-size: 0.8125rem;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.1em;
      color: var(--text-muted);
      border-inline-start: 3px solid var(--accent);
      padding-inline-start: 12px;
    }

    .hero__headline {
      font-size: clamp(2.25rem, 5.4vw, 4.25rem);
      font-weight: 700;
      max-inline-size: 16ch;
      line-height: 1.05;
    }

    .hero__word {
      display: inline-block;
      margin-inline-end: 0.26em;
    }

    .hero__subtext {
      font-size: 1.0625rem;
      color: var(--text-muted);
      max-inline-size: 52ch;
      line-height: 1.65;
    }

    .hero__cta-row {
      display: flex;
      flex-wrap: wrap;
      gap: 12px;
      margin-block-start: 4px;
    }

    .hero__stats {
      display: flex;
      flex-wrap: wrap;
      gap: 28px;
      margin: 18px 0 0;
      padding-block-start: 20px;
      border-block-start: 1px solid var(--hairline);
      inline-size: 100%;
      max-inline-size: 420px;
    }

    .hero__stat {
      display: flex;
      flex-direction: column-reverse;
      gap: 2px;
    }

    .hero__stat dd {
      margin: 0;
      font-family: var(--font-heading);
      font-size: 1.375rem;
      font-weight: 700;
      letter-spacing: -0.02em;
    }

    .hero__stat dt {
      font-size: 0.75rem;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      color: var(--text-muted);
    }

    .hero__visual {
      position: relative;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 10px;
    }

    .hero__visual-skeleton {
      inline-size: 100%;
      block-size: 330px;
      border-radius: 12px;
    }

    .hero__caption {
      position: relative;
      z-index: 2;
      margin-block-start: 10px;
      display: flex;
      align-items: center;
      gap: 12px;
      padding-block: 6px;
      padding-inline: 14px;
      border: 1px solid var(--hairline);
      border-radius: var(--radius-pill);
      background-color: var(--surface);
      max-inline-size: 100%;
    }

    .hero__caption-name {
      font-size: 0.875rem;
      font-weight: 600;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      max-inline-size: 15ch;
    }

    .hero__caption-price {
      font-size: 0.8125rem;
      font-weight: 700;
      color: var(--accent);
    }

    @media (max-width: 991px) {
      .hero {
        padding-block: 48px 40px;
      }

      .hero__inner {
        grid-template-columns: minmax(0, 1fr);
        gap: 36px;
      }

      .hero__stats {
        max-inline-size: none;
      }
    }

    .marquee {
      overflow: hidden;
      padding-block: 14px;
      border-block-end: 1px solid var(--hairline);
      background-color: var(--surface);
    }

    .marquee__track {
      display: flex;
      gap: 44px;
      inline-size: max-content;
      animation: marqueeScroll 30s linear infinite;
    }

    .marquee__item {
      font-family: var(--font-heading);
      font-size: 0.8125rem;
      letter-spacing: 0.18em;
      text-transform: uppercase;
      color: var(--text-muted);
      white-space: nowrap;
    }

    @keyframes marqueeScroll {
      from {
        transform: translateX(0);
      }
      to {
        transform: translateX(-50%);
      }
    }

    .section-heading {
      font-size: clamp(1.5rem, 3vw, 2rem);
      margin-block-end: 24px;
    }

    .section-header-row {
      display: flex;
      flex-wrap: wrap;
      align-items: flex-end;
      justify-content: space-between;
      gap: 16px;
      margin-block-end: 28px;
    }

    .section-header-row .section-heading {
      margin-block-end: 6px;
    }

    .section-subtext {
      color: var(--text-muted);
      font-size: 0.9375rem;
    }

    .view-all-link {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      font-size: 0.9375rem;
      font-weight: 600;
      padding-block: 6px;
      border-block-end: 1px solid var(--hairline-strong);
      transition: border-color var(--motion-fast);
    }

    .view-all-link:hover {
      border-color: var(--text);
    }

    .categories-section {
      border-block-end: 1px solid var(--hairline);
    }

    .category-strip {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
      gap: 20px;
    }

    .category-tile {
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      gap: 32px;
      padding: 24px;
      background-color: var(--surface);
      border: 1px solid var(--hairline);
      border-radius: var(--radius-xs);
      transition: border-color var(--motion-fast), transform var(--motion-fast), background-color var(--motion-fast);
    }

    .category-tile:hover {
      border-color: var(--accent);
      background-color: var(--surface-elevated);
      transform: translateY(-4px);
    }

    .category-tile__top {
      display: flex;
      align-items: center;
      justify-content: space-between;
      color: var(--text-muted);
      font-size: 0.875rem;
    }

    .category-tile__arrow {
      transition: transform var(--motion-fast);
    }

    .category-tile:hover .category-tile__arrow {
      transform: translateX(4px);
    }

    .category-tile__label {
      font-family: var(--font-heading);
      font-size: 1.375rem;
      font-weight: 600;
    }

    .category-skeleton {
      block-size: 132px;
    }

    .rail-section {
      border-block-end: 1px solid var(--hairline);
      overflow: hidden;
    }

    .rail-skeleton {
      block-size: 300px;
      border-radius: 12px;
    }

    .card-skeleton {
      aspect-ratio: 3 / 4;
    }
  `,
})
export class HomePageComponent implements OnInit {
  private readonly productRepo = inject(PRODUCT_REPOSITORY);
  private readonly errorMapper = inject(ErrorMapperService);
  private readonly cart = inject(CartService);
  private readonly title = inject(Title);
  readonly i18n = inject(I18nService);

  readonly loading = signal(true);
  readonly errorKey = signal<string | null>(null);
  readonly allProducts = signal<IProduct[]>([]);

  readonly headlineWords = computed(() => this.i18n.t('home.headline').split(/\s+/).filter(Boolean));

  // The hero count comes from the catalogue the API returned, not a fixed number.
  readonly productCount = computed<string>(() => {
    if (this.loading() || this.errorKey()) {
      return '...';
    }
    return String(this.allProducts().length);
  });

  readonly categories = computed<CategorySummary[]>(() => {
    const counts = new Map<string, number>();
    for (const product of this.allProducts()) {
      counts.set(product.category, (counts.get(product.category) ?? 0) + 1);
    }
    return Array.from(counts.entries())
      .map(([key, count]) => ({ key, count }))
      .sort((a, b) => a.key.localeCompare(b.key));
  });

  private readonly byPriceDesc = computed<IProduct[]>(() =>
    [...this.allProducts()].sort((a, b) => b.price - a.price),
  );

  readonly orbitItems = computed<IProduct[]>(() => this.byPriceDesc().slice(0, 8));
  readonly railItems = computed<IProduct[]>(() => this.byPriceDesc().slice(0, 7));
  readonly featured = computed<IProduct[]>(() => this.byPriceDesc().slice(0, 4));

  constructor() {
    effect(() => {
      this.title.setTitle(`${this.i18n.t('brand.name')} — ${this.i18n.t('brand.tagline')}`);
    });
  }

  ngOnInit(): void {
    void this.load();
  }

  async load(): Promise<void> {
    this.loading.set(true);
    this.errorKey.set(null);
    try {
      const result = await firstValueFrom(this.productRepo.list({ limit: 100 }));
      this.allProducts.set(result.products);
      this.cart.syncCatalogProducts(result.products);
    } catch (err) {
      this.errorKey.set(this.errorMapper.map(err).i18nKey);
    } finally {
      this.loading.set(false);
    }
  }
}
