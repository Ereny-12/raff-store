import { Injectable, computed, signal } from '@angular/core';

export interface ToastItem {
  id: number;
  message: string;
  tone: 'success' | 'error';
}

@Injectable({ providedIn: 'root' })
export class ToastService {
  private nextId = 1;
  readonly toasts = signal<ToastItem[]>([]);

  /** Success confirmations, shown at the top of the screen. */
  readonly successToasts = computed(() => this.toasts().filter((toast) => toast.tone === 'success'));

  /** Errors keep their own stack, so their place and look do not change. */
  readonly errorToasts = computed(() => this.toasts().filter((toast) => toast.tone === 'error'));

  show(message: string, tone: 'success' | 'error' = 'success', durationMs = 2600): void {
    const id = this.nextId++;
    this.toasts.update((items) => [...items.slice(-2), { id, message, tone }]);

    setTimeout(() => {
      this.dismiss(id);
    }, durationMs);
  }

  dismiss(id: number): void {
    this.toasts.update((items) => items.filter((t) => t.id !== id));
  }
}
