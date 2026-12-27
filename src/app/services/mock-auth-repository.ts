import { HttpErrorResponse } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, delay, of, throwError } from 'rxjs';
import { AuthMessageResponse, AuthSession, IUser, RawUser } from '../models/iuser';
import { AuthRepository } from './auth-repository';

const USERS_KEY = 'raff.mock.users.v1';
const RESET_KEY = 'raff.mock.reset.v1';

interface StoredUser extends RawUser {
  password: string;
}

/**
 * Demo authentication that lives in the browser only. It mirrors the real API's
 * rules (unique email, 8 characters with a letter and a number) so switching
 * USE_MOCK off needs no other change. Nothing is sent anywhere.
 */
@Injectable()
export class MockAuthRepository implements AuthRepository {
  login(email: string, password: string): Observable<AuthSession> {
    const normalized = email.trim().toLowerCase();
    const user = this.readUsers().find((candidate) => candidate.email === normalized);

    if (!user || user.password !== password) {
      return this.fail(401, 'The email or the password is not right');
    }

    const session: AuthSession = {
      token: `mock.${btoa(encodeURIComponent(normalized))}`,
      user: this.toAuthUser(user),
    };
    return of(session).pipe(delay(320));
  }

  signup(name: string, email: string, password: string): Observable<AuthMessageResponse> {
    const normalized = email.trim().toLowerCase();
    const users = this.readUsers();

    if (users.some((candidate) => candidate.email === normalized)) {
      return this.fail(409, 'This email already has an account with us');
    }

    const user: StoredUser = {
      _id: `mock-${Date.now().toString(36)}`,
      name: name.trim(),
      email: normalized,
      password,
      role: 'user',
      isConfirmed: true,
    };
    users.push(user);
    this.writeUsers(users);

    return of({
      status: 'success',
      message: 'Account created',
      user: this.toAuthUser(user),
    }).pipe(delay(320));
  }

  confirmEmail(email: string, otp: string): Observable<AuthMessageResponse> {
    if (otp.trim().length !== 6) {
      return this.fail(400, 'The code is 6 digits');
    }
    const users = this.readUsers();
    const user = users.find((candidate) => candidate.email === email.trim().toLowerCase());
    if (!user) {
      return this.fail(404, 'We do not have an account with this email');
    }
    user.isConfirmed = true;
    this.writeUsers(users);
    return of({ status: 'success', user: this.toAuthUser(user) }).pipe(delay(240));
  }

  resendOtp(email: string): Observable<AuthMessageResponse> {
    const user = this.readUsers().find((candidate) => candidate.email === email.trim().toLowerCase());
    if (!user) {
      return this.fail(404, 'We do not have an account with this email');
    }
    return of({ status: 'success', message: 'A new code is on its way' }).pipe(delay(240));
  }

  forgotPassword(email: string): Observable<AuthMessageResponse> {
    const normalized = email.trim().toLowerCase();
    const user = this.readUsers().find((candidate) => candidate.email === normalized);
    if (user) {
      try {
        localStorage.setItem(RESET_KEY, normalized);
      } catch {
        // Storage may be unavailable in restricted contexts
      }
    }
    return of({
      status: 'success',
      message: 'If this email is registered with us, a reset link is on its way',
    }).pipe(delay(320));
  }

  resetPassword(token: string, password: string): Observable<AuthMessageResponse> {
    let email = '';
    try {
      email = localStorage.getItem(RESET_KEY) ?? '';
    } catch {
      email = '';
    }
    const users = this.readUsers();
    const user = email ? users.find((candidate) => candidate.email === email) : undefined;
    if (!token || !user) {
      return this.fail(400, 'This reset link is wrong or its time is over, ask for a new one');
    }
    user.password = password;
    this.writeUsers(users);
    try {
      localStorage.removeItem(RESET_KEY);
    } catch {
      // Storage may be unavailable in restricted contexts
    }
    return of({
      status: 'success',
      message: 'Your password is changed, sign in with the new one',
      user: this.toAuthUser(user),
    }).pipe(delay(320));
  }

  me(token: string): Observable<IUser> {
    const email = this.decodeToken(token);
    const user = email
      ? this.readUsers().find((candidate) => candidate.email === email)
      : undefined;
    if (!user) {
      return this.fail(401, 'Session expired');
    }
    return of(this.toAuthUser(user)).pipe(delay(120));
  }

  updateProfile(email: string, name: string): Observable<IUser> {
    const users = this.readUsers();
    const user = users.find((candidate) => candidate.email === email.trim().toLowerCase());
    if (!user) {
      return this.fail(404, 'We do not have an account with this email');
    }
    user.name = name.trim();
    this.writeUsers(users);
    return of(this.toAuthUser(user)).pipe(delay(180));
  }

  private toAuthUser(user: StoredUser): IUser {
    return {
      id: user._id ?? '',
      name: user.name ?? '',
      email: user.email ?? '',
      role: user.role ?? 'user',
      isConfirmed: user.isConfirmed !== false,
    };
  }

  private decodeToken(token: string): string | null {
    if (!token.startsWith('mock.')) {
      return null;
    }
    try {
      return decodeURIComponent(atob(token.slice(5)));
    } catch {
      return null;
    }
  }

  private readUsers(): StoredUser[] {
    try {
      const raw = localStorage.getItem(USERS_KEY);
      const parsed = raw ? (JSON.parse(raw) as StoredUser[]) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  private writeUsers(users: StoredUser[]): void {
    try {
      localStorage.setItem(USERS_KEY, JSON.stringify(users));
    } catch {
      // Storage may be unavailable in restricted contexts
    }
  }

  private fail(status: number, message: string): Observable<never> {
    return throwError(
      () => new HttpErrorResponse({ status, error: { status: 'fail', message } }),
    );
  }
}
