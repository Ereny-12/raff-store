import { Injectable, computed, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { PRODUCT_REPOSITORY } from './product-repository';
import { CartEntry } from '../models/iorder';
import { IProduct } from '../models/iproduct';
import { I18nService } from './i18n-service';
import { ToastService } from './toast-service';

const CART_STORAGE_KEY = 'midan.cart.v1';

export interface ResolvedCartLine {
  product: IProduct;
  quantity: number;
  lineTotal: number;
}

@Injectable({ providedIn: 'root' })
export class CartService {
  private readonly productRepo = inject(PRODUCT_REPOSITORY);
  private readonly i18n = inject(I18nService);
  private readonly toast = inject(ToastService);

  private readonly entriesSignal = signal<CartEntry[]>(this.readFromStorage());
  private readonly catalogMapSignal = signal<Map<string, IProduct>>(new Map());

  readonly drawerOpen = signal<boolean>(false);
  readonly clampedNotice = signal<boolean>(false);
  readonly isHydrating = signal<boolean>(false);

  private lastDrawerTrigger: HTMLElement | null = null;

  readonly lines = computed<ResolvedCartLine[]>(() => {
    const map = this.catalogMapSignal();
    const resolved: ResolvedCartLine[] = [];
    for (const entry of this.entriesSignal()) {
      const product = map.get(entry.productId);
      if (product) {
        resolved.push({
          product,
          quantity: entry.quantity,
          lineTotal: product.price * entry.quantity,
        });
      }
    }
    return resolved;
  });

  readonly itemCount = computed<number>(() =>
    this.entriesSignal().reduce((total, entry) => total + entry.quantity, 0),
  );

  readonly subtotal = computed<number>(() =>
    this.lines().reduce((total, line) => total + line.lineTotal, 0),
  );

  readonly isEmpty = computed<boolean>(() => this.entriesSignal().length === 0);

  /**
   * Reconciles persisted cart entries against the live catalogue: drops deleted
   * or unknown products and clamps quantities to current stock.
   */
  async reconcileWithCatalog(): Promise<void> {
    if (this.isHydrating()) {
      return;
    }
    this.isHydrating.set(true);
    try {
      const result = await firstValueFrom(this.productRepo.list({ limit: 100 }));
      this.syncCatalogProducts(result.products);
    } catch {
      // Keep stored entries intact if catalogue is temporarily unreachable
    } finally {
      this.isHydrating.set(false);
    }
  }

  syncCatalogProducts(products: readonly IProduct[]): void {
    const nextMap = new Map(this.catalogMapSignal());
    for (const product of products) {
      nextMap.set(product.id, product);
    }
    this.catalogMapSignal.set(nextMap);

    let changed = false;
    let clamped = false;
    const nextEntries: CartEntry[] = [];

    for (const entry of this.entriesSignal()) {
      const product = nextMap.get(entry.productId);
      if (!product) {
        changed = true;
        continue;
      }
      if (product.stock === 0) {
        changed = true;
        clamped = true;
        continue;
      }
      const maxQty = product.stock ?? Infinity;
      const clampedQty = Math.min(Math.max(1, entry.quantity), maxQty);
      if (clampedQty !== entry.quantity) {
        changed = true;
        clamped = true;
      }
      nextEntries.push({
        productId: product.id,
        slug: product.slug,
        quantity: clampedQty,
      });
    }

    if (changed) {
      this.entriesSignal.set(nextEntries);
      this.persist(nextEntries);
    }
    if (clamped) {
      this.clampedNotice.set(true);
    }
  }

  addItem(product: IProduct, quantity = 1, openCartDrawer = false): boolean {
    if (product.stock === 0 || quantity < 1) {
      this.toast.show(this.i18n.t('product.outOfStock'), 'error');
      return false;
    }

    this.registerProduct(product);

    const entries = [...this.entriesSignal()];
    const existingIndex = entries.findIndex((e) => e.productId === product.id);
    const maxQty = product.stock ?? Number.POSITIVE_INFINITY;
    const currentQty = existingIndex >= 0 ? entries[existingIndex].quantity : 0;
    const desiredQty = currentQty + quantity;
    const finalQty = Math.min(desiredQty, maxQty);

    if (finalQty === currentQty && currentQty >= maxQty) {
      this.toast.show(this.i18n.t('toasts.stockLimit', { name: product.name }), 'error');
      return false;
    }

    if (existingIndex >= 0) {
      entries[existingIndex] = { ...entries[existingIndex], quantity: finalQty };
    } else {
      entries.push({
        productId: product.id,
        slug: product.slug,
        quantity: finalQty,
      });
    }

    this.entriesSignal.set(entries);
    this.persist(entries);
    this.clampedNotice.set(false);
    this.toast.show(this.i18n.t('toasts.addedToCart', { name: product.name }), 'success');

    if (openCartDrawer) {
      this.openDrawer();
    }
    return true;
  }

  setQuantity(productId: string, quantity: number): void {
    const product = this.catalogMapSignal().get(productId);
    if (quantity <= 0) {
      this.removeItem(productId);
      return;
    }
    const maxQty = product?.stock ?? Number.POSITIVE_INFINITY;
    const safeQty = Math.min(Math.floor(quantity), maxQty);
    if (safeQty <= 0) {
      this.removeItem(productId);
      return;
    }

    const updated = this.entriesSignal().map((entry) =>
      entry.productId === productId ? { ...entry, quantity: safeQty } : entry,
    );
    this.entriesSignal.set(updated);
    this.persist(updated);
    this.clampedNotice.set(false);
  }

  removeItem(productId: string): void {
    const before = this.entriesSignal();
    const updated = before.filter((entry) => entry.productId !== productId);
    if (updated.length === before.length) {
      return;
    }
    this.entriesSignal.set(updated);
    this.persist(updated);
    this.toast.show(this.i18n.t('toasts.removedFromCart'));
  }

  clear(): void {
    this.entriesSignal.set([]);
    this.clampedNotice.set(false);
    this.persist([]);
  }

  dismissClampedNotice(): void {
    this.clampedNotice.set(false);
  }

  openDrawer(trigger?: HTMLElement | null): void {
    if (trigger) {
      this.lastDrawerTrigger = trigger;
    } else if (document.activeElement instanceof HTMLElement) {
      this.lastDrawerTrigger = document.activeElement;
    }
    this.drawerOpen.set(true);
  }

  closeDrawer(): void {
    this.drawerOpen.set(false);
    const trigger = this.lastDrawerTrigger;
    this.lastDrawerTrigger = null;
    if (trigger && trigger.isConnected) {
      setTimeout(() => trigger.focus(), 0);
    }
  }

  registerProduct(product: IProduct): void {
    const nextMap = new Map(this.catalogMapSignal());
    nextMap.set(product.id, product);
    this.catalogMapSignal.set(nextMap);
  }

  quantityInCart(productId: string): number {
    return this.entriesSignal().find((e) => e.productId === productId)?.quantity ?? 0;
  }

  private readFromStorage(): CartEntry[] {
    try {
      const raw = localStorage.getItem(CART_STORAGE_KEY);
      if (!raw) {
        return [];
      }
      const parsed: unknown = JSON.parse(raw);
      if (!Array.isArray(parsed)) {
        return [];
      }
      const valid: CartEntry[] = [];
      for (const item of parsed) {
        if (
          typeof item === 'object' &&
          item !== null &&
          typeof (item as CartEntry).productId === 'string' &&
          typeof (item as CartEntry).slug === 'string' &&
          typeof (item as CartEntry).quantity === 'number' &&
          Number.isFinite((item as CartEntry).quantity) &&
          (item as CartEntry).quantity >= 1
        ) {
          valid.push({
            productId: (item as CartEntry).productId,
            slug: (item as CartEntry).slug,
            quantity: Math.floor((item as CartEntry).quantity),
          });
        }
      }
      return valid;
    } catch {
      return [];
    }
  }

  private persist(entries: readonly CartEntry[]): void {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(entries));
    } catch {
      // Storage may be full or disabled
    }
  }
}
