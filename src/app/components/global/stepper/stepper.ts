import { Component, computed, inject, input, output } from '@angular/core';
import { I18nService } from '../../../services/i18n-service';

@Component({
  selector: 'app-stepper',
  standalone: true,
  template: `
    <div class="stepper" [class.stepper--compact]="compact()">
      <button
        type="button"
        class="stepper__btn"
        [disabled]="disabled() || value() <= min()"
        [attr.aria-label]="i18n.t('product.decreaseQty')"
        (click)="decrement()"
      >
        <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
          <path d="M2.5 7H11.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" />
        </svg>
      </button>
      <span class="stepper__value" aria-live="polite">{{ value() }}</span>
      <button
        type="button"
        class="stepper__btn"
        [disabled]="disabled() || value() >= effectiveMax()"
        [attr.aria-label]="i18n.t('product.increaseQty')"
        (click)="increment()"
      >
        <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
          <path d="M7 2.5V11.5M2.5 7H11.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" />
        </svg>
      </button>
    </div>
  `,
  styles: `
    .stepper {
      display: inline-flex;
      align-items: center;
      border: 1px solid var(--hairline-strong);
      border-radius: var(--radius-xs);
      background-color: var(--surface);
      overflow: hidden;
    }

    .stepper__btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      inline-size: 40px;
      block-size: 40px;
      border: 0;
      background: transparent;
      color: var(--text);
      transition: background-color var(--motion-fast);
    }

    .stepper__btn:hover:not(:disabled) {
      background-color: var(--surface-hover);
    }

    .stepper__btn:disabled {
      opacity: 0.35;
      cursor: not-allowed;
    }

    .stepper__value {
      min-inline-size: 36px;
      text-align: center;
      font-weight: 600;
      font-size: 0.9375rem;
      font-variant-numeric: tabular-nums;
      border-inline: 1px solid var(--hairline);
      line-height: 40px;
    }

    .stepper--compact .stepper__btn {
      inline-size: 32px;
      block-size: 32px;
    }

    .stepper--compact .stepper__value {
      min-inline-size: 30px;
      line-height: 32px;
      font-size: 0.875rem;
    }
  `,
})
export class StepperComponent {
  readonly i18n = inject(I18nService);
  readonly value = input.required<number>();
  readonly min = input<number>(1);
  readonly max = input<number | null>(null);
  readonly disabled = input<boolean>(false);
  readonly compact = input<boolean>(false);
  readonly valueChange = output<number>();

  readonly effectiveMax = computed(() => this.max() ?? Number.POSITIVE_INFINITY);

  decrement(): void {
    const next = Math.max(this.min(), this.value() - 1);
    if (next !== this.value()) {
      this.valueChange.emit(next);
    }
  }

  increment(): void {
    const next = Math.min(this.effectiveMax(), this.value() + 1);
    if (next !== this.value()) {
      this.valueChange.emit(next);
    }
  }
}
