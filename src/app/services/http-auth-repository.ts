import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { API } from '../../environments/environment';
import {
  AuthMessageResponse,
  AuthSession,
  IUser,
  RawUser,
  mapUser,
} from '../models/iuser';
import { AuthRepository } from './auth-repository';

interface RawLoginResponse {
  status?: string;
  token?: string;
  user?: RawUser;
}

const TOKEN_KEY = 'raff.auth.token.v1';

// The profile call needs the session token the AuthService already stored.
function readStoredToken(): string {
  try {
    return localStorage.getItem(TOKEN_KEY) || '';
  } catch {
    return '';
  }
}

@Injectable()
export class HttpAuthRepository implements AuthRepository {
  private readonly http = inject(HttpClient);

  login(email: string, password: string): Observable<AuthSession> {
    return this.http
      .post<RawLoginResponse>(`${API.baseUrl}/customers/login`, { email, password })
      .pipe(
        map((response) => {
          const user = mapUser(response?.user);
          if (!user || !response?.token) {
            throw new Error('Unexpected login response');
          }
          return { token: response.token, user };
        }),
      );
  }

  signup(name: string, email: string, password: string): Observable<AuthMessageResponse> {
    return this.http.post<AuthMessageResponse>(`${API.baseUrl}/customers/signup`, {
      name,
      email,
      password,
    });
  }

  confirmEmail(email: string, otp: string): Observable<AuthMessageResponse> {
    return this.http.post<AuthMessageResponse>(`${API.baseUrl}/customers/confirm-email`, {
      email,
      otp,
    });
  }

  resendOtp(email: string): Observable<AuthMessageResponse> {
    return this.http.post<AuthMessageResponse>(`${API.baseUrl}/customers/resend-otp`, { email });
  }

  forgotPassword(email: string): Observable<AuthMessageResponse> {
    return this.http.post<AuthMessageResponse>(`${API.baseUrl}/customers/forgot-password`, { email });
  }

  resetPassword(token: string, password: string): Observable<AuthMessageResponse> {
    return this.http.patch<AuthMessageResponse>(
      `${API.baseUrl}/customers/reset-password/${encodeURIComponent(token)}`,
      { password },
    );
  }

  updateProfile(email: string, name: string): Observable<IUser> {
    const headers = new HttpHeaders({ Authorization: `Bearer ${readStoredToken()}` });
    return this.http
      .patch<{ status?: string; user?: RawUser }>(
        `${API.baseUrl}/customers/me`,
        { email, name },
        { headers },
      )
      .pipe(
        map((response) => {
          const user = mapUser(response?.user);
          if (!user) {
            throw new Error('Unexpected profile response');
          }
          return user;
        }),
      );
  }

  me(token: string): Observable<IUser> {
    const headers = new HttpHeaders({ Authorization: `Bearer ${token}` });
    return this.http
      .get<{ status?: string; user?: RawUser }>(`${API.baseUrl}/customers/me`, { headers })
      .pipe(
        map((response) => {
          const user = mapUser(response?.user);
          if (!user) {
            throw new Error('Unexpected profile response');
          }
          return user;
        }),
      );
  }
}
