import { NgTemplateOutlet } from '@angular/common';
import {
  afterNextRender,
  Component,
  DestroyRef,
  ElementRef,
  inject,
  Injector,
  signal,
} from '@angular/core';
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
import {
  bodyTypes,
  countries,
  driveTypes,
  emissionStandards,
  horsepower,
  kilowatts,
  transmissions,
} from './vehicle-options';

type Field = {
  key: keyof VehicleInput | 'power_ks';
  label: string;
  type?: 'date' | 'number';
  length?: number;
  min?: number;
  max?: number;
  options?: [string, string][];
  otherFor?: 'body_type' | 'transmission' | 'emission_standard';
  combustionOnly?: boolean;
};

@Component({
  imports: [NgTemplateOutlet, ReactiveFormsModule, RouterLink],
  templateUrl: './vehicle-form.html',
})
export class VehicleForm {
  private readonly auth = inject(AuthService);
  private readonly vehicles = inject(VehicleService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly refresh = new Subject<void>();
  protected readonly pending = signal(false);
  protected readonly error = signal<ReturnType<typeof vehicleError> | null>(null);
  private readonly injector = inject(Injector);
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef);
  protected readonly countries = countries;
  protected readonly groups: { title: string; fields: Field[] }[] = [
    {
      title: 'Osnovni podaci',
      fields: [
        { key: 'name', label: 'Naziv', length: 100 },
        { key: 'make', label: 'Marka', length: 80 },
        { key: 'model', label: 'Model', length: 100 },
        {
          key: 'production_year',
          label: 'Godina proizvodnje',
          min: 1886,
          max: 2100,
          type: 'number',
        },
        { key: 'energy_type', label: 'Vrsta energije', options: Object.entries(energyLabels) },
        {
          key: 'initial_odometer_km',
          label: 'Početna kilometraža (km)',
          min: 0,
          max: 4294967295,
          type: 'number',
        },
      ],
    },
    {
      title: 'Identifikacija i datumi',
      fields: [
        { key: 'vin', label: 'VIN', length: 17 },
        { key: 'license_plate', label: 'Registracijska oznaka', length: 20 },
        { key: 'first_registration_date', label: 'Datum prve registracije', type: 'date' },
        { key: 'model_year', label: 'Modelna godina', min: 1886, max: 2100, type: 'number' },
      ],
    },
    {
      title: 'Izvedba vozila',
      fields: [
        { key: 'generation', label: 'Generacija', length: 80 },
        { key: 'body_type', label: 'Karoserija', options: Object.entries(bodyTypes) },
        { key: 'body_type_other', label: 'Druga karoserija', otherFor: 'body_type', length: 80 },
        { key: 'production_country', label: 'Država proizvodnje' },
      ],
    },
    {
      title: 'Motor i prijenos',
      fields: [
        { key: 'power_kw', label: 'Snaga (kW)', min: 0.01, max: 9999.99, type: 'number' },
        { key: 'power_ks', label: 'Snaga (KS)', type: 'number' },
        { key: 'engine_code', label: 'Oznaka motora', length: 80 },
        {
          key: 'displacement_cc',
          label: 'Obujam (cm³)',
          min: 1,
          max: 4294967295,
          type: 'number',
          combustionOnly: true,
        },
        {
          key: 'emission_standard',
          label: 'Emisijski standard',
          options: Object.entries(emissionStandards),
          combustionOnly: true,
        },
        {
          key: 'emission_standard_other',
          label: 'Drugi emisijski standard',
          otherFor: 'emission_standard',
          length: 80,
          combustionOnly: true,
        },
        { key: 'transmission', label: 'Vrsta mjenjača', options: Object.entries(transmissions) },
        { key: 'transmission_other', label: 'Drugi mjenjač', otherFor: 'transmission', length: 80 },
        { key: 'gear_count', label: 'Broj brzina', min: 1, max: 255, type: 'number' },
        { key: 'drive_type', label: 'Pogonski kotači', options: Object.entries(driveTypes) },
      ],
    },
  ];

