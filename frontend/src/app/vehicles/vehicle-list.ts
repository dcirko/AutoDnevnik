import { AccessNotice } from '../access-notice';
import { Notification } from '../notification';
import { DecimalPipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { startWith, Subject, switchMap } from 'rxjs';
import { energyLabels, VehicleService, vehicleState } from './vehicle.service';
import { VehiclePhoto } from './vehicle-photo';

@Component({
  imports: [AccessNotice, Notification, RouterLink, DecimalPipe, VehiclePhoto],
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
}
