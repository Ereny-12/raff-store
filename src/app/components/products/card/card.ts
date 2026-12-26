import { Component, computed, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IProduct } from '../../../models/iproduct';
import { I18nService } from '../../../services/i18n-service';
import { CartService } from '../../../services/cart-service';
import { WishlistService } from '../../../services/wishlist-service';
import { PriceComponent } from '../../global/price/price';

@Component({
  selector: 'app-product-card',
  standalone: true,
  imports: [RouterLink, PriceComponent],
  template: `
    <article class="card" [class.card--sold-out]="isOutOfStock()">
      <div class="card__media-wrap">
        <a
          class="card__media-link"
          [routerLink]="['/product', product().slug]"
          [attr.aria-label]="product().name"
        >
          @if (showImage()) {
            <img
              class="card__img"
              [src]="product().imageUrl"
              [alt]="product().name"
              loading="lazy"
              decoding="async"
              (error)="imageFailed.set(true)"
            />
          } @else {
            <div class="card__placeholder" aria-hidden="true">
              <svg width="36" height="36" viewBox="0 0 24 24" fill="none">
                <rect x="3" y="3" width="18" height="18" rx="2" stroke="currentColor" stroke-width="1.3" />
                <circle cx="9" cy="9" r="1.5" stroke="currentColor" stroke-width="1.3" />
                <path d="M21 15L16.5 10.5L7 20" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" />
              </svg>
            </div>
          }
        </a>

        <span class="card__price-pill">
          <app-price [amount]="product().price" />
        </span>

        <button
          type="button"
          class="card__wish"
          [class.card__wish--on]="wishlist.has(product().id)"
          [attr.aria-pressed]="wishlist.has(product().id)"
          [attr.aria-label]="wishlist.has(product().id) ? i18n.t('wishlist.remove') : i18n.t('wishlist.add')"
          (click)="toggleWish($event)"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path
              d="M12 20s-7-4.35-7-9.5A4.5 4.5 0 0 1 12 7a4.5 4.5 0 0 1 7 3.5C19 15.65 12 20 12 20Z"
              stroke="currentColor"
              stroke-width="1.7"
              stroke-linejoin="round"
              [attr.fill]="wishlist.has(product().id) ? 'currentColor' : 'none'"
            />
          </svg>
        </button>

        @if (isOutOfStock()) {
          <span class="card__status-pill">{{ i18n.t('shop.outOfStock') }}</span>
        } @else {
          <button
            type="button"
            class="card__quick-add"
            [disabled]="reachedStockLimit()"
            (click)="quickAdd()"
          >
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
              <path d="M7 2.5V11.5M2.5 7H11.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" />
            </svg>
            <span>{{ i18n.t('shop.quickAdd') }}</span>
          </button>
        }
      </div>

      <div class="card__body">
        <span class="card__category">{{ i18n.categoryLabel(product().category) }}</span>
        <h3 class="card__title">
          <a [routerLink]="['/product', product().slug]">{{ product().name }}</a>
        </h3>
        @if (showStockHint()) {
          <span class="card__stock-hint">{{ i18n.t('shop.stockCount', { count: product().stock ?? 0 }) }}</span>
        }
      </div>
    </article>
  `,
  styles: `
    .card {
      display: flex;
      flex-direction: column;
      background-color: var(--surface);
      border: 1px solid var(--hairline);
      border-radius: var(--radius-xs);
      overflow: hidden;
      transition: transform var(--motion-fast), border-color var(--motion-fast), box-shadow var(--motion-fast);
    }

    .card:hover {
      transform: translateY(-2px);
      border-color: var(--hairline-strong);
      box-shadow: var(--shadow-card);
    }

    .card__media-wrap {
      position: relative;
      aspect-ratio: 4 / 5;
      background-color: #141417;
      overflow: hidden;
    }

    .card__media-link {
      display: block;
      inline-size: 100%;
      block-size: 100%;
    }

    .card__img {
      inline-size: 100%;
      block-size: 100%;
      object-fit: cover;
      transition: transform var(--motion-fast);
    }

    .card:hover .card__img {
      transform: scale(1.03);
    }

    .card--sold-out .card__img {
      opacity: 0.55;
    }

    .card__placeholder {
      inline-size: 100%;
      block-size: 100%;
      display: flex;
      align-items: center;
      justify-content: center;
      color: var(--text-muted);
      background-color: var(--surface-elevated);
    }

    .card__price-pill {
      position: absolute;
      inset-block-start: 12px;
      inset-inline-end: 12px;
      padding-block: 4px;
      padding-inline: 10px;
      border-radius: var(--radius-pill);
      background-color: var(--price-bg);
      color: var(--price-fg);
      font-size: 0.8125rem;
      font-weight: 700;
      line-height: 1.3;
      pointer-events: none;
    }

    .card__wish {
      position: absolute;
      inset-block-start: 10px;
      inset-inline-start: 10px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      inline-size: 32px;
      block-size: 32px;
      border-radius: 50%;
      border: 1px solid var(--hairline-strong);
      background-color: var(--overlay);
      color: #f4f1ea;
      transition: background-color var(--motion-fast), color var(--motion-fast), transform var(--motion-fast);
    }

    .card__wish:hover {
      transform: scale(1.06);
    }

    .card__wish--on {
      color: var(--accent);
      border-color: var(--accent);
    }

    .card__status-pill {
      position: absolute;
      inset-block-end: 12px;
      inset-inline-start: 12px;
      inset-inline-end: 12px;
      text-align: center;
      padding-block: 8px;
      padding-inline: 12px;
      border-radius: var(--radius-xs);
      background-color: var(--overlay);
      color: #f4f1ea;
      font-size: 0.8125rem;
      font-weight: 600;
      letter-spacing: 0.02em;
    }

    .card__quick-add {
      position: absolute;
      inset-block-end: 12px;
      inset-inline-start: 12px;
      inset-inline-end: 12px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
      min-block-size: 40px;
      border: 0;
      border-radius: var(--radius-xs);
      background-color: var(--accent);
      color: var(--on-accent);
      font-size: 0.875rem;
      font-weight: 700;
      opacity: 0;
      transform: translateY(6px);
      transition: opacity var(--motion-fast), transform var(--motion-fast), background-color var(--motion-fast);
    }

    .card:hover .card__quick-add,
    .card:focus-within .card__quick-add {
      opacity: 1;
      transform: translateY(0);
    }

    .card__quick-add:hover:not(:disabled) {
      background-color: var(--accent-hover);
    }

    .card__quick-add:disabled {
      opacity: 0.6;
      cursor: not-allowed;
    }

    @media (hover: none), (pointer: coarse) {
      .card__quick-add {
        opacity: 1;
        transform: translateY(0);
      }
    }

    .card__body {
      display: flex;
      flex-direction: column;
      gap: 6px;
      padding: 16px;
      flex: 1;
    }

    .card__category {
      font-size: 0.75rem;
      font-weight: 500;
      text-transform: uppercase;
      letter-spacing: 0.06em;
      color: var(--text-muted);
    }

    .card__title {
      font-family: var(--font-body);
      font-size: 1rem;
      font-weight: 600;
      line-height: 1.35;
      letter-spacing: 0;
    }

    .card__title a:hover {
      text-decoration: underline;
      text-underline-offset: 3px;
    }

    .card__stock-hint {
      font-size: 0.75rem;
      color: var(--danger);
      font-weight: 500;
      margin-block-start: auto;
    }
  `,
})
export class ProductCardComponent {
  readonly i18n = inject(I18nService);
  private readonly cart = inject(CartService);
  readonly wishlist = inject(WishlistService);

  readonly product = input.required<IProduct>();
  readonly imageFailed = signal(false);

  readonly showImage = computed(() => Boolean(this.product().imageUrl) && !this.imageFailed());
  readonly isOutOfStock = computed(() => this.product().stock === 0);
  readonly showStockHint = computed(() => {
    const stock = this.product().stock;
    return stock !== null && stock > 0 && stock <= 5;
  });
  readonly reachedStockLimit = computed(() => {
    const stock = this.product().stock;
    if (stock === null) {
      return false;
    }
    return this.cart.quantityInCart(this.product().id) >= stock;
  });

  quickAdd(): void {
    this.cart.addItem(this.product(), 1, false);
  }

  toggleWish(event: Event): void {
    event.preventDefault();
    event.stopPropagation();
    this.wishlist.toggle(this.product().id);
  }
}
