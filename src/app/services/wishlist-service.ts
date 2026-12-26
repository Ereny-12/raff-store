import { Injectable, computed, signal } from '@angular/core';

const WISHLIST_KEY = 'raff.wishlist.v1';

/** Saved products, kept in the browser so they survive a refresh. */
@Injectable({ providedIn: 'root' })
export class WishlistService {
  private readonly _ids = signal<string[]>(this.read());

  readonly ids = this._ids.asReadonly();
  readonly count = computed(() => this._ids().length);

  has(id: string): boolean {
    return this._ids().includes(id);
  }

  toggle(id: string): boolean {
    const current = this._ids();
    const exists = current.includes(id);
    const next = exists ? current.filter((item) => item !== id) : [...current, id];
    this.write(next);
    return !exists;
  }

  remove(id: string): void {
    this.write(this._ids().filter((item) => item !== id));
  }

  clear(): void {
    this.write([]);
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
