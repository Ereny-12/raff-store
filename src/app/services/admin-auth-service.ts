import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, firstValueFrom, map } from 'rxjs';
import { AdminUser } from '../models/iadmin';
import { ADMIN_TOKEN_KEY, AdminApiService } from './admin-api-service';
import { I18nService } from './i18n-service';
import { ToastService } from './toast-service';

const ADMIN_USER_KEY = 'raff.admin.user.v1';

/** Keeps the signed in admin in memory and in localStorage. */
@Injectable({ providedIn: 'root' })
export class AdminAuthService {
  private readonly api = inject(AdminApiService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);
  private readonly i18n = inject(I18nService);

  private readonly _admin = signal<AdminUser | null>(readStoredAdmin());
  private readonly _token = signal<string | null>(readStoredToken());

  readonly admin = this._admin.asReadonly();
  readonly token = this._token.asReadonly();
  readonly isLoggedIn = computed(() => this._token() !== null);

  login(email: string, password: string): Observable<void> {
    return this.api.login(email.trim().toLowerCase(), password).pipe(
      map((session) => {
        this.store(session.token, session.admin);
        return undefined;
      }),
    );
  }

  /** Called once at start up: a deleted admin or an expired token logs out. */
  async restore(): Promise<void> {
    const token = this._token();
    if (!token) {
      return;
    }
    try {
      const admin = await firstValueFrom(this.api.me());
      this.store(token, admin);
    } catch {
      this.clear();
    }
  }

  logout(): void {
    this.clear();
    this.toast.show(this.i18n.t('admin.loggedOut'));
    void this.router.navigateByUrl('/admin/login');
  }

  private store(token: string, admin: AdminUser): void {
    this._token.set(token);
    this._admin.set(admin);
    try {
      localStorage.setItem(ADMIN_TOKEN_KEY, token);
      localStorage.setItem(ADMIN_USER_KEY, JSON.stringify(admin));
    } catch {
      // Storage may be unavailable
    }
  }

  private clear(): void {
    this._token.set(null);
    this._admin.set(null);
    try {
      localStorage.removeItem(ADMIN_TOKEN_KEY);
      localStorage.removeItem(ADMIN_USER_KEY);
    } catch {
      // Storage may be unavailable
    }
  }
}

function readStoredToken(): string | null {
  try {
    return localStorage.getItem(ADMIN_TOKEN_KEY);
  } catch {
    return null;
  }
}

function readStoredAdmin(): AdminUser | null {
  try {
    const raw = localStorage.getItem(ADMIN_USER_KEY);
    if (!raw) {
      return null;
    }
    const parsed = JSON.parse(raw) as AdminUser;
    return parsed && parsed.email ? parsed : null;
  } catch {
    return null;
  }
}
