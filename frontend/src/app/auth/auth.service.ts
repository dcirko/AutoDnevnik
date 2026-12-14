import { HttpClient } from '@angular/common/http';
import { inject, Injectable, signal } from '@angular/core';
import { Observable, switchMap, tap } from 'rxjs';

interface RegistrationInput {
  name: string;
  email: string;
  password: string;
  password_confirmation: string;
}

interface RegistrationResponse {
  data: { id: number; name: string; email: string };
}

export interface ProfileInput {
  name: string;
  email: string;
}

export interface AccountProfile extends ProfileInput {
  id: number;
  role: 'user' | 'editor' | 'admin';
}

interface ProfileResponse {
  data: AccountProfile;
}

interface PasswordChangeInput {
  current_password: string;
  password: string;
  password_confirmation: string;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly authenticated = signal(false);
  readonly signedIn = this.authenticated.asReadonly();

  register(account: RegistrationInput): Observable<RegistrationResponse> {
    return this.withCsrf(() =>
      this.http.post<RegistrationResponse>('/api/v1/auth/register', account),
    );
  }

  login(credentials: { email: string; password: string }): Observable<ProfileResponse> {
    return this.withCsrf(() =>
      this.http.post<ProfileResponse>('/api/v1/auth/login', credentials),
    ).pipe(tap(() => this.authenticated.set(true)));
  }

  me(): Observable<ProfileResponse> {
    return this.http.get<ProfileResponse>('/api/v1/auth/me').pipe(
      tap({
        next: () => this.authenticated.set(true),
        error: () => this.authenticated.set(false),
      }),
    );
  }

  updateProfile(profile: ProfileInput): Observable<ProfileResponse> {
    return this.withCsrf(() => this.http.patch<ProfileResponse>('/api/v1/auth/me', profile));
  }

  changePassword(password: PasswordChangeInput): Observable<void> {
    return this.withCsrf(() => this.http.patch<void>('/api/v1/auth/password', password));
  }

  logout(): Observable<void> {
    return this.withCsrf(() => this.http.post<void>('/api/v1/auth/logout', {})).pipe(
      tap(() => this.authenticated.set(false)),
    );
  }

  withCsrf<T>(request: () => Observable<T>): Observable<T> {
    return this.http.get<void>('/api/v1/auth/csrf').pipe(switchMap(request));
  }
}
