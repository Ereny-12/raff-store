import { Component, OnInit, inject, signal } from '@angular/core';
import { AbstractControl, FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Title } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { I18nService } from '../../../services/i18n-service';
import { AuthService } from '../../../services/auth-service';

@Component({
  selector: 'app-forgot-password-page',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <div class="container auth-page">
      <section class="auth-card">
        <header class="auth-head">
          <h1 class="auth-title">{{ i18n.t('auth.forgot.title') }}</h1>
          <p class="auth-subtitle">{{ i18n.t('auth.forgot.subtitle') }}</p>
        </header>

        <form class="auth-form" [formGroup]="form" (ngSubmit)="submit()">
          <label class="field">
            <span class="field-label">{{ i18n.t('auth.email') }}</span>
            <input class="field-input" type="email" formControlName="email" dir="ltr" autocomplete="email" />
            @if (showError(form.controls.email)) {
              <span class="field-error">
                {{
                  form.controls.email.hasError('required')
                    ? i18n.t('auth.errors.emailRequired')
                    : i18n.t('auth.errors.emailInvalid')
                }}
              </span>
            }
          </label>

          @if (errorKey()) {
            <p class="alert-banner">{{ i18n.t(errorKey()!) }}</p>
          }
          @if (notice()) {
            <p class="auth-notice">{{ notice() }}</p>
          }

          <button class="btn btn-primary btn-full" type="submit" [disabled]="submitting()">
            {{ submitting() ? i18n.t('auth.working') : i18n.t('auth.forgot.cta') }}
          </button>
        </form>

        <a class="auth-back-home" routerLink="/login">{{ i18n.t('auth.forgot.backToLogin') }}</a>
      </section>
    </div>
  `,
  styles: `
    .auth-page {
      display: flex;
      justify-content: center;
      padding-block: 56px 96px;
    }

    .auth-card {
      inline-size: 100%;
      max-inline-size: 440px;
      padding: 32px;
      border: 1px solid var(--hairline);
      border-radius: var(--radius-sm);
      background-color: var(--surface);
      display: flex;
      flex-direction: column;
      gap: 22px;
    }

    .auth-title {
      font-size: 1.75rem;
      margin-block-end: 8px;
    }

    .auth-subtitle {
      color: var(--text-muted);
      font-size: 0.9375rem;
      line-height: 1.6;
    }

    .auth-form {
      display: flex;
      flex-direction: column;
      gap: 16px;
    }

    .auth-notice {
      font-size: 0.875rem;
      color: var(--accent);
      line-height: 1.6;
    }

    .auth-back-home {
      font-size: 0.875rem;
      color: var(--text-muted);
      border-block-end: 1px solid var(--hairline-strong);
      align-self: flex-start;
    }

    .auth-back-home:hover {
      color: var(--text);
    }

    @media (max-width: 599px) {
      .auth-card {
        padding: 22px;
      }
    }
  `,
})
export class ForgotPasswordPageComponent implements OnInit {
  readonly i18n = inject(I18nService);
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly title = inject(Title);

  readonly submitting = signal(false);
  readonly submitted = signal(false);
  readonly errorKey = signal<string | null>(null);
  readonly notice = signal<string | null>(null);

  readonly form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
  });

  /** A field only turns red after it is touched or the form is submitted. */
  showError(control: AbstractControl): boolean {
    return control.invalid && (control.touched || this.submitted());
  }

  ngOnInit(): void {
    this.title.setTitle(`${this.i18n.t('auth.forgot.title')} — ${this.i18n.t('brand.name')}`);
  }

  async submit(): Promise<void> {
    if (this.form.invalid) {
      this.submitted.set(true);
      this.form.markAllAsTouched();
      return;
    }

    const { email } = this.form.getRawValue();
    this.submitting.set(true);
    this.errorKey.set(null);
    this.notice.set(null);

    try {
      const message = await firstValueFrom(this.auth.forgotPassword(email));

      // the English screen shows the API's own sentence, the Arabic one its translation
      this.notice.set(
        this.i18n.lang() === 'en' && message ? message : this.i18n.t('auth.forgot.sent'),
      );
    } catch (error) {
      this.errorKey.set(this.mapError(error));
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
        return 'errors.network';
      case 400:
        return 'auth.errors.invalidInput';
      case 429:
        return 'errors.rateLimit';
      case 503:
        return 'auth.forgot.mailDown';
      default:
        return 'errors.generic';
    }
  }
}
