import { Component, OnInit, inject, signal } from '@angular/core';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { Title } from '@angular/platform-browser';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { I18nService } from '../../../services/i18n-service';
import { AuthService } from '../../../services/auth-service';

// The same conditions the shop-api's new password schema enforces.
function hasLetter(control: AbstractControl): ValidationErrors | null {
  return /[a-zA-Z]/.test(String(control.value ?? '')) ? null : { letter: true };
}

function hasNumber(control: AbstractControl): ValidationErrors | null {
  return /[0-9]/.test(String(control.value ?? '')) ? null : { number: true };
}

@Component({
  selector: 'app-reset-password-page',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <div class="container auth-page">
      <section class="auth-card">
        <header class="auth-head">
          <h1 class="auth-title">{{ i18n.t('auth.reset.title') }}</h1>
          <p class="auth-subtitle">{{ i18n.t('auth.reset.subtitle') }}</p>
        </header>

        <form class="auth-form" [formGroup]="form" (ngSubmit)="submit()">
          <label class="field">
            <span class="field-label">{{ i18n.t('auth.reset.newPassword') }}</span>
            <input
              class="field-input"
              type="password"
              formControlName="password"
              dir="ltr"
              autocomplete="new-password"
            />
            @if (showError(form.controls.password)) {
              <span class="field-error">
                @if (form.controls.password.hasError('required')) {
                  {{ i18n.t('auth.reset.newPasswordRequired') }}
                } @else if (form.controls.password.hasError('minlength')) {
                  {{ i18n.t('auth.errors.passwordShort') }}
                } @else if (form.controls.password.hasError('letter')) {
                  {{ i18n.t('auth.errors.passwordLetter') }}
                } @else {
                  {{ i18n.t('auth.errors.passwordNumber') }}
                }
              </span>
            } @else {
              <span class="auth-hint">{{ i18n.t('auth.passwordHint') }}</span>
            }
          </label>

          @if (errorKey()) {
            <p class="alert-banner">{{ i18n.t(errorKey()!) }}</p>
          }

          <button class="btn btn-primary btn-full" type="submit" [disabled]="submitting() || done()">
            {{ submitting() ? i18n.t('auth.working') : i18n.t('auth.reset.cta') }}
          </button>
        </form>

        <div class="auth-links">
          <a class="link-btn" routerLink="/forgot-password">{{ i18n.t('auth.forgot.link') }}</a>
          <a class="link-btn" routerLink="/login">{{ i18n.t('auth.forgot.backToLogin') }}</a>
        </div>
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

    .auth-hint {
      font-size: 0.75rem;
      color: var(--text-muted);
    }

    .auth-links {
      display: flex;
      justify-content: space-between;
      gap: 12px;
    }

    .link-btn {
      border: 0;
      background: transparent;
      color: var(--text-muted);
      font-size: 0.875rem;
      padding: 4px 0;
      border-block-end: 1px solid transparent;
    }

    .link-btn:hover {
      color: var(--text);
      border-color: var(--hairline-strong);
    }

    @media (max-width: 599px) {
      .auth-card {
        padding: 22px;
      }
    }
  `,
})
export class ResetPasswordPageComponent implements OnInit {
  readonly i18n = inject(I18nService);
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly title = inject(Title);

  readonly submitting = signal(false);
  readonly submitted = signal(false);
  readonly done = signal(false);
  readonly errorKey = signal<string | null>(null);
  private token = '';

  readonly form = this.fb.nonNullable.group({
    password: ['', [Validators.required, Validators.minLength(8), hasLetter, hasNumber]],
  });

  /** A field only turns red after it is touched or the form is submitted. */
  showError(control: AbstractControl): boolean {
    return control.invalid && (control.touched || this.submitted());
  }

  ngOnInit(): void {
    this.title.setTitle(`${this.i18n.t('auth.reset.title')} — ${this.i18n.t('brand.name')}`);
    this.token = this.route.snapshot.paramMap.get('token') ?? '';
    if (!this.token) {
      this.errorKey.set('auth.reset.invalid');
    }
  }

  async submit(): Promise<void> {
    if (this.form.invalid) {
      this.submitted.set(true);
      this.form.markAllAsTouched();
      return;
    }

    const { password } = this.form.getRawValue();
    this.submitting.set(true);
    this.errorKey.set(null);

    try {
      await firstValueFrom(this.auth.resetPassword(this.token, password));
      this.done.set(true);
      await this.router.navigateByUrl('/login');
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
        return 'auth.reset.invalid';
      case 429:
        return 'errors.rateLimit';
      default:
        return 'errors.generic';
    }
  }
}
