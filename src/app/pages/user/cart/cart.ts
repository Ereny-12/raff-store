import { Component, OnInit, inject } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';
import { CartService } from '../../../services/cart-service';
import { I18nService } from '../../../services/i18n-service';
import { PriceComponent } from '../../../components/global/price/price';
import { StepperComponent } from '../../../components/global/stepper/stepper';

@Component({
  selector: 'app-cart-page',
  standalone: true,
  imports: [RouterLink, PriceComponent, StepperComponent],
  template: `
    <div class="container cart-page">
      <div class="cart-header">
        <h1 class="cart-title">{{ i18n.t('cart.title') }}</h1>
        @if (cart.itemCount() > 0) {
          <p class="cart-count">
            @if (cart.itemCount() === 1) {
              {{ i18n.t('cart.itemCountOne') }}
            } @else {
              {{ i18n.t('cart.itemCount', { count: cart.itemCount() }) }}
            }
          </p>
        }
      </div>

      @if (cart.clampedNotice()) {
        <div class="alert-banner cart-notice">{{ i18n.t('cart.clampedNotice') }}</div>
      }

      @if (cart.lines().length === 0) {
        <div class="state-panel">
          <h2 class="state-panel__title">{{ i18n.t('cart.emptyTitle') }}</h2>
          <p class="state-panel__text">{{ i18n.t('cart.emptyBody') }}</p>
          <a class="btn btn-primary" routerLink="/shop">{{ i18n.t('controls.backToShop') }}</a>
        </div>
      } @else {
        <div class="cart-layout">
          <ul class="cart-list">
            @for (line of cart.lines(); track line.product.id) {
              <li class="cart-row">
                <a class="cart-row__thumb" [routerLink]="['/product', line.product.slug]">
                  @if (line.product.imageUrl) {
                    <img
                      [src]="line.product.imageUrl"
                      [alt]="line.product.name"
                      loading="lazy"
                      decoding="async"
                    />
                  } @else {
                    <span class="cart-row__thumb-empty" aria-hidden="true"></span>
                  }
                </a>

                <div class="cart-row__details">
                  <span class="cart-row__category">{{ i18n.categoryLabel(line.product.category) }}</span>
                  <a class="cart-row__name" [routerLink]="['/product', line.product.slug]">
                    {{ line.product.name }}
                  </a>
                  <span class="cart-row__unit">
                    {{ i18n.t('cart.unitPrice') }}: <app-price [amount]="line.product.price" />
                  </span>
                </div>

                <div class="cart-row__qty">
                  <app-stepper
                    [value]="line.quantity"
                    [max]="line.product.stock"
                    (valueChange)="cart.setQuantity(line.product.id, $event)"
                  />
                </div>

                <div class="cart-row__total">
                  <span class="cart-row__total-label">{{ i18n.t('cart.lineTotal') }}</span>
                  <span class="cart-row__total-value">
                    <app-price [amount]="line.lineTotal" />
                  </span>
                </div>

                <button
                  type="button"
                  class="cart-row__remove"
                  [attr.aria-label]="i18n.t('cart.removeItem', { name: line.product.name })"
                  (click)="cart.removeItem(line.product.id)"
                >
                  {{ i18n.t('cart.remove') }}
                </button>
              </li>
            }
          </ul>

          <aside class="cart-summary">
            <h2 class="summary-title">{{ i18n.t('checkout.orderSummary') }}</h2>
            <div class="summary-row">
              <span>{{ i18n.t('cart.subtotal') }}</span>
              <span class="summary-subtotal">
                <app-price [amount]="cart.subtotal()" />
              </span>
            </div>
            <p class="summary-note">{{ i18n.t('cart.deliveryNote') }}</p>
            <a class="btn btn-primary btn-full" routerLink="/checkout">
              {{ i18n.t('cart.proceedCheckout') }}
            </a>
            <a class="btn btn-secondary btn-full" routerLink="/shop">
              {{ i18n.t('cart.continueShopping') }}
            </a>
          </aside>
        </div>
      }
    </div>
  `,
  styles: `
    .cart-page {
      padding-block: 48px 96px;
    }

    @media (max-width: 767px) {
      .cart-page {
        padding-block: 32px 56px;
      }
    }

    .cart-header {
      display: flex;
      align-items: baseline;
      gap: 14px;
      margin-block-end: 28px;
      flex-wrap: wrap;
    }

    .cart-title {
      font-size: clamp(1.875rem, 4vw, 2.5rem);
    }

    .cart-count {
      color: var(--text-muted);
      font-size: 0.9375rem;
    }

    .cart-notice {
      margin-block-end: 20px;
    }

    .cart-layout {
      display: grid;
      grid-template-columns: minmax(0, 1fr) 340px;
      gap: 32px;
      align-items: start;
    }

    @media (max-width: 959px) {
      .cart-layout {
        grid-template-columns: minmax(0, 1fr);
      }
    }

    .cart-list {
      list-style: none;
      margin: 0;
      padding: 0;
      border-block-start: 1px solid var(--hairline);
    }

    .cart-row {
      display: grid;
      grid-template-columns: 88px minmax(0, 1fr) auto auto auto;
      gap: 20px;
      align-items: center;
      padding-block: 20px;
      border-block-end: 1px solid var(--hairline);
    }

    @media (max-width: 767px) {
      .cart-row {
        grid-template-columns: 76px minmax(0, 1fr);
        gap: 14px;
      }

      .cart-row__qty {
        grid-column: 1 / -1;
      }

      .cart-row__total {
        grid-column: 1 / 2;
        align-items: flex-start;
      }

      .cart-row__remove {
        grid-column: 2 / 3;
        justify-self: end;
      }
    }

    .cart-row__thumb {
      display: block;
      aspect-ratio: 4 / 5;
      border-radius: var(--radius-xs);
      overflow: hidden;
      background-color: #141417;
      border: 1px solid var(--hairline);
    }

    .cart-row__thumb img {
      inline-size: 100%;
      block-size: 100%;
      object-fit: cover;
    }

    .cart-row__thumb-empty {
      display: block;
      inline-size: 100%;
      block-size: 100%;
      background-color: var(--surface);
    }

    .cart-row__details {
      display: flex;
      flex-direction: column;
      gap: 4px;
      min-inline-size: 0;
    }

    .cart-row__category {
      font-size: 0.75rem;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      color: var(--text-muted);
    }

    .cart-row__name {
      font-weight: 600;
      font-size: 1rem;
      line-height: 1.3;
    }

    .cart-row__name:hover {
      text-decoration: underline;
    }

    .cart-row__unit {
      font-size: 0.875rem;
      color: var(--text-muted);
    }

    .cart-row__total {
      display: flex;
      flex-direction: column;
      align-items: flex-end;
      gap: 2px;
      min-inline-size: 92px;
    }

    .cart-row__total-label {
      font-size: 0.75rem;
      color: var(--text-muted);
    }

    .cart-row__total-value {
      font-weight: 700;
      font-size: 1rem;
    }

    .cart-row__remove {
      border: 0;
      background: transparent;
      color: var(--text-muted);
      font-size: 0.875rem;
      padding: 6px 8px;
      border-radius: var(--radius-xs);
    }

    .cart-row__remove:hover {
      color: var(--danger);
      background-color: var(--danger-bg);
    }

    .cart-summary {
      position: sticky;
      inset-block-start: calc(var(--header-height) + 20px);
      padding: 24px;
      background-color: var(--surface);
      border: 1px solid var(--hairline);
      border-radius: var(--radius-xs);
      display: flex;
      flex-direction: column;
      gap: 14px;
    }

    .summary-title {
      font-size: 1.125rem;
    }

    .summary-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding-block: 12px;
      border-block: 1px solid var(--hairline);
      font-weight: 600;
    }

    .summary-subtotal {
      font-size: 1.25rem;
      font-weight: 700;
    }

    .summary-note {
      font-size: 0.8125rem;
      color: var(--text-muted);
    }
  `,
})
export class CartPageComponent implements OnInit {
  readonly cart = inject(CartService);
  readonly i18n = inject(I18nService);
  private readonly title = inject(Title);

  ngOnInit(): void {
    this.title.setTitle(`${this.i18n.t('cart.title')} — ${this.i18n.t('brand.name')}`);
    void this.cart.reconcileWithCatalog();
  }
}
