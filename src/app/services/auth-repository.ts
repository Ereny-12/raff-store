import { InjectionToken } from '@angular/core';
import { Observable } from 'rxjs';
import { AuthMessageResponse, AuthSession, IUser } from '../models/iuser';

export interface AuthRepository {
  login(email: string, password: string): Observable<AuthSession>;
  signup(name: string, email: string, password: string): Observable<AuthMessageResponse>;
  confirmEmail(email: string, otp: string): Observable<AuthMessageResponse>;
  resendOtp(email: string): Observable<AuthMessageResponse>;
  forgotPassword(email: string): Observable<AuthMessageResponse>;
  resetPassword(token: string, password: string): Observable<AuthMessageResponse>;
  me(token: string): Observable<IUser>;
  updateProfile(email: string, name: string): Observable<IUser>;
}

export const AUTH_REPOSITORY = new InjectionToken<AuthRepository>('AUTH_REPOSITORY');
