import { Component, inject } from '@angular/core';
import { ToastService } from '../../../services/toast-service';
import { I18nService } from '../../../services/i18n-service';

@Component({
  selector: 'app-toast-container',
  standalone: true,
  template: `
    <!-- Success confirmations sit at the top of the screen, in green. -->
    <div
      class="toast-stack toast-stack--success"
      role="region"
      [attr.aria-label]="i18n.t('toasts.successRegion')"
      aria-live="polite"
      aria-atomic="false"
    >
      @for (toast of toastService.successToasts(); track toast.id) {
        <div class="toast toast--success" role="status">
          <span class="toast__icon" aria-hidden="true">
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <path
                d="M3.5 8.5L6.5 11.5L12.5 4.5"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
            </svg>
          </span>
          <span class="toast__msg">{{ toast.message }}</span>
          <button
            type="button"
            class="toast__close"
            [attr.aria-label]="i18n.t('controls.close')"
            (click)="toastService.dismiss(toast.id)"
          >
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
              <path d="M3 3L11 11M11 3L3 11" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" />
            </svg>
          </button>
        </div>
      }
    </div>

    <!-- Errors keep their existing place and look. -->
    <div class="toast-stack toast-stack--error" role="region" aria-live="polite" aria-atomic="false">
      @for (toast of toastService.errorToasts(); track toast.id) {
        <div class="toast" [class.toast--error]="toast.tone === 'error'" role="status">
          <span class="toast__dot" aria-hidden="true"></span>
          <span class="toast__msg">{{ toast.message }}</span>
          <button
            type="button"
            class="toast__close"
            [attr.aria-label]="i18n.t('controls.close')"
            (click)="toastService.dismiss(toast.id)"
          >
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
              <path d="M3 3L11 11M11 3L3 11" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" />
            </svg>
          </button>
        </div>
      }
    </div>
  `,
  styles: `
    .toast-stack {
      position: fixed;
      z-index: 90;
      display: flex;
      flex-direction: column;
      gap: 8px;
      pointer-events: none;
    }

    .toast-stack--success {
      inset-block-start: calc(var(--header-height) + 14px);
      inset-inline: 0;
      align-items: center;
      padding-inline: 16px;
      z-index: 95;
    }

    .toast-stack--error {
      inset-block-end: 20px;
      inset-inline-end: 20px;
      max-inline-size: min(360px, calc(100vw - 32px));
    }

    .toast {
      pointer-events: auto;
      display: flex;
      align-items: center;
      gap: 10px;
      padding-block: 12px;
      padding-inline: 14px;
      border-radius: var(--radius-xs);
      border: 1px solid var(--hairline-strong);
      background-color: var(--surface-elevated);
      color: var(--text);
      box-shadow: var(--shadow-card);
      font-size: 0.875rem;
      line-height: 1.4;
      animation: toastIn var(--motion-fast) forwards;
    }

    .toast--success {
      max-inline-size: min(520px, calc(100vw - 32px));
      background-color: #15803d;
      border-color: rgba(255, 255, 255, 0.24);
      color: #ffffff;
      box-shadow: 0 12px 28px rgba(0, 0, 0, 0.32);
      animation-name: toastInTop;
    }

    .toast__icon {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      inline-size: 20px;
      block-size: 20px;
      border-radius: 50%;
      background-color: rgba(255, 255, 255, 0.2);
      color: #ffffff;
      flex-shrink: 0;
    }

    .toast--success .toast__close {
      color: rgba(255, 255, 255, 0.82);
    }

    .toast--success .toast__close:hover {
      color: #ffffff;
    }

    .toast__dot {
      inline-size: 8px;
      block-size: 8px;
      border-radius: 50%;
      flex-shrink: 0;
      background-color: var(--accent);
    }

    .toast--error .toast__dot {
      background-color: var(--danger);
    }

    .toast--error {
      border-color: var(--danger-border);
    }

    .toast__msg {
      flex: 1;
    }

    .toast__close {
      border: 0;
      background: transparent;
      color: var(--text-muted);
      padding: 4px;
      display: inline-flex;
      border-radius: var(--radius-xs);
    }

    .toast__close:hover {
      color: var(--text);
    }

    @keyframes toastIn {
      from {
        opacity: 0;
        transform: translateY(8px);
      }
      to {
        opacity: 1;
        transform: translateY(0);
      }
    }

    @keyframes toastInTop {
      from {
        opacity: 0;
        transform: translateY(-8px);
      }
      to {
        opacity: 1;
        transform: translateY(0);
      }
    }
  `,
})
export class ToastContainerComponent {
  readonly toastService = inject(ToastService);
  readonly i18n = inject(I18nService);
}
