import { Component, inject } from '@angular/core';
import { ToastService } from '../../../services/toast-service';
import { I18nService } from '../../../services/i18n-service';

@Component({
  selector: 'app-toast-container',
  standalone: true,
  template: `
    <div class="toast-stack" role="region" aria-live="polite" aria-atomic="false">
      @for (toast of toastService.toasts(); track toast.id) {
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
      inset-block-end: 20px;
      inset-inline-end: 20px;
      z-index: 90;
      display: flex;
      flex-direction: column;
      gap: 8px;
      max-inline-size: min(360px, calc(100vw - 32px));
      pointer-events: none;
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
  `,
})
export class ToastContainerComponent {
  readonly toastService = inject(ToastService);
  readonly i18n = inject(I18nService);
}
