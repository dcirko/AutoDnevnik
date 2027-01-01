import { Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { AuthService } from '../auth/auth.service';
import { accountError } from '../auth/account-error';
import { PasswordRules } from '../auth/password-rules';
import { Icon } from '../icon';
import { PasswordToggle } from '../auth/password-toggle';
import { FocusFormError } from '../focus-form-error';

@Component({
  selector: 'app-registration',
  imports: [Icon, PasswordToggle, PasswordRules, ReactiveFormsModule, RouterLink, FocusFormError],
  templateUrl: './registration.html',
  styleUrl: '../auth/account-form.css',
})
export class Registration {
  private readonly auth = inject(AuthService);
  private readonly untilDestroyed = takeUntilDestroyed();

  protected readonly form = inject(FormBuilder).nonNullable.group({
    name: '',
    email: '',
    password: '',
    password_confirmation: '',
  });
  protected readonly pending = signal(false);
  protected readonly registered = signal(false);
  protected readonly errorMessage = signal('');
  protected readonly fieldErrors = signal<Record<string, string>>({});

  protected register(): void {
    if (this.pending()) return;

    const account = this.form.getRawValue();
    this.pending.set(true);
    this.errorMessage.set('');
    this.fieldErrors.set({});

    this.auth
      .register(account)
      .pipe(
        this.untilDestroyed,
        finalize(() => this.pending.set(false)),
      )
      .subscribe({
        next: () => {
          this.form.reset();
          this.registered.set(true);
        },
        error: (error: unknown) => {
          const details = accountError(error, Object.keys(this.form.controls));
          this.errorMessage.set(details.message);
          this.fieldErrors.set(details.fields);
        },
      });
  }
}
