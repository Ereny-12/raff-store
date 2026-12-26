import { Component, OnInit, inject, signal } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { PRODUCT_REPOSITORY } from '../../../services/product-repository';
import { I18nService } from '../../../services/i18n-service';
import { IProduct } from '../../../models/iproduct';
import { WishlistService } from '../../../services/wishlist-service';
import { ProductCardComponent } from '../../../components/products/card/card';

@Component({
  selector: 'app-wishlist-page',
  standalone: true,
  imports: [RouterLink, ProductCardComponent],
  template: `
    <div class="container wishlist-page">
      <header class="wishlist-head">
        <div>
          <h1 class="wishlist-title">{{ i18n.t('wishlist.title') }}</h1>
        </div>
        @if (products().length > 0) {
          <button class="btn btn-secondary" type="button" (click)="clear()">
            {{ i18n.t('wishlist.clear') }}
          </button>
        }
      </header>

      @if (loading()) {
        <div class="product-grid">
          @for (i of [1, 2, 3]; track i) {
            <div class="skeleton wish-skeleton"></div>
          }
        </div>
      } @else if (products().length === 0) {
        <div class="state-panel">
          <h2 class="state-panel__title">{{ i18n.t('wishlist.emptyTitle') }}</h2>
          <p class="state-panel__text">{{ i18n.t('wishlist.emptyBody') }}</p>
          <a class="btn btn-primary" routerLink="/shop">{{ i18n.t('controls.backToShop') }}</a>
        </div>
      } @else {
        <div class="product-grid">
          @for (product of products(); track product.id) {
            <app-product-card [product]="product" />
          }
        </div>
      }
    </div>
  `,
  styles: `
    .wishlist-page {
      padding-block: 48px 96px;
    }

    .wishlist-head {
      display: flex;
      flex-wrap: wrap;
      align-items: flex-end;
      justify-content: space-between;
      gap: 16px;
      margin-block-end: 28px;
    }

    .wishlist-title {
      font-size: clamp(1.75rem, 4vw, 2.5rem);
      margin-block-end: 6px;
    }

    .wishlist-subtitle {
      color: var(--text-muted);
      font-size: 0.9375rem;
    }

    .wish-skeleton {
      aspect-ratio: 3 / 4;
    }
  `,
})
export class WishlistPageComponent implements OnInit {
  readonly i18n = inject(I18nService);
  private readonly wishlist = inject(WishlistService);
  private readonly repo = inject(PRODUCT_REPOSITORY);
  private readonly title = inject(Title);

  readonly loading = signal(true);
  readonly products = signal<IProduct[]>([]);

  ngOnInit(): void {
    this.title.setTitle(`${this.i18n.t('wishlist.title')} — ${this.i18n.t('brand.name')}`);
    void this.load();
  }

  async load(): Promise<void> {
    this.loading.set(true);
    try {
      const ids = this.wishlist.ids();
      if (!ids.length) {
        this.products.set([]);
        return;
      }
      const result = await firstValueFrom(this.repo.list({ limit: 100 }));
      this.products.set(result.products.filter((product) => ids.includes(product.id)));
    } catch {
      this.products.set([]);
    } finally {
      this.loading.set(false);
    }
  }

  clear(): void {
    this.wishlist.clear();
    this.products.set([]);
  }
}
