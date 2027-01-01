import { AccessNotice } from '../access-notice';
import { Notification } from '../notification';
import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { combineLatest, finalize, map, of, startWith, Subject, switchMap, tap } from 'rxjs';
import { VehicleService, vehicleError, vehicleState, energyLabels } from './vehicle.service';
import { SavedTrip, TripService } from './trip.service';
import { TripEditor } from './trip-editor';
import { TripResult } from './trip-result';
import { EuroPipe } from './euro.pipe';

@Component({
  imports: [AccessNotice, Notification, RouterLink, TripEditor, TripResult, EuroPipe],
  templateUrl: './trip-planner.html',
  styleUrl: './trip-planner.css',
})
export class TripPlanner {
  private readonly vehicles = inject(VehicleService);
  private readonly trips = inject(TripService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly energyLabels = energyLabels;
  protected readonly refresh = new Subject<void>();
  protected readonly selected = signal<SavedTrip | null>(null);
  protected readonly editing = signal(false);
  protected readonly busy = signal(false);
  protected readonly failure = signal('');
  protected readonly notice = signal('');
  protected readonly state = toSignal(
    combineLatest([this.route.queryParamMap, this.refresh.pipe(startWith(undefined))]).pipe(
      tap(() => this.close()),
      switchMap(([params]) =>
        vehicleState(
          this.vehicles.list().pipe(
            switchMap((vehicles) => {
              const vehicle = vehicles.find((item) => String(item.id) === params.get('vozilo'));
              const plans = vehicle ? this.trips.list(vehicle.id) : of([]);
              return plans.pipe(map((plans) => ({ vehicles, vehicle, plans })));
            }),
          ),
        ),
      ),
    ),
    { requireSync: true },
  );

  protected choose(id: string) {
    void this.router.navigate(['/planer'], { queryParams: { vozilo: id || null } });
  }

  protected close() {
    this.editing.set(false);
    this.selected.set(null);
    this.failure.set('');
    this.notice.set('');
  }

  protected open(vehicle: number, id: number) {
    this.close();
    this.busy.set(true);
    this.trips
      .detail(vehicle, id)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.busy.set(false)),
      )
      .subscribe({
        next: (plan) => this.selected.set(plan),
        error: (error: unknown) => this.failure.set(vehicleError(error).message),
      });
  }

  protected saved(plan: SavedTrip) {
    this.selected.set(plan);
    this.editing.set(false);
    this.notice.set('Plan je spremljen.');
  }

  protected cancelDeletion(event: Event) {
    if (this.busy()) event.preventDefault();
  }

  protected remove(vehicle: number, id: number, dialog: HTMLDialogElement) {
    if (this.busy()) return;
    this.busy.set(true);
    this.failure.set('');
    this.trips
      .delete(vehicle, id)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.busy.set(false)),
      )
      .subscribe({
        next: () => {
          dialog.close();
          this.refresh.next();
          this.notice.set('Plan je obrisan.');
        },
        error: (error: unknown) => this.failure.set(vehicleError(error).message),
      });
  }
}
