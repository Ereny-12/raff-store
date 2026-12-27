import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Title } from '@angular/platform-browser';
import { Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { AdminAuthService } from '../../../services/admin-auth-service';
import { I18nService } from '../../../services/i18n-service';
import { ThemeService } from '../../../services/theme-service';
import { BrandMarkComponent } from '../../../components/global/brand-mark/brand-mark';

@Component({
  selector: 'app-admin-login-page',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, BrandMarkComponent],
  template: `
    <div class="admin-login">
      <div class="admin-login__controls">
        <button type="button" class="admin-login__control" (click)="i18n.toggleLanguage()">
          {{ i18n.t('controls.languageLabel') }}
        </button>
        <button type="button" class="admin-login__control" (click)="theme.toggleTheme()">
          {{ theme.isDark() ? i18n.t('admin.lightMode') : i18n.t('admin.darkMode') }}
        </button>
      </div>

      <section class="admin-login__card">
        <div class="admin-login__brand">
          <app-brand-mark [size]="20" />
          <span>{{ i18n.t('brand.name') }}</span>
          <span class="admin-login__badge">{{ i18n.t('admin.badge') }}</span>
        </div>

        <header>
          <h1 class="admin-login__title">{{ i18n.t('admin.login.title') }}</h1>
          <p class="admin-login__subtitle">{{ i18n.t('admin.login.subtitle') }}</p>
        </header>

        <form class="admin-login__form" [formGroup]="form" (ngSubmit)="submit()">
          <label class="field">
            <span class="field-label">{{ i18n.t('admin.login.email') }}</span>
            <input
              class="field-input"
              type="email"
              formControlName="email"
              dir="ltr"
              autocomplete="username"
              placeholder="admin34@gmail.com"
            />
            @if (form.controls.email.touched && form.controls.email.invalid) {
              <span class="field-error">
                {{
                  form.controls.email.hasError('required')
                    ? i18n.t('auth.errors.emailRequired')
                    : i18n.t('auth.errors.emailInvalid')
                }}
              </span>
            }
          </label>

          <label class="field">
            <span class="field-label">{{ i18n.t('admin.login.password') }}</span>
            <input
              class="field-input"
              type="password"
              formControlName="password"
              dir="ltr"
              autocomplete="current-password"
            />
            @if (form.controls.password.touched && form.controls.password.invalid) {
              <span class="field-error">{{ i18n.t('auth.errors.passwordRequired') }}</span>
            }
          </label>

          @if (error()) {
            <p class="alert-banner">{{ error() }}</p>
          }

          <button class="btn btn-primary btn-full" type="submit" [disabled]="submitting()">
            {{ submitting() ? i18n.t('admin.login.working') : i18n.t('admin.login.cta') }}
          </button>
        </form>

        <a class="admin-login__back" routerLink="/">{{ i18n.t('admin.login.backToStore') }}</a>
      </section>
    </div>
  `,
  styles: `
    .admin-login {
      min-block-size: 100dvh;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 32px 20px;
      background-color: var(--bg);
    }

    .admin-login__controls {
      position: fixed;
      inset-block-start: 20px;
      inset-inline-end: 20px;
      display: flex;
      gap: 8px;
    }

    .admin-login__control {
      min-block-size: 36px;
      padding-inline: 12px;
      border: 1px solid var(--hairline-strong);
      border-radius: var(--radius-xs);
      background-color: var(--surface);
      color: var(--text);
      font-size: 0.8125rem;
      font-weight: 600;
    }

    .admin-login__control:hover {
      background-color: var(--surface-hover);
    }

    .admin-login__card {
      inline-size: 100%;
      max-inline-size: 420px;
      display: flex;
      flex-direction: column;
      gap: 22px;
      padding: 32px;
      border: 1px solid var(--hairline);
      border-radius: var(--radius-sm);
      background-color: var(--surface);
      box-shadow: var(--shadow-card);
    }

    .admin-login__brand {
      display: inline-flex;
      align-items: center;
      gap: 10px;
      font-family: var(--font-heading);
      font-weight: 700;
      letter-spacing: 0.04em;
    }

    .admin-login__badge {
      padding: 2px 8px;
      border: 1px solid var(--accent);
      border-radius: var(--radius-pill);
      color: var(--accent);
      font-family: var(--font-body);
      font-size: 0.6875rem;
      font-weight: 700;
      letter-spacing: 0.08em;
      text-transform: uppercase;
    }

    .admin-login__title {
      font-size: 1.625rem;
      margin-block-end: 8px;
    }

    .admin-login__subtitle {
      color: var(--text-muted);
      font-size: 0.9375rem;
    }

    .admin-login__form {
      display: flex;
      flex-direction: column;
      gap: 16px;
    }

    .admin-login__back {
      font-size: 0.875rem;
      color: var(--text-muted);
      align-self: flex-start;
      border-block-end: 1px solid var(--hairline-strong);
    }

    .admin-login__back:hover {
      color: var(--text);
    }

    @media (max-width: 599px) {
      .admin-login__card {
        padding: 22px;
      }
    }
  `,
})
export class AdminLoginPageComponent implements OnInit {
  readonly i18n = inject(I18nService);
  readonly theme = inject(ThemeService);
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AdminAuthService);
  private readonly router = inject(Router);
  private readonly title = inject(Title);

  readonly submitting = signal(false);
  readonly error = signal<string | null>(null);

  readonly form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required]],
  });

  ngOnInit(): void {
    this.title.setTitle(`${this.i18n.t('admin.login.title')} — ${this.i18n.t('brand.name')}`);
    if (this.auth.isLoggedIn()) {
      void this.router.navigateByUrl('/admin');
    }
  }

  async submit(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.error.set(this.i18n.t('admin.login.errors.missing'));
      return;
    }

    const { email, password } = this.form.getRawValue();
    this.submitting.set(true);
    this.error.set(null);

    try {
      await firstValueFrom(this.auth.login(email, password));
      await this.router.navigateByUrl('/admin');
    } catch (error) {
      this.error.set(this.mapError(error));
    } finally {
      this.submitting.set(false);
    }
  }

  private mapError(error: unknown): string {
    const status =
      typeof error === 'object' && error !== null && 'status' in error
        ? Number((error as { status: unknown }).status)
        : 0;

    switch (status) {
      case 0:
        return this.i18n.t('errors.network');
      case 401:
        return this.i18n.t('admin.login.errors.wrongCredentials');
      case 429:
        return this.i18n.t('errors.rateLimit');
      case 400:
        return this.i18n.t('admin.login.errors.missing');
      default:
        return this.i18n.t('errors.generic');
    }
  }
}
