import { Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { combineLatest, finalize, map, Observable, startWith, Subject, switchMap, tap } from 'rxjs';
import { AuthService } from '../auth/auth.service';
import {
  energyLabels,
  Vehicle,
  VehicleInput,
  vehicleError,
  VehicleService,
  vehicleState,
} from './vehicle.service';

@Component({
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './vehicle-form.html',
})
export class VehicleForm {
  private readonly auth = inject(AuthService);
  private readonly vehicles = inject(VehicleService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly untilDestroyed = takeUntilDestroyed<Vehicle>();
  protected readonly refresh = new Subject<void>();
  protected readonly pending = signal(false);
  protected readonly error = signal<ReturnType<typeof vehicleError> | null>(null);
  protected readonly energyOptions = Object.entries(energyLabels);
  protected readonly fields = [
    { key: 'name', label: 'Naziv', length: 100, required: true },
    { key: 'make', label: 'Marka', length: 80, required: true },
    { key: 'model', label: 'Model', length: 100, required: true },
    { key: 'model_year', label: 'Modelna godina', min: 1886, max: 2100, required: true },
    { key: 'energy_type', label: 'Pogon', required: true },
    {
      key: 'initial_odometer_km',
      label: 'Početna kilometraža (km)',
      min: 0,
      max: 4294967295,
      required: true,
    },
    { key: 'vin', label: 'VIN (opcionalno)', length: 17, required: false },
    {
      key: 'license_plate',
      label: 'Registracijska oznaka (opcionalno)',
      length: 20,
      required: false,
    },
  ] as const;

  private readonly formBuilder = inject(FormBuilder);
  protected readonly form = this.formBuilder.group({
    name: this.formBuilder.nonNullable.control(''),
    make: this.formBuilder.nonNullable.control(''),
    model: this.formBuilder.nonNullable.control(''),
    model_year: this.formBuilder.control<number | null>(null),
    energy_type: this.formBuilder.nonNullable.control<VehicleInput['energy_type']>(''),
    initial_odometer_km: this.formBuilder.control<number | null>(null),
    vin: this.formBuilder.control<string | null>(null),
    license_plate: this.formBuilder.control<string | null>(null),
  });

  protected readonly editing = this.route.snapshot.paramMap.has('id');
  protected readonly vehicle = toSignal(
    combineLatest([this.route.paramMap, this.refresh.pipe(startWith(undefined))]).pipe(
      switchMap(([params]) => {
        const id = params.get('id');
        return vehicleState(id ? this.vehicles.detail(id) : this.auth.me().pipe(map(() => null)));
      }),
      tap((state) => {
        if (state.status === 'ready') {
          this.error.set(null);
          this.form.reset(state.value ?? undefined);
        }
      }),
    ),
    { requireSync: true },
  );

  protected save(): void {
    const state = this.vehicle();
    if (state.status !== 'ready' || this.pending()) return;

    const input = this.form.getRawValue();
    const existing = state.value;
    const changes: Partial<VehicleInput> = existing
      ? Object.fromEntries(
          this.fields
            .filter(({ key }) => input[key] !== existing[key])
            .map(({ key }) => [key, input[key]]),
        )
      : input;
    const request: Observable<Vehicle> = existing
      ? this.vehicles.update(existing.id, changes)
      : this.vehicles.create(input);
    this.error.set(null);
    this.pending.set(true);
    request
      .pipe(
        this.untilDestroyed,
        finalize(() => this.pending.set(false)),
      )
      .subscribe({
        next: (vehicle) =>
          void this.router.navigate(['/vozila', vehicle.id], { state: { vehicleSaved: true } }),
        error: (error: unknown) =>
          this.error.set(vehicleError(error, Object.keys(this.form.controls))),
      });
  }
}
