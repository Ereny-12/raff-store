import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Title } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { I18nService } from '../../../services/i18n-service';
import { AuthService } from '../../../services/auth-service';
import { WishlistService } from '../../../services/wishlist-service';

@Component({
  selector: 'app-account-page',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <div class="container account-page">
      @if (auth.user(); as user) {
        <header class="account-head">
          <span class="account-avatar" aria-hidden="true">{{ initial(user.name) }}</span>
          <div>
            <h1 class="account-name">{{ user.name }}</h1>
            <p class="account-email" dir="ltr">{{ user.email }}</p>
          </div>
        </header>

        <div class="account-grid">
          <section class="account-card">
            <h2 class="account-card__title">{{ i18n.t('account.details') }}</h2>

            @if (canEdit) {
              <form class="account-form" [formGroup]="form" (ngSubmit)="save()">
                <label class="field">
                  <span class="field-label">{{ i18n.t('account.name') }}</span>
                  <input class="field-input" type="text" formControlName="name" />
                  @if (form.controls.name.touched && form.controls.name.invalid) {
                    <span class="field-error">
                      {{
                        form.controls.name.hasError('required')
                          ? i18n.t('auth.errors.nameRequired')
                          : i18n.t('auth.errors.nameShort')
                      }}
                    </span>
                  }
                </label>

                <label class="field">
                  <span class="field-label">{{ i18n.t('account.email') }}</span>
                  <input class="field-input" type="email" [value]="user.email" dir="ltr" disabled />
                </label>

                <button class="btn btn-primary" type="submit" [disabled]="form.invalid || !dirty()">
                  {{ i18n.t('account.save') }}
                </button>
                @if (saved()) {
                  <p class="account-note account-note--ok">{{ i18n.t('account.saved') }}</p>
                }
              </form>
            } @else {
              <dl class="account-list">
                <div class="account-row">
                  <dt>{{ i18n.t('account.name') }}</dt>
                  <dd>{{ user.name }}</dd>
                </div>
                <div class="account-row">
                  <dt>{{ i18n.t('account.email') }}</dt>
                  <dd dir="ltr">{{ user.email }}</dd>
                </div>
              </dl>
              <p class="account-note">{{ i18n.t('account.editNeedsApi') }}</p>
            }
          </section>

          <section class="account-card">
            <h2 class="account-card__title">{{ i18n.t('account.shortcuts') }}</h2>
            <a class="account-link" routerLink="/wishlist">
              <span>{{ i18n.t('wishlist.title') }}</span>
              <span class="account-link__count">{{ wishlist.count() }}</span>
            </a>
            <a class="account-link" routerLink="/shop">
              <span>{{ i18n.t('nav.shop') }}</span>
            </a>
            <a class="account-link" routerLink="/cart">
              <span>{{ i18n.t('nav.cart') }}</span>
            </a>
            <button class="btn btn-secondary account-logout" type="button" (click)="auth.logout()">
              {{ i18n.t('auth.logout') }}
            </button>
          </section>
        </div>
      }
    </div>
  `,
  styles: `
    .account-page {
      padding-block: 48px 96px;
      display: flex;
      flex-direction: column;
      gap: 28px;
      max-inline-size: 920px;
    }

    .account-head {
      display: flex;
      align-items: center;
      gap: 18px;
    }

    .account-avatar {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      inline-size: 64px;
      block-size: 64px;
      border-radius: 50%;
      background-color: var(--accent);
      color: var(--on-accent);
      font-family: var(--font-heading);
      font-size: 1.5rem;
      font-weight: 700;
    }

    .account-name {
      font-size: 1.75rem;
    }

    .account-email {
      color: var(--text-muted);
      font-size: 0.9375rem;
      margin-block-start: 4px;
    }

    .account-grid {
      display: grid;
      grid-template-columns: minmax(0, 1.4fr) minmax(0, 1fr);
      gap: 20px;
    }

    .account-card {
      padding: 24px;
      border: 1px solid var(--hairline);
      border-radius: var(--radius-sm);
      background-color: var(--surface);
      display: flex;
      flex-direction: column;
      gap: 16px;
    }

    .account-card__title {
      font-size: 1.0625rem;
    }

    .account-form {
      display: flex;
      flex-direction: column;
      gap: 14px;
    }

    .account-list {
      display: flex;
      flex-direction: column;
      gap: 10px;
      margin: 0;
    }

    .account-row {
      display: flex;
      justify-content: space-between;
      gap: 16px;
      font-size: 0.9375rem;
    }

    .account-row dt {
      color: var(--text-muted);
    }

    .account-row dd {
      margin: 0;
      font-weight: 600;
    }

    .account-link {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding-block: 12px;
      border-block-end: 1px solid var(--hairline);
      font-size: 0.9375rem;
      font-weight: 600;
    }

    .account-link:hover {
      color: var(--accent);
    }

    .account-link__count {
      color: var(--text-muted);
      font-variant-numeric: tabular-nums;
    }

    .account-logout {
      margin-block-start: 6px;
    }

    .account-note {
      font-size: 0.8125rem;
      color: var(--text-muted);
      line-height: 1.6;
    }

    .account-note--ok {
      color: var(--accent);
    }

    @media (max-width: 767px) {
      .account-grid {
        grid-template-columns: minmax(0, 1fr);
      }
    }
  `,
})
export class AccountPageComponent implements OnInit {
  readonly i18n = inject(I18nService);
  readonly auth = inject(AuthService);
  readonly wishlist = inject(WishlistService);
  private readonly fb = inject(FormBuilder);
  private readonly title = inject(Title);

  // The live API saves the new name through PATCH /customers/me, so the form stays editable.
  readonly canEdit = true;
  readonly saved = signal(false);
  readonly dirty = signal(false);

  readonly form = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(3)]],
  });

  ngOnInit(): void {
    this.title.setTitle(`${this.i18n.t('account.title')} — ${this.i18n.t('brand.name')}`);
    const user = this.auth.user();
    if (user) {
      this.form.setValue({ name: user.name });
    }
    this.form.valueChanges.subscribe(() => {
      this.dirty.set(this.form.getRawValue().name !== this.auth.user()?.name);
      this.saved.set(false);
    });
  }

  initial(name: string): string {
    return (name.trim().charAt(0) || '?').toUpperCase();
  }

  async save(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    await firstValueFrom(this.auth.updateName(this.form.getRawValue().name));
    this.saved.set(true);
    this.dirty.set(false);
  }
}
