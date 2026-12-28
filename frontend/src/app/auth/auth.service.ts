import { HttpClient, HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject, Injectable, signal } from '@angular/core';
import { finalize, Observable, shareReplay, switchMap, tap } from 'rxjs';

export const roleNames = { user: 'Korisnik', editor: 'Urednik', admin: 'Administrator' };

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
  private readonly current = signal<AccountProfile | null | undefined>(undefined);
  readonly account = this.current.asReadonly();
  readonly loadError = signal(false);
  private loading?: Observable<ProfileResponse>;
  private readonly session = signal(0);
  readonly sessionId = this.session.asReadonly();

  register(account: RegistrationInput): Observable<RegistrationResponse> {
    return this.withCsrf(() =>
      this.http.post<RegistrationResponse>('/api/v1/auth/register', account),
    );
  }

  login(credentials: { email: string; password: string }): Observable<ProfileResponse> {
    return this.withCsrf(() =>
      this.http.post<ProfileResponse>('/api/v1/auth/login', credentials),
    ).pipe(
      tap(({ data }) => {
        this.session.update((id) => id + 1);
        this.loading = undefined;
        this.current.set(data);
      }),
    );
  }

  loadSession(): void {
    this.loadError.set(false);
    this.me().subscribe({
      error: () => this.loadError.set(this.current() === undefined),
    });
  }

  me(): Observable<ProfileResponse> {
    if (this.loading) return this.loading;
    const previous = this.current();
    const request = this.http.get<ProfileResponse>('/api/v1/auth/me').pipe(
      tap(({ data }) => {
        if (this.current() === previous) this.current.set(data);
      }),
      finalize(() => {
        if (this.loading === request) this.loading = undefined;
      }),
      shareReplay({ bufferSize: 1, refCount: true }),
    );
    this.loading = request;
    return request;
  }

  sessionExpired(): void {
    this.session.update((id) => id + 1);
    this.loading = undefined;
    this.current.set(null);
  }

  updateProfile(profile: ProfileInput): Observable<ProfileResponse> {
    const account = this.current();
    return this.withCsrf(() => this.http.patch<ProfileResponse>('/api/v1/auth/me', profile)).pipe(
      tap(({ data }) => {
        if (this.current() === account) this.current.set(data);
      }),
    );
  }

  changePassword(password: PasswordChangeInput): Observable<void> {
    return this.withCsrf(() => this.http.patch<void>('/api/v1/auth/password', password));
  }

  logout(): Observable<void> {
    return this.withCsrf(() => this.http.post<void>('/api/v1/auth/logout', {})).pipe(
      tap(() => this.sessionExpired()),
    );
  }

  withCsrf<T>(request: () => Observable<T>): Observable<T> {
    return this.http.get<void>('/api/v1/auth/csrf').pipe(switchMap(request));
  }
}

export const sessionInterceptor: HttpInterceptorFn = (request, next) => {
  if (!request.url.startsWith('/api/v1/') || request.url === '/api/v1/auth/login') {
    return next(request);
  }
  const auth = inject(AuthService);
  const sessionId = auth.sessionId();
  return next(request).pipe(
    tap({
      error: (error: unknown) => {
        if (!(error instanceof HttpErrorResponse) || auth.sessionId() !== sessionId) return;
        const account = auth.account();
        if (
          error.status === 401 ||
          (error.status === 403 && error.error?.error?.code === 'account_inactive')
        ) {
          auth.sessionExpired();
        } else if (
          error.status === 403 &&
          account &&
          ((request.url.startsWith('/api/v1/admin/') && account.role === 'admin') ||
            (request.url.startsWith('/api/v1/cms/') && account.role !== 'user'))
        ) {
          auth.loadSession();
        }
      },
    }),
  );
};
