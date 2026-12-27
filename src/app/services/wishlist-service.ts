import { Injectable, computed, inject, signal } from '@angular/core';
import { I18nService } from './i18n-service';
import { ToastService } from './toast-service';

const WISHLIST_KEY = 'raff.wishlist.v1';

/** Saved products, kept in the browser so they survive a refresh. */
@Injectable({ providedIn: 'root' })
export class WishlistService {
  private readonly i18n = inject(I18nService);
  private readonly toast = inject(ToastService);

  private readonly _ids = signal<string[]>(this.read());

  readonly ids = this._ids.asReadonly();
  readonly count = computed(() => this._ids().length);

  has(id: string): boolean {
    return this._ids().includes(id);
  }

  /** Returns true when the product is now saved, false when it was taken off. */
  toggle(id: string): boolean {
    const current = this._ids();
    const exists = current.includes(id);
    const next = exists ? current.filter((item) => item !== id) : [...current, id];
    this.write(next);
    this.toast.show(
      this.i18n.t(exists ? 'toasts.removedFromWishlist' : 'toasts.addedToWishlist'),
    );
    return !exists;
  }

  remove(id: string): void {
    const current = this._ids();
    if (!current.includes(id)) {
      return;
    }
    this.write(current.filter((item) => item !== id));
    this.toast.show(this.i18n.t('toasts.removedFromWishlist'));
  }

  clear(): void {
    if (this._ids().length === 0) {
      return;
    }
    this.write([]);
    this.toast.show(this.i18n.t('toasts.wishlistCleared'));
  }

  private write(ids: string[]): void {
    this._ids.set(ids);
    try {
      localStorage.setItem(WISHLIST_KEY, JSON.stringify(ids));
    } catch {
      // Storage may be unavailable in restricted contexts
    }
  }

  private read(): string[] {
    try {
      const raw = localStorage.getItem(WISHLIST_KEY);
      const parsed = raw ? (JSON.parse(raw) as string[]) : [];
      return Array.isArray(parsed) ? parsed.filter((id) => typeof id === 'string') : [];
    } catch {
      return [];
    }
  }
}