  private readonly formBuilder = inject(FormBuilder);
  protected readonly form = this.formBuilder.group({
    name: this.formBuilder.nonNullable.control(''),
    make: this.formBuilder.nonNullable.control(''),
    model: this.formBuilder.nonNullable.control(''),
    production_year: this.formBuilder.control<number | null>(null),
    first_registration_date: this.formBuilder.control<string | null>(null),
    generation: this.formBuilder.control<string | null>(null),
    production_country: this.formBuilder.control<string | null>(null),
    body_type: this.formBuilder.control<Vehicle['body_type']>(null),
    body_type_other: this.formBuilder.control<string | null>(null),
    engine_code: this.formBuilder.control<string | null>(null),
    power_kw: this.formBuilder.control<number | null>(null),
    power_ks: this.formBuilder.control<number | null>(null),
    displacement_cc: this.formBuilder.control<number | null>(null),
    emission_standard: this.formBuilder.control<Vehicle['emission_standard']>(null),
    emission_standard_other: this.formBuilder.control<string | null>(null),
    transmission: this.formBuilder.control<Vehicle['transmission']>(null),
    transmission_other: this.formBuilder.control<string | null>(null),
    gear_count: this.formBuilder.control<number | null>(null),
    drive_type: this.formBuilder.control<Vehicle['drive_type']>(null),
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
          const vehicle = state.value;
          this.form.reset(
            vehicle
              ? {
                  ...vehicle,
                  production_country:
                    countries.find((country) => country.code === vehicle.production_country)
                      ?.name ?? null,
                  power_ks: horsepower(vehicle.power_kw),
                }
              : undefined,
            { emitEvent: false },
          );
          this.form.updateValueAndValidity();
        }
      }),
    ),
    { requireSync: true },
  );

  protected readonly values = toSignal(this.form.valueChanges, { initialValue: this.form.value });

  constructor() {
    const { power_kw, power_ks } = this.form.controls;
    power_kw.valueChanges
      .pipe(takeUntilDestroyed())
      .subscribe((kw) => power_ks.setValue(horsepower(kw), { emitEvent: false }));
    power_ks.valueChanges
      .pipe(takeUntilDestroyed())
      .subscribe((ks) => power_kw.setValue(kilowatts(ks), { emitEvent: false }));
  }

  protected populated(fields: Field[], vehicle: Vehicle | null) {
    return vehicle !== null && fields.some(({ key }) => key !== 'power_ks' && vehicle[key] != null);
  }

  private showError(failure: ReturnType<typeof vehicleError>) {
    this.error.set(failure);
    afterNextRender(
      () => {
        const invalid =
          this.element.nativeElement.querySelectorAll<HTMLElement>('[aria-invalid="true"]');
        invalid.forEach((control) => control.closest('details')?.setAttribute('open', ''));
        invalid[0]?.focus();
      },
      { injector: this.injector },
    );
  }

  protected save(): void {
    const state = this.vehicle();
    if (state.status !== 'ready' || this.pending()) return;

    const { power_ks, ...input } = this.form.getRawValue();
    const countryName = input.production_country?.trim().toLocaleLowerCase('hr');
    const country = countries.find((item) => item.name.toLocaleLowerCase('hr') === countryName);
    if (countryName && !country) {
      this.showError({
        message: 'Provjeri unesene podatke.',
        fields: { production_country: 'Odaberi državu iz popisa.' },
        missing: false,
        signIn: false,
      });
      return;
    }
    input.production_country = country?.code ?? null;
    if (input.energy_type === 'electricity') {
      input.displacement_cc = null;
      input.emission_standard = null;
    }
    if (input.body_type !== 'other') input.body_type_other = null;
    if (input.transmission !== 'other') input.transmission_other = null;
    if (input.emission_standard !== 'other') input.emission_standard_other = null;
    const existing = state.value;
    const changes: Partial<VehicleInput> = existing
      ? Object.fromEntries(
          this.groups
            .flatMap((group) => group.fields)
            .flatMap(({ key }) =>
              key !== 'power_ks' && input[key] !== existing[key] ? [[key, input[key]]] : [],
            ),
        )
      : input;
    const request: Observable<Vehicle> = existing
      ? this.vehicles.update(existing.id, changes)
      : this.vehicles.create(input);
    this.error.set(null);
    this.pending.set(true);
    request
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.pending.set(false)),
      )
      .subscribe({
        next: (vehicle) =>
          void this.router.navigate(['/vozila', vehicle.id], { state: { vehicleSaved: true } }),
        error: (error: unknown) =>
          this.showError(vehicleError(error, Object.keys(this.form.controls))),
      });
  }
}
