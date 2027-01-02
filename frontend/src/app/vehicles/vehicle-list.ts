import { ReactiveFormsModule } from '@angular/forms';
import { ListPages, LocalList } from '../list-pages';
import { AccessNotice } from '../access-notice';
import { Notification } from '../notification';
import { DecimalPipe } from '@angular/common';
import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { startWith, Subject, switchMap } from 'rxjs';
import { energyLabels, VehicleService, vehicleState } from './vehicle.service';
import { VehiclePhoto } from './vehicle-photo';

@Component({
  imports: [
    ListPages,
    ReactiveFormsModule,
    AccessNotice,
    Notification,
    RouterLink,
    DecimalPipe,
    VehiclePhoto,
  ],
  templateUrl: './vehicle-list.html',
})
export class VehicleList {
  private readonly vehicles = inject(VehicleService);
  protected readonly refresh = new Subject<void>();
  protected readonly energyLabels = energyLabels;
  protected readonly deleted =
    inject(Router).currentNavigation()?.extras.state?.['vehicleDeleted'] === true;
  protected readonly list = toSignal(
    this.refresh.pipe(
      startWith(undefined),
      switchMap(() => vehicleState(this.vehicles.list())),
    ),
    { requireSync: true },
  );
  protected readonly browsing = new LocalList();
  protected readonly visible = computed(() => {
    const list = this.list();
    const { q, filter, sort } = this.browsing.criteria();
    const matches = (list.status === 'ready' ? list.value : []).filter(
      (vehicle) =>
        (!filter || vehicle.energy_type === filter) &&
        [vehicle.name, vehicle.make, vehicle.model, vehicle.license_plate]
          .join(' ')
          .toLocaleLowerCase('hr')
          .includes(q),
    );
    if (sort === 'name')
      matches.sort((a, b) => a.name.localeCompare(b.name, 'hr', { numeric: true }));
    if (sort === 'km_desc') matches.sort((a, b) => b.current_odometer_km - a.current_odometer_km);
    if (sort === 'km_asc') matches.sort((a, b) => a.current_odometer_km - b.current_odometer_km);
    return this.browsing.paginate(matches, 12);
  });
}
