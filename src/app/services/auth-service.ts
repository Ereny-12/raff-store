import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, firstValueFrom, map, of } from 'rxjs';
import { AUTH_REPOSITORY } from './auth-repository';
import { I18nService } from './i18n-service';
import { ToastService } from './toast-service';
import { IUser } from '../models/iuser';

const TOKEN_KEY = 'raff.auth.token.v1';
const USER_KEY = 'raff.auth.user.v1';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly repo = inject(AUTH_REPOSITORY);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);
  private readonly i18n = inject(I18nService);

  private readonly _user = signal<IUser | null>(this.readStoredUser());
  private readonly _token = signal<string | null>(this.readStoredToken());

  readonly user = this._user.asReadonly();
  readonly token = this._token.asReadonly();
  readonly isLoggedIn = computed(() => this._user() !== null);

  login(email: string, password: string, announce = true): Observable<void> {
    return this.repo.login(email.trim().toLowerCase(), password).pipe(
      map((session) => {
        this.storeSession(session.token, session.user);
        if (announce) {
          this.toast.show(this.i18n.t('auth.welcome', { name: session.user.name }));
        }
        return undefined;
      }),
    );
  }

  signup(name: string, email: string, password: string): Observable<void> {
    return this.repo.signup(name.trim(), email.trim().toLowerCase(), password).pipe(
      map(() => {
        this.toast.show(this.i18n.t('auth.accountCreated'));
        return undefined;
      }),
    );
  }

  confirmEmail(email: string, otp: string): Observable<void> {
    return this.repo
      .confirmEmail(email.trim().toLowerCase(), otp.trim())
      .pipe(map(() => undefined));
  }

  resendOtp(email: string): Observable<void> {
    return this.repo.resendOtp(email.trim().toLowerCase()).pipe(map(() => undefined));
  }

  /** Asks the API to mail a reset link; returns the API's own confirmation sentence. */
  forgotPassword(email: string): Observable<string> {
    return this.repo
      .forgotPassword(email.trim().toLowerCase())
      .pipe(map((response) => response.message ?? ''));
  }

  /** Sets the new password with the token from the reset link. */
  resetPassword(token: string, password: string): Observable<string> {
    return this.repo.resetPassword(token, password).pipe(
      map((response) => {
        this.toast.show(this.i18n.t('auth.reset.done'));
        return response.message ?? '';
      }),
    );
  }

  /** Re-checks a stored session so a revoked or expired token logs the user out. */
  async restore(): Promise<void> {
    const token = this._token();
    if (!token) {
      return;
    }
    try {
      const user = await firstValueFrom(this.repo.me(token));
      this.storeSession(token, user);
    } catch {
      this.clearSession();
    }
  }

  /** Saves the profile name so it survives a refresh. */
  updateName(name: string): Observable<void> {
    const current = this._user();
    const trimmed = name.trim();
    if (!current || !trimmed) {
      return of(undefined);
    }
    return this.repo.updateProfile(current.email, trimmed).pipe(
      map((user) => {
        const token = this._token();
        if (token) {
          this.storeSession(token, user);
        } else {
          this._user.set(user);
        }
        this.toast.show(this.i18n.t('account.saved'));
        return undefined;
      }),
    );
  }

  logout(): void {
    this.clearSession();
    this.toast.show(this.i18n.t('auth.signedOut'));
    void this.router.navigateByUrl('/');
  }

  private storeSession(token: string, user: IUser): void {
    this._token.set(token);
    this._user.set(user);
    try {
      localStorage.setItem(TOKEN_KEY, token);
      localStorage.setItem(USER_KEY, JSON.stringify(user));
    } catch {
      // Storage may be unavailable in restricted contexts
    }
  }

  private clearSession(): void {
    this._token.set(null);
    this._user.set(null);
    try {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(USER_KEY);
    } catch {
      // Storage may be unavailable in restricted contexts
    }
  }

  private readStoredToken(): string | null {
    try {
      return localStorage.getItem(TOKEN_KEY);
    } catch {
      return null;
    }
  }

  private readStoredUser(): IUser | null {
    try {
      const raw = localStorage.getItem(USER_KEY);
      if (!raw) {
        return null;
      }
      const parsed = JSON.parse(raw) as IUser;
      return parsed && parsed.email ? parsed : null;
    } catch {
      return null;
    }
  }
}
