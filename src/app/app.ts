import { Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { I18nService } from './services/i18n-service';
import { ThemeService } from './services/theme-service';
import { CartService } from './services/cart-service';
import { AuthService } from './services/auth-service';
import { WishlistService } from './services/wishlist-service';
import { CartDrawerComponent } from './components/global/cart-drawer/cart-drawer';
import { ToastContainerComponent } from './components/global/toast/toast';
import { BrandMarkComponent } from './components/global/brand-mark/brand-mark';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    CartDrawerComponent,
    ToastContainerComponent,
    BrandMarkComponent,
  ],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App implements OnInit {
  readonly i18n = inject(I18nService);
  readonly theme = inject(ThemeService);
  readonly cart = inject(CartService);
  readonly auth = inject(AuthService);
  readonly wishlist = inject(WishlistService);

  readonly mobileMenuOpen = signal(false);

  /** The admin area brings its own frame, so the shop header and footer step aside. */
  readonly adminLayout = signal(inject(Router).url.startsWith('/admin'));

  constructor() {
    inject(Router)
      .events.pipe(
        filter((event): event is NavigationEnd => event instanceof NavigationEnd),
        takeUntilDestroyed(inject(DestroyRef)),
      )
      .subscribe((event) => this.adminLayout.set(event.urlAfterRedirects.startsWith('/admin')));
  }

  ngOnInit(): void {
    void this.cart.reconcileWithCatalog();
    void this.auth.restore();
  }

  toggleMobileMenu(): void {
    this.mobileMenuOpen.update((v) => !v);
  }

  closeMobileMenu(): void {
    this.mobileMenuOpen.set(false);
  }

  openCart(event: Event): void {
    const trigger = event.currentTarget instanceof HTMLElement ? event.currentTarget : null;
    this.cart.openDrawer(trigger);
  }
}
