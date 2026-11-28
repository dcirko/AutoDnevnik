import { DecimalPipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { combineLatest, finalize, startWith, Subject, switchMap } from 'rxjs';
import { energyLabels, vehicleError, VehicleService, vehicleState } from './vehicle.service';

@Component({
  imports: [DecimalPipe, RouterLink],
  templateUrl: './vehicle-detail.html',
})
export class VehicleDetail {
  private readonly vehicles = inject(VehicleService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly untilDestroyed = takeUntilDestroyed();
  protected readonly refresh = new Subject<void>();
  protected readonly energyLabels = energyLabels;
  protected readonly saving = signal(false);
  protected readonly deletionError = signal<ReturnType<typeof vehicleError> | null>(null);
  protected readonly saved =
    this.router.currentNavigation()?.extras.state?.['vehicleSaved'] === true;
  protected readonly detail = toSignal(
    combineLatest([this.route.paramMap, this.refresh.pipe(startWith(undefined))]).pipe(
      switchMap(([params]) => vehicleState(this.vehicles.detail(params.get('id') ?? ''))),
    ),
    { requireSync: true },
  );

  protected confirm(dialog: HTMLDialogElement): void {
    this.deletionError.set(null);
    dialog.showModal();
  }

  protected cancelDeletion(event: Event): void {
    if (this.saving()) event.preventDefault();
  }

  protected delete(id: number, dialog: HTMLDialogElement): void {
    if (this.saving()) return;

    this.saving.set(true);
    this.deletionError.set(null);
    this.vehicles
      .delete(id)
      .pipe(
        this.untilDestroyed,
        finalize(() => this.saving.set(false)),
      )
      .subscribe({
        next: () => {
          dialog.close();
          void this.router.navigate(['/vozila'], { state: { vehicleDeleted: true } });
        },
        error: (error: unknown) => this.deletionError.set(vehicleError(error)),
      });
  }
}
