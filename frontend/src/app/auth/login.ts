import { Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { accountError } from './account-error';
import { AuthService } from './auth.service';
import { Icon } from '../icon';
import { PasswordToggle } from '../auth/password-toggle';
import { FocusFormError } from '../focus-form-error';

@Component({
  selector: 'app-login',
  imports: [Icon, PasswordToggle, ReactiveFormsModule, RouterLink, FocusFormError],
  templateUrl: './login.html',
  styleUrl: './account-form.css',
})
export class Login {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly untilDestroyed = takeUntilDestroyed();

  protected readonly form = inject(FormBuilder).nonNullable.group({ email: '', password: '' });
  protected readonly pending = signal(false);
  protected readonly error = signal<ReturnType<typeof accountError> | null>(null);

  protected login(): void {
    if (this.pending()) return;

    this.pending.set(true);
    this.error.set(null);
    this.auth
      .login(this.form.getRawValue())
      .pipe(
        this.untilDestroyed,
        finalize(() => this.pending.set(false)),
      )
      .subscribe({
        next: () => void this.router.navigateByUrl('/'),
        error: (error: unknown) => {
          this.error.set(accountError(error, Object.keys(this.form.controls)));
        },
      });
  }
}
