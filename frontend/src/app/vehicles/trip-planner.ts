import { ReactiveFormsModule } from '@angular/forms';
import { ListPages, LocalList } from '../list-pages';
import { AccessNotice } from '../access-notice';
import { Notification } from '../notification';
import { Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { combineLatest, finalize, map, of, startWith, Subject, switchMap, tap } from 'rxjs';
import { VehicleService, vehicleError, vehicleState, energyLabels } from './vehicle.service';
import { SavedTrip, TripService } from './trip.service';
import { TripEditor } from './trip-editor';
import { TripResult } from './trip-result';
import { EuroPipe } from './euro.pipe';

@Component({
  imports: [
    ListPages,
    ReactiveFormsModule,
    AccessNotice,
    Notification,
    RouterLink,
    TripEditor,
    TripResult,
    EuroPipe,
  ],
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
  protected readonly browsing = new LocalList();
  protected readonly state = toSignal(
    combineLatest([
      this.route.queryParamMap.pipe(tap(() => this.browsing.filters.reset())),
      this.refresh.pipe(startWith(undefined)),
    ]).pipe(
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

  protected readonly visible = computed(() => {
    const state = this.state();
    const { q, sort } = this.browsing.criteria();
    const matches = (state.status === 'ready' ? state.value.plans : []).filter((plan) =>
      plan.name.toLocaleLowerCase('hr').includes(q),
    );
    if (sort === 'name')
      matches.sort((a, b) => a.name.localeCompare(b.name, 'hr', { numeric: true }));
    if (sort === 'amount_asc') matches.sort((a, b) => Number(a.total_eur) - Number(b.total_eur));
    if (sort === 'amount_desc') matches.sort((a, b) => Number(b.total_eur) - Number(a.total_eur));
    return this.browsing.paginate(matches);
  });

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
    this.browsing.filters.reset();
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
