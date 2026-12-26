import { HttpClient, HttpErrorResponse, HttpHeaders } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map, throwError } from 'rxjs';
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

@Injectable()
export class HttpAuthRepository implements AuthRepository {
  private readonly http = inject(HttpClient);

  login(email: string, password: string): Observable<AuthSession> {
    return this.http
      .post<RawLoginResponse>(`${API.baseUrl}/auth/login`, { email, password })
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
    return this.http.post<AuthMessageResponse>(`${API.baseUrl}/auth/signup`, {
      name,
      email,
      password,
    });
  }

  confirmEmail(email: string, otp: string): Observable<AuthMessageResponse> {
    return this.http.post<AuthMessageResponse>(`${API.baseUrl}/auth/confirm-email`, {
      email,
      otp,
    });
  }

  resendOtp(email: string): Observable<AuthMessageResponse> {
    return this.http.post<AuthMessageResponse>(`${API.baseUrl}/auth/resend-otp`, { email });
  }

  updateProfile(): Observable<IUser> {
    return throwError(
      () =>
        new HttpErrorResponse({
          status: 501,
          error: { status: 'fail', message: 'The API has no profile update endpoint yet' },
        }),
    );
  }

  me(token: string): Observable<IUser> {
    const headers = new HttpHeaders({ Authorization: `Bearer ${token}` });
    return this.http
      .get<{ status?: string; user?: RawUser }>(`${API.baseUrl}/auth/me`, { headers })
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
