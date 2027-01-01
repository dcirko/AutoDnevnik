import { AccessNotice } from '../access-notice';
import { Component, computed, effect, inject, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { switchMap } from 'rxjs';
import { VehicleService, vehicleState } from './vehicle.service';
import { VehicleRecords } from './vehicle-records';
import { VehicleDashboard } from './vehicle-dashboard';
import { sections } from './vehicle-sections';

@Component({
  imports: [AccessNotice, VehicleRecords, VehicleDashboard, RouterLink],
  templateUrl: './vehicle-section.html',
})
export class VehicleSection {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly vehicles = inject(VehicleService);
  private readonly params = toSignal(this.route.queryParamMap, { requireSync: true });
  protected readonly section = sections.find(
    (item) => this.route.snapshot.routeConfig?.path === 'vozila/' + item.path,
  );
  protected readonly refresh = signal(0);
  protected readonly list = toSignal(
    toObservable(this.refresh).pipe(switchMap(() => vehicleState(this.vehicles.list()))),
    { initialValue: { status: 'loading' } as const },
  );
  protected readonly selected = computed(() => {
    const list = this.list();
    if (list.status !== 'ready') return [];
    const id = this.params().get('vozilo');
    return id ? list.value.filter((vehicle) => String(vehicle.id) === id) : list.value.slice(0, 1);
  });
  protected readonly quick = computed(() => this.params().get('unos') === '1');

  constructor() {
    effect(() => {
      const vehicle = this.selected()[0];
      if (vehicle && !this.params().get('vozilo')) {
        void this.router.navigate([], {
          relativeTo: this.route,
          queryParams: { vozilo: vehicle.id },
          queryParamsHandling: 'merge',
          replaceUrl: true,
        });
      }
    });
  }

  protected change(id: string) {
    void this.router.navigate([], { relativeTo: this.route, queryParams: { vozilo: id } });
  }
}
