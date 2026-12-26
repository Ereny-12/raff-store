import { Component, OnInit, inject } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { BrandMarkComponent } from '../../../components/global/brand-mark/brand-mark';
import { AdminAuthService } from '../../../services/admin-auth-service';
import { I18nService } from '../../../services/i18n-service';
import { ThemeService } from '../../../services/theme-service';

/**
 * The frame around every admin page: side navigation, the top bar with the
 * language, theme and sign out controls, and the page itself inside.
 */
@Component({
  selector: 'app-admin-shell',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, BrandMarkComponent],
  template: `
    <div class="shell">
      <aside class="shell__side">
        <a class="shell__brand" routerLink="/admin">
          <app-brand-mark [size]="18" />
          <span>{{ i18n.t('brand.name') }}</span>
          <span class="shell__badge">{{ i18n.t('admin.badge') }}</span>
        </a>

        <nav class="shell__nav" [attr.aria-label]="i18n.t('admin.badge')">
          <a
            routerLink="/admin"
            [routerLinkActiveOptions]="{ exact: true }"
            routerLinkActive="shell__link--active"
            class="shell__link"
          >
            <span class="shell__dot"></span>
            {{ i18n.t('admin.nav.dashboard') }}
          </a>
          <a routerLink="/admin/products" routerLinkActive="shell__link--active" class="shell__link">
            <span class="shell__dot"></span>
            {{ i18n.t('admin.nav.products') }}
          </a>
          <a routerLink="/admin/orders" routerLinkActive="shell__link--active" class="shell__link">
            <span class="shell__dot"></span>
            {{ i18n.t('admin.nav.orders') }}
          </a>
          <a
            routerLink="/admin/activity-log"
            routerLinkActive="shell__link--active"
            class="shell__link"
          >
            <span class="shell__dot"></span>
            {{ i18n.t('admin.nav.activity') }}
          </a>
        </nav>

        <a class="shell__store" routerLink="/">{{ i18n.t('admin.backToStore') }} ↗</a>
      </aside>

      <div class="shell__body">
        <header class="shell__top">
          <div class="shell__who">
            <span class="shell__who-label">{{ i18n.t('admin.signedInAs') }}</span>
            <strong>{{ auth.admin()?.name }}</strong>
            <span class="shell__who-mail" dir="ltr">{{ auth.admin()?.email }}</span>
          </div>

          <div class="shell__actions">
            <button type="button" class="shell__btn" (click)="i18n.toggleLanguage()">
              {{ i18n.t('controls.languageLabel') }}
            </button>
            <button type="button" class="shell__btn" (click)="theme.toggleTheme()">
              {{ theme.isDark() ? i18n.t('admin.lightMode') : i18n.t('admin.darkMode') }}
            </button>
            <button type="button" class="shell__btn shell__btn--danger" (click)="auth.logout()">
              {{ i18n.t('admin.logout') }}
            </button>
          </div>
        </header>

        <main class="shell__main">
          <router-outlet />
        </main>
      </div>
    </div>
  `,
  styles: `
    .shell {
      display: grid;
      grid-template-columns: 250px minmax(0, 1fr);
      min-block-size: 100dvh;
      background-color: var(--bg);
      color: var(--text);
    }

    .shell__side {
      position: sticky;
      inset-block-start: 0;
      block-size: 100dvh;
      display: flex;
      flex-direction: column;
      gap: 28px;
      padding: 22px 16px;
      border-inline-end: 1px solid var(--hairline);
      background-color: var(--surface);
    }

    .shell__brand {
      display: inline-flex;
      align-items: center;
      gap: 10px;
      font-family: var(--font-heading);
      font-weight: 700;
      letter-spacing: 0.04em;
    }

    .shell__badge {
      padding: 2px 8px;
      border: 1px solid var(--accent);
      border-radius: var(--radius-pill);
      color: var(--accent);
      font-family: var(--font-body);
      font-size: 0.625rem;
      font-weight: 700;
      letter-spacing: 0.08em;
      text-transform: uppercase;
    }

    .shell__nav {
      display: flex;
      flex-direction: column;
      gap: 4px;
    }

    .shell__link {
      display: flex;
      align-items: center;
      gap: 10px;
      padding-block: 10px;
      padding-inline: 12px;
      border-radius: var(--radius-xs);
      color: var(--text-muted);
      font-size: 0.9375rem;
      font-weight: 500;
      transition: background-color var(--motion-fast), color var(--motion-fast);
    }

    .shell__link:hover {
      background-color: var(--surface-hover);
      color: var(--text);
    }

    .shell__link--active {
      background-color: var(--surface-elevated);
      color: var(--text);
      font-weight: 600;
    }

    .shell__dot {
      inline-size: 6px;
      block-size: 6px;
      border-radius: 1px;
      background-color: var(--hairline-strong);
    }

    .shell__link--active .shell__dot {
      background-color: var(--accent);
    }

    .shell__store {
      margin-block-start: auto;
      font-size: 0.8125rem;
      color: var(--text-muted);
      border-block-end: 1px solid var(--hairline-strong);
      align-self: flex-start;
      padding-block-end: 2px;
    }

    .shell__store:hover {
      color: var(--text);
    }

    .shell__body {
      display: flex;
      flex-direction: column;
      min-inline-size: 0;
    }

    .shell__top {
      position: sticky;
      inset-block-start: 0;
      z-index: 10;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding: 14px 28px;
      border-block-end: 1px solid var(--hairline);
      background-color: var(--bg);
    }

    .shell__who {
      display: flex;
      align-items: baseline;
      gap: 8px;
      font-size: 0.875rem;
      min-inline-size: 0;
    }

    .shell__who-label {
      color: var(--text-muted);
    }

    .shell__who-mail {
      color: var(--text-muted);
      font-size: 0.75rem;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .shell__actions {
      display: flex;
      gap: 8px;
    }

    .shell__btn {
      min-block-size: 36px;
      padding-inline: 12px;
      border: 1px solid var(--hairline-strong);
      border-radius: var(--radius-xs);
      background-color: var(--surface);
      color: var(--text);
      font-size: 0.8125rem;
      font-weight: 600;
    }

    .shell__btn:hover {
      background-color: var(--surface-hover);
    }

    .shell__btn--danger {
      color: var(--danger);
      border-color: var(--danger-border);
    }

    .shell__main {
      padding: 28px;
      min-inline-size: 0;
    }

    @media (max-width: 899px) {
      .shell {
        grid-template-columns: minmax(0, 1fr);
      }

      .shell__side {
        position: static;
        block-size: auto;
        border-inline-end: 0;
        border-block-end: 1px solid var(--hairline);
        gap: 16px;
      }

      .shell__nav {
        flex-direction: row;
        overflow-x: auto;
      }

      .shell__store {
        display: none;
      }

      .shell__top {
        padding: 12px 16px;
      }

      .shell__main {
        padding: 16px;
      }
    }
  `,
})
export class AdminShellComponent implements OnInit {
  readonly i18n = inject(I18nService);
  readonly theme = inject(ThemeService);
  readonly auth = inject(AdminAuthService);
  private readonly title = inject(Title);

  ngOnInit(): void {
    this.title.setTitle(`${this.i18n.t('admin.badge')} — ${this.i18n.t('brand.name')}`);
    void this.auth.restore();
  }
}
