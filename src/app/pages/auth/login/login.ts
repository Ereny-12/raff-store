import { Component, OnInit, inject, signal } from '@angular/core';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { Title } from '@angular/platform-browser';
import { Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { I18nService } from '../../../services/i18n-service';
import { AuthService } from '../../../services/auth-service';

type AuthMode = 'login' | 'signup';

// The same conditions the shop-api's signup schema enforces.
function hasLetter(control: AbstractControl): ValidationErrors | null {
  return /[a-zA-Z]/.test(String(control.value ?? '')) ? null : { letter: true };
}

function hasNumber(control: AbstractControl): ValidationErrors | null {
  return /[0-9]/.test(String(control.value ?? '')) ? null : { number: true };
}

@Component({
  selector: 'app-login-page',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <div class="container auth-page">
      <section class="auth-card">
        <header class="auth-head">
          <h1 class="auth-title">
            {{ step() === 'otp' ? i18n.t('auth.otpTitle') : i18n.t('auth.title') }}
          </h1>
        </header>

        @if (step() === 'otp') {
          <form class="auth-form" [formGroup]="otpForm" (ngSubmit)="submitOtp()">
            <label class="field">
              <span class="field-label">{{ i18n.t('auth.otp') }}</span>
              <input
                class="field-input otp-input"
                formControlName="otp"
                inputmode="numeric"
                maxlength="6"
                dir="ltr"
                autocomplete="one-time-code"
              />
              @if (showError(otpForm.controls.otp)) {
                <span class="field-error">
                  {{
                    otpForm.controls.otp.hasError('required')
                      ? i18n.t('auth.errors.otpRequired')
                      : i18n.t('auth.errors.invalidOtp')
                  }}
                </span>
              }
            </label>

            @if (errorKey()) {
              <p class="alert-banner">{{ i18n.t(errorKey()!) }}</p>
            }
            @if (noticeKey()) {
              <p class="auth-notice">{{ i18n.t(noticeKey()!) }}</p>
            }

            <button class="btn btn-primary btn-full" type="submit" [disabled]="submitting()">
              {{ submitting() ? i18n.t('auth.working') : i18n.t('auth.confirmCta') }}
            </button>

            <div class="auth-links">
              <button class="link-btn" type="button" (click)="resend()" [disabled]="submitting()">
                {{ i18n.t('auth.resend') }}
              </button>
              <button class="link-btn" type="button" (click)="backToForm()">
                {{ i18n.t('auth.back') }}
              </button>
            </div>
          </form>
        } @else {
          <div class="auth-tabs" role="tablist">
            <button
              type="button"
              role="tab"
              class="auth-tab"
              [class.auth-tab--active]="mode() === 'login'"
              [attr.aria-selected]="mode() === 'login'"
              (click)="switchMode('login')"
            >
              {{ i18n.t('auth.loginTab') }}
            </button>
            <button
              type="button"
              role="tab"
              class="auth-tab"
              [class.auth-tab--active]="mode() === 'signup'"
              [attr.aria-selected]="mode() === 'signup'"
              (click)="switchMode('signup')"
            >
              {{ i18n.t('auth.signupTab') }}
            </button>
          </div>

          @if (mode() === 'login') {
            <form class="auth-form" [formGroup]="loginForm" (ngSubmit)="submitLogin()">
              <label class="field">
                <span class="field-label">{{ i18n.t('auth.email') }}</span>
                <input class="field-input" type="email" formControlName="email" dir="ltr" autocomplete="email" />
                @if (showError(loginForm.controls.email)) {
                  <span class="field-error">
                    {{
                      loginForm.controls.email.hasError('required')
                        ? i18n.t('auth.errors.emailRequired')
                        : i18n.t('auth.errors.emailInvalid')
                    }}
                  </span>
                }
              </label>

              <label class="field">
                <span class="field-label">{{ i18n.t('auth.password') }}</span>
                <input
                  class="field-input"
                  type="password"
                  formControlName="password"
                  dir="ltr"
                  autocomplete="current-password"
                />
                @if (showError(loginForm.controls.password)) {
                  <span class="field-error">{{ i18n.t('auth.errors.passwordRequired') }}</span>
                }
              </label>

              <div class="auth-links auth-links--end">
                <a class="link-btn link-btn--accent" routerLink="/forgot-password">{{ i18n.t('auth.forgot.link') }}</a>
              </div>

              @if (errorKey()) {
                <p class="alert-banner">{{ i18n.t(errorKey()!) }}</p>
              }

              <button class="btn btn-primary btn-full" type="submit" [disabled]="submitting()">
                {{ submitting() ? i18n.t('auth.working') : i18n.t('auth.loginCta') }}
              </button>
            </form>
          } @else {
            <form class="auth-form" [formGroup]="signupForm" (ngSubmit)="submitSignup()">
              <label class="field">
                <span class="field-label">{{ i18n.t('auth.name') }}</span>
                <input class="field-input" type="text" formControlName="name" autocomplete="name" />
                @if (showError(signupForm.controls.name)) {
                  <span class="field-error">
                    {{
                      signupForm.controls.name.hasError('required')
                        ? i18n.t('auth.errors.nameRequired')
                        : i18n.t('auth.errors.nameShort')
                    }}
                  </span>
                }
              </label>

              <label class="field">
                <span class="field-label">{{ i18n.t('auth.email') }}</span>
                <input class="field-input" type="email" formControlName="email" dir="ltr" autocomplete="email" />
                @if (showError(signupForm.controls.email)) {
                  <span class="field-error">
                    {{
                      signupForm.controls.email.hasError('required')
                        ? i18n.t('auth.errors.emailRequired')
                        : i18n.t('auth.errors.emailInvalid')
                    }}
                  </span>
                }
              </label>

              <label class="field">
                <span class="field-label">{{ i18n.t('auth.password') }}</span>
                <input
                  class="field-input"
                  type="password"
                  formControlName="password"
                  dir="ltr"
                  autocomplete="new-password"
                />
                @if (showError(signupForm.controls.password)) {
                  <span class="field-error">
                    @if (signupForm.controls.password.hasError('required')) {
                      {{ i18n.t('auth.errors.passwordRequired') }}
                    } @else if (signupForm.controls.password.hasError('minlength')) {
                      {{ i18n.t('auth.errors.passwordShort') }}
                    } @else if (signupForm.controls.password.hasError('letter')) {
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

              <button class="btn btn-primary btn-full" type="submit" [disabled]="submitting()">
                {{ submitting() ? i18n.t('auth.working') : i18n.t('auth.signupCta') }}
              </button>

              <div class="auth-links auth-links--end auth-links--copy">
                <span class="auth-link-label">{{ alreadyAccountParts().prompt }}</span>
                <button class="link-btn link-btn--accent" type="button" (click)="switchMode('login')">
                  {{ alreadyAccountParts().action }}
                </button>
              </div>
            </form>
          }
        }

        <a class="auth-back-home" routerLink="/">{{ i18n.t('controls.backHome') }}</a>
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

    .auth-tabs {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 6px;
      padding: 4px;
      border: 1px solid var(--hairline);
      border-radius: var(--radius-xs);
      background-color: var(--bg);
    }

    .auth-tab {
      min-block-size: 38px;
      border: 0;
      border-radius: var(--radius-xs);
      background: transparent;
      color: var(--text-muted);
      font-size: 0.9375rem;
      font-weight: 600;
      transition: background-color var(--motion-fast), color var(--motion-fast);
    }

    .auth-tab--active {
      background-color: var(--surface-elevated);
      color: var(--text);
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

    .otp-input {
      text-align: center;
      letter-spacing: 0.4em;
      font-size: 1.125rem;
      font-weight: 700;
    }

    .auth-notice {
      font-size: 0.875rem;
      color: var(--accent);
    }

    .auth-links {
      display: flex;
      justify-content: space-between;
      gap: 12px;
    }

    .auth-links--end {
      justify-content: flex-end;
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

    .link-btn--accent,
    .link-btn--accent:hover {
      color: var(--accent);
    }

    .auth-links--copy {
      justify-content: center;
      align-items: center;
      gap: 4px;
    }

    .auth-link-label {
      color: var(--text-muted);
      font-size: 0.875rem;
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
export class LoginPageComponent implements OnInit {
  readonly i18n = inject(I18nService);
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly title = inject(Title);

  readonly mode = signal<AuthMode>('login');
  readonly step = signal<'form' | 'otp'>('form');
  readonly submitting = signal(false);
  readonly submitted = signal(false);
  readonly errorKey = signal<string | null>(null);
  readonly noticeKey = signal<string | null>(null);
  private readonly pendingEmail = signal('');

  readonly loginForm = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required]],
  });

  readonly signupForm = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(3)]],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(8), hasLetter, hasNumber]],
  });

  readonly otpForm = this.fb.nonNullable.group({
    otp: ['', [Validators.required, Validators.minLength(6), Validators.maxLength(6)]],
  });

  alreadyAccountParts(): { prompt: string; action: string } {
    const copy = this.i18n.t('auth.alreadyAccount');
    const divider = Math.max(copy.indexOf('?'), copy.indexOf('؟'));
    if (divider < 0) return { prompt: '', action: copy };
    return {
      prompt: copy.slice(0, divider + 1),
      action: copy.slice(divider + 1).trim(),
    };
  }

  /** A field only turns red after she touches it or tries to submit. */
  showError(control: AbstractControl): boolean {
    return control.invalid && (control.touched || this.submitted());
  }

  ngOnInit(): void {
    this.title.setTitle(`${this.i18n.t('auth.title')} — ${this.i18n.t('brand.name')}`);
    if (this.auth.isLoggedIn()) {
      void this.router.navigateByUrl('/');
    }
  }

  switchMode(mode: AuthMode): void {
    this.mode.set(mode);
    this.errorKey.set(null);
    this.noticeKey.set(null);
    this.submitted.set(false);
    this.loginForm.markAsUntouched();
    this.signupForm.markAsUntouched();
  }

  backToForm(): void {
    this.step.set('form');
    this.mode.set('login');
    this.errorKey.set(null);
    this.noticeKey.set(null);
    this.submitted.set(false);
    this.otpForm.markAsUntouched();
  }

  async submitLogin(): Promise<void> {
    if (this.loginForm.invalid) {
      this.submitted.set(true);
      this.loginForm.markAllAsTouched();
      return;
    }
    const { email, password } = this.loginForm.getRawValue();
    this.submitting.set(true);
    this.errorKey.set(null);
    try {
      await firstValueFrom(this.auth.login(email, password));
      await this.router.navigateByUrl('/');
    } catch (error) {
      this.errorKey.set(this.mapError(error));
    } finally {
      this.submitting.set(false);
    }
  }

  async submitSignup(): Promise<void> {
    if (this.signupForm.invalid) {
      this.submitted.set(true);
      this.signupForm.markAllAsTouched();
      return;
    }
    const { name, email, password } = this.signupForm.getRawValue();
    this.submitting.set(true);
    this.errorKey.set(null);
    try {
      await firstValueFrom(this.auth.signup(name, email, password));
      this.pendingEmail.set(email.trim().toLowerCase());

      // The account is ready as soon as it is created, so sign in right away.
      // The sign-up confirmation is already on screen, so no second toast here.
      await firstValueFrom(this.auth.login(email, password, false));
      await this.router.navigateByUrl('/');
    } catch (error) {
      this.errorKey.set(this.mapError(error));
    } finally {
      this.submitting.set(false);
    }
  }

  async submitOtp(): Promise<void> {
    if (this.otpForm.invalid) {
      this.submitted.set(true);
      this.otpForm.markAllAsTouched();
      return;
    }
    const { otp } = this.otpForm.getRawValue();
    const email = this.pendingEmail();
    this.submitting.set(true);
    this.errorKey.set(null);
    try {
      await firstValueFrom(this.auth.confirmEmail(email, otp));
      await firstValueFrom(
        this.auth.login(email, this.signupForm.getRawValue().password),
      );
      await this.router.navigateByUrl('/');
    } catch (error) {
      this.errorKey.set(this.mapError(error));
    } finally {
      this.submitting.set(false);
    }
  }

  async resend(): Promise<void> {
    this.errorKey.set(null);
    this.noticeKey.set(null);
    try {
      await firstValueFrom(this.auth.resendOtp(this.pendingEmail()));
      this.noticeKey.set('auth.codeSent');
    } catch (error) {
      this.errorKey.set(this.mapError(error));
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
      case 401:
        return 'auth.errors.wrongCredentials';
      case 403:
        return 'auth.errors.notConfirmed';
      case 409:
        return 'auth.errors.emailTaken';
      case 404:
        return 'auth.errors.noAccount';
      case 400:
        return 'auth.errors.invalidInput';
      case 429:
        return 'errors.rateLimit';
      default:
        return 'errors.generic';
    }
  }
}
