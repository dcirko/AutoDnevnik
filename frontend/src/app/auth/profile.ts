import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { accountError } from './account-error';
import { AccountProfile, AuthService } from './auth.service';

@Component({
  selector: 'app-profile',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './profile.html',
  styleUrl: './account-form.css',
})
export class Profile {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly forms = inject(FormBuilder).nonNullable;
  private readonly destroyRef = inject(DestroyRef);

  protected readonly profileForm = this.forms.group({ name: '', email: '' });
  protected readonly passwordForm = this.forms.group({
    current_password: '',
    password: '',
    password_confirmation: '',
  });
  protected readonly profile = signal<AccountProfile | null>(null);
  protected readonly roleNames = { user: 'Korisnik', editor: 'Urednik', admin: 'Administrator' };
  protected readonly loading = signal(false);
  protected readonly pending = signal<'profile' | 'password' | 'logout' | null>(null);
  protected readonly error = signal<ReturnType<typeof accountError> | null>(null);
  protected readonly errorSource = signal<'profile' | 'password' | 'logout' | null>(null);
  protected readonly success = signal('');
  protected readonly signInRequired = signal(false);

  constructor() {
    this.loadProfile();
  }

  protected loadProfile(): void {
    this.loading.set(true);
    this.error.set(null);
    this.auth
      .me()
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.loading.set(false)),
      )
      .subscribe({
        next: ({ data }) => this.setProfile(data),
        error: (error: unknown) => this.showError(error, null),
      });
  }

  protected saveProfile(): void {
    if (this.pending()) return;

    this.begin('profile');
    this.auth
      .updateProfile(this.profileForm.getRawValue())
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.pending.set(null)),
      )
      .subscribe({
        next: ({ data }) => {
          this.setProfile(data);
          this.success.set('Profil je spremljen.');
        },
        error: (error: unknown) =>
          this.showError(error, 'profile', Object.keys(this.profileForm.controls)),
      });
  }

  protected changePassword(): void {
    if (this.pending()) return;

    this.begin('password');
    this.auth
      .changePassword(this.passwordForm.getRawValue())
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.pending.set(null)),
      )
      .subscribe({
        next: () => {
          this.passwordForm.reset();
          this.success.set('Lozinka je promijenjena.');
        },
        error: (error: unknown) =>
          this.showError(error, 'password', Object.keys(this.passwordForm.controls)),
      });
  }

  protected logout(): void {
    if (this.pending()) return;

    this.begin('logout');
    this.auth
      .logout()
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.pending.set(null)),
      )
      .subscribe({
        next: () => void this.router.navigateByUrl('/prijava'),
        error: (error: unknown) => this.showError(error, 'logout'),
      });
  }

  private setProfile(profile: AccountProfile): void {
    this.profile.set(profile);
    this.profileForm.reset({ name: profile.name, email: profile.email });
  }

  private begin(action: 'profile' | 'password' | 'logout'): void {
    this.pending.set(action);
    this.error.set(null);
    this.success.set('');
  }

  private showError(
    error: unknown,
    source: 'profile' | 'password' | 'logout' | null,
    controls: readonly string[] = [],
  ): void {
    if (error instanceof HttpErrorResponse && (error.status === 401 || error.status === 403)) {
      this.profile.set(null);
      this.profileForm.reset();
      this.passwordForm.reset();
      this.signInRequired.set(true);
    }
    this.errorSource.set(source);
    this.error.set(accountError(error, controls));
  }
}
