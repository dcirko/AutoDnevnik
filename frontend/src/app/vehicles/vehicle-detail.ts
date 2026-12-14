import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { combineLatest, finalize, startWith, Subject, switchMap } from 'rxjs';
import {
  bodyTypes,
  countries,
  driveTypes,
  emissionStandards,
  horsepower,
  transmissions,
} from './vehicle-options';
import {
  energyLabels,
  Vehicle,
  vehicleError,
  VehicleService,
  vehicleState,
} from './vehicle.service';
import { VehicleDashboard } from './vehicle-dashboard';

@Component({
  imports: [VehicleDashboard, DatePipe, DecimalPipe, RouterLink],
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

  protected readonly horsepower = horsepower;

  protected technicalDetails(vehicle: Vehicle) {
    const { body_type, drive_type, emission_standard } = vehicle;
    return [
      ['Generacija', vehicle.generation],
      [
        'Karoserija',
        body_type === 'other' ? vehicle.body_type_other : body_type && bodyTypes[body_type],
      ],
      [
        'Država proizvodnje',
        countries.find((country) => country.code === vehicle.production_country)?.name,
      ],
      ['Oznaka motora', vehicle.engine_code],
      [
        'Obujam',
        vehicle.displacement_cc ? vehicle.displacement_cc.toLocaleString('hr-HR') + ' cm³' : null,
      ],
      [
        'Emisijski standard',
        emission_standard === 'other'
          ? vehicle.emission_standard_other
          : emission_standard && emissionStandards[emission_standard],
      ],
      ['Broj brzina', vehicle.gear_count],
      ['Pogonski kotači', drive_type && driveTypes[drive_type]],
    ].filter(([, value]) => value);
  }

  protected readonly transmissions = transmissions;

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
