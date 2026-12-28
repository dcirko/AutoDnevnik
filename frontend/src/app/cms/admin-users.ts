import {
  Component,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService, roleNames } from '../auth/auth.service';
import { combineLatest, finalize, startWith, Subject, switchMap, tap } from 'rxjs';
import { AdminService, AdminUser, AdminUserChanges } from './admin.service';
import { cmsError, cmsState } from './cms.service';

@Component({
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './admin-users.html',
})
export class AdminUsers {
  private readonly admin = inject(AdminService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly roleSelect = viewChild<ElementRef<HTMLSelectElement>>('roleSelect');
  protected readonly roleNames = roleNames;
  protected readonly account = inject(AuthService).account;
  protected readonly filters = new FormGroup({ q: new FormControl('', { nonNullable: true }) });
  protected readonly form = new FormGroup({
    role: new FormControl<AdminUser['role']>('user', { nonNullable: true }),
    is_active: new FormControl(true, { nonNullable: true }),
  });
  protected readonly editing = signal<AdminUser | null>(null);
  protected readonly pending = signal(false);
  protected readonly error = signal<ReturnType<typeof cmsError> | null>(null);
  protected readonly success = signal('');
  protected readonly refresh = new Subject<void>();
  protected readonly users = toSignal(
    combineLatest([
      this.route.queryParamMap.pipe(
        tap((params) => {
          this.filters.controls.q.setValue(params.get('q') ?? '');
          this.cancelEdit();
          this.success.set('');
        }),
      ),
      this.refresh.pipe(startWith(undefined)),
    ]).pipe(
      switchMap(([params]) =>
        cmsState(this.admin.users(params.get('q') ?? '', params.get('page') ?? '1')),
      ),
    ),
    { requireSync: true },
  );

  constructor() {
    effect(() => this.roleSelect()?.nativeElement.focus());
  }

  protected search(): void {
    if (this.pending()) return;
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { q: this.filters.controls.q.value.trim() || null },
    });
  }

  protected edit(user: AdminUser): void {
    this.error.set(null);
    this.success.set('');
    this.form.reset({ role: user.role, is_active: user.is_active });
    this.editing.set(user);
  }

  protected cancelEdit(): void {
    this.editing.set(null);
    this.error.set(null);
  }

  protected save(): void {
    const user = this.editing();
    if (!user || this.pending()) return;
    const { role, is_active } = this.form.getRawValue();
    const changes: AdminUserChanges = {};
    if (role !== user.role) changes.role = role;
    if (is_active !== user.is_active) changes.is_active = is_active;
    if (Object.keys(changes).length === 0) {
      this.cancelEdit();
      return;
    }

    this.error.set(null);
    this.pending.set(true);
    this.admin
      .updateUser(user.id, changes)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.pending.set(false)),
      )
      .subscribe({
        next: () => {
          this.cancelEdit();
          this.success.set('Pristup je ažuriran.');
          this.refresh.next();
        },
        error: (error: unknown) => this.error.set(cmsError(error, ['role', 'is_active'])),
      });
  }
}
