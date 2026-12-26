import {
  Component,
  ElementRef,
  effect,
  inject,
  viewChild,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { CartService } from '../../../services/cart-service';
import { I18nService } from '../../../services/i18n-service';
import { PriceComponent } from '../price/price';
import { StepperComponent } from '../stepper/stepper';

@Component({
  selector: 'app-cart-drawer',
  standalone: true,
  imports: [RouterLink, PriceComponent, StepperComponent],
  host: {
    '(document:keydown)': 'onKeydown($event)',
  },
  template: `
    @if (cart.drawerOpen()) {
      <div class="drawer-backdrop" (click)="cart.closeDrawer()" aria-hidden="true"></div>
      <aside
        #drawerPanel
        class="drawer"
        role="dialog"
        aria-modal="true"
        [attr.aria-label]="i18n.t('cart.drawerLabel')"
        tabindex="-1"
      >
        <div class="drawer__header">
          <h2 class="drawer__title">
            {{ i18n.t('cart.title') }}
            <span class="drawer__count">({{ cart.itemCount() }})</span>
          </h2>
          <button
            type="button"
            class="drawer__close"
            [attr.aria-label]="i18n.t('controls.close')"
            (click)="cart.closeDrawer()"
          >
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
              <path d="M4.5 4.5L15.5 15.5M15.5 4.5L4.5 15.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" />
            </svg>
          </button>
        </div>

        <div class="drawer__body">
          @if (cart.clampedNotice()) {
            <div class="alert-banner">{{ i18n.t('cart.clampedNotice') }}</div>
          }

          @if (cart.lines().length === 0) {
            <div class="drawer__empty">
              <p class="drawer__empty-title">{{ i18n.t('cart.emptyTitle') }}</p>
              <p class="drawer__empty-text">{{ i18n.t('cart.emptyBody') }}</p>
              <a class="btn btn-primary" routerLink="/shop" (click)="cart.closeDrawer()">
                {{ i18n.t('controls.backToShop') }}
              </a>
            </div>
          } @else {
            <ul class="drawer__list">
              @for (line of cart.lines(); track line.product.id) {
                <li class="drawer__item">
                  <a
                    class="drawer__thumb"
                    [routerLink]="['/product', line.product.slug]"
                    (click)="cart.closeDrawer()"
                  >
                    @if (line.product.imageUrl) {
                      <img
                        [src]="line.product.imageUrl"
                        [alt]="line.product.name"
                        loading="lazy"
                        decoding="async"
                      />
                    } @else {
                      <span class="drawer__thumb-empty" aria-hidden="true"></span>
                    }
                  </a>
                  <div class="drawer__info">
                    <div class="drawer__info-top">
                      <a
                        class="drawer__name"
                        [routerLink]="['/product', line.product.slug]"
                        (click)="cart.closeDrawer()"
                      >
                        {{ line.product.name }}
                      </a>
                      <button
                        type="button"
                        class="drawer__remove"
                        [attr.aria-label]="i18n.t('cart.removeItem', { name: line.product.name })"
                        (click)="cart.removeItem(line.product.id)"
                      >
                        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                          <path d="M3.5 3.5L12.5 12.5M12.5 3.5L3.5 12.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" />
                        </svg>
                      </button>
                    </div>
                    <div class="drawer__unit">
                      <app-price [amount]="line.product.price" />
                    </div>
                    <div class="drawer__controls">
                      <app-stepper
                        [value]="line.quantity"
                        [max]="line.product.stock"
                        [compact]="true"
                        (valueChange)="cart.setQuantity(line.product.id, $event)"
                      />
                      <span class="drawer__line-total">
                        <app-price [amount]="line.lineTotal" />
                      </span>
                    </div>
                  </div>
                </li>
              }
            </ul>
          }
        </div>

        @if (cart.lines().length > 0) {
          <div class="drawer__footer">
            <div class="drawer__subtotal-row">
              <span>{{ i18n.t('cart.subtotal') }}</span>
              <span class="drawer__subtotal-value">
                <app-price [amount]="cart.subtotal()" />
              </span>
            </div>
            <p class="drawer__note">{{ i18n.t('cart.deliveryNote') }}</p>
            <div class="drawer__actions">
              <a class="btn btn-primary btn-full" routerLink="/checkout" (click)="cart.closeDrawer()">
                {{ i18n.t('cart.proceedCheckout') }}
              </a>
              <a class="btn btn-secondary btn-full" routerLink="/cart" (click)="cart.closeDrawer()">
                {{ i18n.t('cart.viewCart') }}
              </a>
            </div>
          </div>
        }
      </aside>
    }
  `,
  styles: `
    .drawer-backdrop {
      position: fixed;
      inset: 0;
      z-index: 70;
      background-color: var(--overlay);
      animation: fadeIn var(--motion-drawer) forwards;
    }

    .drawer {
      position: fixed;
      inset-block: 0;
      inset-inline-start: 0;
      z-index: 80;
      inline-size: min(420px, 100vw);
      background-color: var(--bg);
      border-inline-end: 1px solid var(--hairline-strong);
      display: flex;
      flex-direction: column;
      box-shadow: var(--shadow-card);
      animation: drawerSlide var(--motion-drawer) forwards;
    }

    .drawer__header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding-block: 18px;
      padding-inline: 20px;
      border-block-end: 1px solid var(--hairline);
    }

    .drawer__title {
      font-size: 1.125rem;
      display: flex;
      align-items: center;
      gap: 6px;
    }

    .drawer__count {
      color: var(--text-muted);
      font-family: var(--font-body);
      font-weight: 500;
      font-size: 0.9375rem;
    }

    .drawer__close {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      inline-size: 40px;
      block-size: 40px;
      border: 1px solid var(--hairline);
      border-radius: var(--radius-xs);
      background: var(--surface);
      color: var(--text);
    }

    .drawer__close:hover {
      border-color: var(--text);
    }

    .drawer__body {
      flex: 1;
      overflow-y: auto;
      padding: 20px;
      display: flex;
      flex-direction: column;
      gap: 16px;
    }

    .drawer__empty {
      margin-block: auto;
      display: flex;
      flex-direction: column;
      align-items: center;
      text-align: center;
      gap: 12px;
      padding-block: 32px;
    }

    .drawer__empty-title {
      font-weight: 600;
      font-size: 1.125rem;
    }

    .drawer__empty-text {
      color: var(--text-muted);
      font-size: 0.9375rem;
      margin-block-end: 8px;
    }

    .drawer__list {
      list-style: none;
      margin: 0;
      padding: 0;
      display: flex;
      flex-direction: column;
      gap: 16px;
    }

    .drawer__item {
      display: grid;
      grid-template-columns: 72px minmax(0, 1fr);
      gap: 14px;
      padding-block-end: 16px;
      border-block-end: 1px solid var(--hairline);
    }

    .drawer__thumb {
      display: block;
      aspect-ratio: 4 / 5;
      border-radius: var(--radius-xs);
      overflow: hidden;
      background-color: #141417;
      border: 1px solid var(--hairline);
    }

    .drawer__thumb img {
      inline-size: 100%;
      block-size: 100%;
      object-fit: cover;
    }

    .drawer__thumb-empty {
      display: block;
      inline-size: 100%;
      block-size: 100%;
      background-color: var(--surface);
    }

    .drawer__info {
      display: flex;
      flex-direction: column;
      gap: 6px;
      min-inline-size: 0;
    }

    .drawer__info-top {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 8px;
    }

    .drawer__name {
      font-weight: 600;
      font-size: 0.9375rem;
      line-height: 1.3;
    }

    .drawer__remove {
      border: 0;
      background: transparent;
      color: var(--text-muted);
      padding: 2px;
      display: inline-flex;
      border-radius: var(--radius-xs);
      flex-shrink: 0;
    }

    .drawer__remove:hover {
      color: var(--danger);
    }

    .drawer__unit {
      font-size: 0.8125rem;
      color: var(--text-muted);
    }

    .drawer__controls {
      margin-block-start: auto;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
    }

    .drawer__line-total {
      font-weight: 700;
      font-size: 0.9375rem;
    }

    .drawer__footer {
      padding: 20px;
      border-block-start: 1px solid var(--hairline);
      background-color: var(--surface);
      display: flex;
      flex-direction: column;
      gap: 10px;
    }

    .drawer__subtotal-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      font-weight: 600;
    }

    .drawer__subtotal-value {
      font-size: 1.125rem;
      font-weight: 700;
    }

    .drawer__note {
      font-size: 0.8125rem;
      color: var(--text-muted);
    }

    .drawer__actions {
      display: flex;
      flex-direction: column;
      gap: 8px;
      margin-block-start: 4px;
    }

    @keyframes fadeIn {
      from { opacity: 0; }
      to { opacity: 1; }
    }

    @keyframes drawerSlide {
      from { transform: translateX(-100%); }
      to { transform: translateX(0); }
    }

    :host-context(html[dir='rtl']) .drawer {
      animation-name: drawerSlideRtl;
    }

    @keyframes drawerSlideRtl {
      from { transform: translateX(100%); }
      to { transform: translateX(0); }
    }
  `,
})
export class CartDrawerComponent {
  readonly cart = inject(CartService);
  readonly i18n = inject(I18nService);
  private readonly drawerPanel = viewChild<ElementRef<HTMLElement>>('drawerPanel');

  constructor() {
    effect(() => {
      const open = this.cart.drawerOpen();
      if (open) {
        document.body.style.overflow = 'hidden';
        setTimeout(() => {
          const panel = this.drawerPanel()?.nativeElement;
          const focusables = this.getFocusable(panel);
          if (focusables.length > 0) {
            focusables[0].focus();
          } else {
            panel?.focus();
          }
        }, 0);
      } else {
        document.body.style.overflow = '';
      }
    });
  }

  onKeydown(event: KeyboardEvent): void {
    if (!this.cart.drawerOpen()) {
      return;
    }
    if (event.key === 'Escape') {
      event.preventDefault();
      this.cart.closeDrawer();
      return;
    }
    if (event.key === 'Tab') {
      const panel = this.drawerPanel()?.nativeElement;
      const focusables = this.getFocusable(panel);
      if (focusables.length === 0) {
        event.preventDefault();
        return;
      }
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      const active = document.activeElement;
      if (event.shiftKey) {
        if (active === first || !panel?.contains(active)) {
          event.preventDefault();
          last.focus();
        }
      } else if (active === last || !panel?.contains(active)) {
        event.preventDefault();
        first.focus();
      }
    }
  }

  private getFocusable(container?: HTMLElement): HTMLElement[] {
    if (!container) {
      return [];
    }
    const selectors =
      'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
    return Array.from(container.querySelectorAll<HTMLElement>(selectors));
  }
}
