import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Title } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { ORDER_REPOSITORY } from '../../../services/order-repository';
import { I18nService } from '../../../services/i18n-service';
import { ToastService } from '../../../services/toast-service';
import { CartService } from '../../../services/cart-service';
import { ErrorMapperService } from '../../../services/error-mapper-service';
import { IOrder, OrderSubmission } from '../../../models/iorder';
import { PriceComponent } from '../../../components/global/price/price';

const EGYPT_PHONE_REGEX = /^01[0125][0-9]{8}$/;

@Component({
  selector: 'app-checkout-page',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, PriceComponent],
  template: `
    <div class="container checkout-page">
      @if (confirmedOrder(); as order) {
        <section class="confirmation-card">
          <div class="confirmation-mark" aria-hidden="true">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
              <path d="M5 12.5L9.5 17L19 7.5" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" />
            </svg>
          </div>
          <h1 class="confirmation-title">{{ i18n.t('checkout.successTitle') }}</h1>
          <p class="confirmation-body">{{ i18n.t('checkout.successBody') }}</p>

          <dl class="confirmation-details">
            <div class="confirm-row">
              <dt>{{ i18n.t('checkout.orderIdLabel') }}</dt>
              <dd class="mono" dir="ltr">{{ order._id }}</dd>
            </div>
            <div class="confirm-row">
              <dt>{{ i18n.t('checkout.orderStatusLabel') }}</dt>
              <dd>{{ statusLabel(order.status) }}</dd>
            </div>
            <div class="confirm-row">
              <dt>{{ i18n.t('checkout.orderSubtotalLabel') }}</dt>
              <dd class="confirm-subtotal"><app-price [amount]="order.subtotal" /></dd>
            </div>
          </dl>

          <div class="confirmation-actions">
            <a class="btn btn-primary" routerLink="/shop">{{ i18n.t('controls.backToShop') }}</a>
            <a class="btn btn-secondary" routerLink="/">{{ i18n.t('controls.backHome') }}</a>
          </div>
        </section>
      } @else if (cart.lines().length === 0) {
        <div class="state-panel">
          <h1 class="state-panel__title">{{ i18n.t('checkout.emptyTitle') }}</h1>
          <p class="state-panel__text">{{ i18n.t('checkout.emptyBody') }}</p>
          <a class="btn btn-primary" routerLink="/shop">{{ i18n.t('controls.backToShop') }}</a>
        </div>
      } @else {
        <header class="checkout-header">
          <h1 class="checkout-title">{{ i18n.t('checkout.title') }}</h1>
        </header>

        <div class="checkout-layout">
          <form class="checkout-form" [formGroup]="form" (ngSubmit)="submit()" novalidate>
            @if (submitErrorMessage()) {
              <div class="alert-banner" role="alert">{{ submitErrorMessage() }}</div>
            }

            <div class="field">
              <label class="field-label" for="checkout-fullName">
                {{ i18n.t('checkout.fullName') }} *
              </label>
              <input
                id="checkout-fullName"
                type="text"
                class="field-input"
                formControlName="fullName"
                [placeholder]="i18n.t('checkout.fullNamePlaceholder')"
                [attr.aria-invalid]="showError('fullName')"
                autocomplete="name"
              />
              @if (showError('fullName')) {
                <span class="field-error">
                  @if (form.controls.fullName.hasError('required')) {
                    {{ i18n.t('checkout.validation.fullNameRequired') }}
                  } @else if (form.controls.fullName.hasError('minlength')) {
                    {{ i18n.t('checkout.validation.fullNameMin') }}
                  }
                </span>
              }
            </div>

            <div class="field">
              <label class="field-label" for="checkout-phone">
                {{ i18n.t('checkout.phone') }} *
              </label>
              <input
                id="checkout-phone"
                type="tel"
                dir="ltr"
                class="field-input"
                formControlName="phone"
                [placeholder]="i18n.t('checkout.phonePlaceholder')"
                [attr.aria-invalid]="showError('phone')"
                autocomplete="tel"
              />
              @if (showError('phone')) {
                <span class="field-error">
                  @if (form.controls.phone.hasError('required')) {
                    {{ i18n.t('checkout.validation.phoneRequired') }}
                  } @else if (form.controls.phone.hasError('pattern')) {
                    {{ i18n.t('checkout.validation.phoneInvalid') }}
                  }
                </span>
              }
            </div>

            <div class="field">
              <label class="field-label" for="checkout-city">
                {{ i18n.t('checkout.city') }}
              </label>
              <input
                id="checkout-city"
                type="text"
                class="field-input"
                formControlName="city"
                [placeholder]="i18n.t('checkout.cityPlaceholder')"
                [attr.aria-invalid]="showError('city')"
                autocomplete="address-level2"
              />
              @if (showError('city')) {
                <span class="field-error">{{ i18n.t('checkout.validation.cityMax') }}</span>
              }
            </div>

            <div class="field">
              <label class="field-label" for="checkout-address">
                {{ i18n.t('checkout.address') }}
              </label>
              <input
                id="checkout-address"
                type="text"
                class="field-input"
                formControlName="address"
                [placeholder]="i18n.t('checkout.addressPlaceholder')"
                [attr.aria-invalid]="showError('address')"
                autocomplete="street-address"
              />
              @if (showError('address')) {
                <span class="field-error">{{ i18n.t('checkout.validation.addressMax') }}</span>
              }
            </div>

            <div class="field">
              <label class="field-label" for="checkout-notes">
                {{ i18n.t('checkout.notes') }}
              </label>
              <textarea
                id="checkout-notes"
                rows="3"
                class="field-textarea"
                formControlName="notes"
                [placeholder]="i18n.t('checkout.notesPlaceholder')"
                [attr.aria-invalid]="showError('notes')"
              ></textarea>
              @if (showError('notes')) {
                <span class="field-error">{{ i18n.t('checkout.validation.notesMax') }}</span>
              }
            </div>

            <button
              type="submit"
              class="btn btn-primary btn-full submit-btn"
              [disabled]="submitting()"
            >
              @if (submitting()) {
                {{ i18n.t('checkout.placingOrder') }}
              } @else {
                {{ i18n.t('checkout.placeOrder') }}
              }
            </button>
          </form>

          <aside class="summary-card">
            <h2 class="summary-title">{{ i18n.t('checkout.orderSummary') }}</h2>
            <ul class="summary-lines">
              @for (line of cart.lines(); track line.product.id) {
                <li class="summary-line">
                  <div class="summary-line__info">
                    <span class="summary-line__name">{{ line.product.name }}</span>
                    <span class="summary-line__qty">× {{ line.quantity }}</span>
                  </div>
                  <span class="summary-line__price">
                    <app-price [amount]="line.lineTotal" />
                  </span>
                </li>
              }
            </ul>
            <div class="summary-total-row">
              <span>{{ i18n.t('cart.subtotal') }}</span>
              <span class="summary-total-value">
                <app-price [amount]="cart.subtotal()" />
              </span>
            </div>
            <p class="summary-note">{{ i18n.t('checkout.serverTotalsNote') }}</p>
            <p class="summary-note">{{ i18n.t('cart.deliveryNote') }}</p>
          </aside>
        </div>
      }
    </div>
  `,
  styles: `
    .checkout-page {
      padding-block: 48px 96px;
    }

    @media (max-width: 767px) {
      .checkout-page {
        padding-block: 32px 56px;
      }
    }

    .checkout-header {
      margin-block-end: 32px;
    }

    .checkout-title {
      font-size: clamp(1.875rem, 4vw, 2.5rem);
      margin-block-end: 8px;
    }

    .checkout-subtitle {
      color: var(--text-muted);
    }

    .checkout-layout {
      display: grid;
      grid-template-columns: minmax(0, 1.2fr) minmax(0, 0.8fr);
      gap: 36px;
      align-items: start;
    }

    @media (max-width: 959px) {
      .checkout-layout {
        grid-template-columns: minmax(0, 1fr);
      }
    }

    .checkout-form {
      display: flex;
      flex-direction: column;
      gap: 18px;
      padding: 28px;
      background-color: var(--surface);
      border: 1px solid var(--hairline);
      border-radius: var(--radius-xs);
    }

    @media (max-width: 599px) {
      .checkout-form {
        padding: 20px;
      }
    }

    .submit-btn {
      margin-block-start: 6px;
      min-block-size: 48px;
    }

    .summary-card {
      position: sticky;
      inset-block-start: calc(var(--header-height) + 20px);
      padding: 24px;
      background-color: var(--surface);
      border: 1px solid var(--hairline);
      border-radius: var(--radius-xs);
      display: flex;
      flex-direction: column;
      gap: 12px;
    }

    .summary-title {
      font-size: 1.125rem;
      margin-block-end: 4px;
    }

    .summary-lines {
      list-style: none;
      margin: 0;
      padding: 0;
      display: flex;
      flex-direction: column;
      gap: 10px;
      border-block-start: 1px solid var(--hairline);
      padding-block-start: 12px;
    }

    .summary-line {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 12px;
      font-size: 0.9375rem;
    }

    .summary-line__info {
      display: flex;
      flex-direction: column;
      gap: 2px;
      min-inline-size: 0;
    }

    .summary-line__qty {
      font-size: 0.8125rem;
      color: var(--text-muted);
    }

    .summary-line__price {
      font-weight: 600;
      white-space: nowrap;
    }

    .summary-total-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding-block: 14px;
      border-block: 1px solid var(--hairline);
      font-weight: 600;
    }

    .summary-total-value {
      font-size: 1.25rem;
      font-weight: 700;
    }

    .summary-note {
      font-size: 0.8125rem;
      color: var(--text-muted);
    }

    .confirmation-card {
      max-inline-size: 560px;
      margin-inline: auto;
      padding: 40px 32px;
      background-color: var(--surface);
      border: 1px solid var(--hairline-strong);
      border-radius: var(--radius-xs);
      display: flex;
      flex-direction: column;
      align-items: center;
      text-align: center;
      gap: 16px;
    }

    .confirmation-mark {
      inline-size: 52px;
      block-size: 52px;
      border-radius: 50%;
      background-color: var(--accent);
      color: var(--on-accent);
      display: inline-flex;
      align-items: center;
      justify-content: center;
    }

    .confirmation-title {
      font-size: 1.75rem;
    }

    .confirmation-body {
      color: var(--text-muted);
      max-inline-size: 42ch;
    }

    .confirmation-details {
      inline-size: 100%;
      margin: 8px 0;
      border-block: 1px solid var(--hairline);
      padding-block: 16px;
      display: flex;
      flex-direction: column;
      gap: 12px;
    }

    .confirm-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      font-size: 0.9375rem;
    }

    .confirm-row dt {
      color: var(--text-muted);
    }

    .confirm-row dd {
      margin: 0;
      font-weight: 600;
    }

    .mono {
      font-family: monospace;
      font-size: 0.875rem;
    }

    .confirm-subtotal {
      font-size: 1.125rem;
      font-weight: 700;
    }

    .confirmation-actions {
      display: flex;
      flex-wrap: wrap;
      justify-content: center;
      gap: 12px;
      margin-block-start: 8px;
    }
  `,
})
export class CheckoutPageComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly orderRepo = inject(ORDER_REPOSITORY);
  private readonly errorMapper = inject(ErrorMapperService);
  private readonly title = inject(Title);
  private readonly toast = inject(ToastService);
  readonly cart = inject(CartService);
  readonly i18n = inject(I18nService);

  readonly submitting = signal(false);
  readonly submitErrorMessage = signal<string | null>(null);
  readonly confirmedOrder = signal<IOrder | null>(null);

  readonly form = this.fb.nonNullable.group({
    fullName: ['', [Validators.required, Validators.minLength(3)]],
    phone: ['', [Validators.required, Validators.pattern(EGYPT_PHONE_REGEX)]],
    city: ['', [Validators.maxLength(80)]],
    address: ['', [Validators.maxLength(200)]],
    notes: ['', [Validators.maxLength(300)]],
  });

  ngOnInit(): void {
    this.title.setTitle(`${this.i18n.t('checkout.title')} — ${this.i18n.t('brand.name')}`);
    void this.cart.reconcileWithCatalog();
  }

  showError(controlName: 'fullName' | 'phone' | 'city' | 'address' | 'notes'): boolean {
    const control = this.form.controls[controlName];
    return control.invalid && (control.dirty || control.touched);
  }

  statusLabel(status: IOrder['status']): string {
    switch (status) {
      case 'confirmed':
        return this.i18n.t('checkout.statusConfirmed');
      case 'cancelled':
        return this.i18n.t('checkout.statusCancelled');
      default:
        return this.i18n.t('checkout.statusPending');
    }
  }

  async submit(): Promise<void> {
    this.submitErrorMessage.set(null);
    this.form.markAllAsTouched();
    if (this.form.invalid || this.cart.lines().length === 0 || this.submitting()) {
      return;
    }

    const raw = this.form.getRawValue();
    const payload: OrderSubmission = {
      items: this.cart.lines().map((line) => ({
        product: line.product.id,
        quantity: line.quantity,
      })),
      customer: {
        fullName: raw.fullName.trim(),
        phone: raw.phone.trim(),
        ...(raw.city.trim() ? { city: raw.city.trim() } : {}),
        ...(raw.address.trim() ? { address: raw.address.trim() } : {}),
        ...(raw.notes.trim() ? { notes: raw.notes.trim() } : {}),
      },
    };

    this.submitting.set(true);
    try {
      const order = await firstValueFrom(this.orderRepo.submit(payload));
      this.confirmedOrder.set(order);
      this.cart.clear();
      this.toast.show(this.i18n.t('checkout.orderPlaced'));
    } catch (err) {
      const knownProducts = this.cart.lines().map((l) => l.product);
      const mapped = this.errorMapper.map(err, knownProducts);
      if (mapped.statusCode === 409 && mapped.conflictProductName) {
        this.submitErrorMessage.set(
          this.i18n.t(mapped.i18nKey, { name: mapped.conflictProductName }),
        );
      } else {
        this.submitErrorMessage.set(this.i18n.t(mapped.i18nKey));
      }
    } finally {
      this.submitting.set(false);
    }
  }
}
