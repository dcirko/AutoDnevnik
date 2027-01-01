import { AccessNotice } from '../access-notice';
import { NgTemplateOutlet } from '@angular/common';
import {
  afterNextRender,
  Component,
  DestroyRef,
  ElementRef,
  inject,
  Injector,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import {
  combineLatest,
  finalize,
  map,
  Observable,
  of,
  startWith,
  Subject,
  switchMap,
  tap,
} from 'rxjs';
import { Icon } from '../icon';
import { DiscardDialog } from '../discard-dialog';
import { VehiclePhoto } from './vehicle-photo';
import { preparePhoto } from './prepare-photo';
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
  vinManufacturer,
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
  placeholder?: string;
  length?: number;
  min?: number;
  max?: number;
  options?: [string, string][];
  otherFor?: 'body_type' | 'transmission' | 'emission_standard';
  combustionOnly?: boolean;
};

@Component({
  imports: [
    AccessNotice,
    Icon,
    DiscardDialog,
    NgTemplateOutlet,
    ReactiveFormsModule,
    RouterLink,
    VehiclePhoto,
  ],
  templateUrl: './vehicle-form.html',
  styleUrl: './vehicle-form.css',
})
export class VehicleForm {
  private readonly auth = inject(AuthService);
  private readonly vehicles = inject(VehicleService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);
  private readonly discard = viewChild.required(DiscardDialog);
  canLeave() {
    return (
      !this.auth.account() ||
      (!this.form.dirty && this.photo() === undefined && !this.preparing()) ||
      this.discard().confirm()
    );
  }
  protected readonly refresh = new Subject<void>();
  protected readonly pending = signal(false);
  protected readonly preparing = signal(false);
  protected readonly photoError = signal('');
  protected readonly preview = signal<string | null>(null);
  protected readonly savedProfile = signal<Vehicle | null>(null);
  protected readonly photo = signal<File | null | undefined>(undefined);
  protected readonly error = signal<ReturnType<typeof vehicleError> | null>(null);
  private readonly injector = inject(Injector);
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef);
  protected readonly vinManufacturer = vinManufacturer;
  protected readonly groups: { title: string; fields: Field[] }[] = [
    {
      title: 'Osnovni podaci',
      fields: [
        { key: 'name', placeholder: 'Npr. Moj auto', label: 'Naziv', length: 100 },
        { key: 'make', placeholder: 'Npr. Opel', label: 'Marka', length: 80 },
        { key: 'model', placeholder: 'Npr. Corsa', label: 'Model', length: 100 },
        {
          key: 'production_year',
          placeholder: 'GGGG',
          label: 'Godina proizvodnje',
          min: 1886,
          max: 2100,
          type: 'number',
        },
        { key: 'energy_type', label: 'Vrsta energije', options: Object.entries(energyLabels) },
        {
          key: 'initial_odometer_km',
          placeholder: 'Npr. 42000',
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
          this.setPhoto(undefined);
          this.savedProfile.set(null);
          this.error.set(null);
          const vehicle = state.value;
          this.form.reset(
            vehicle
              ? {
                  ...vehicle,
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
    this.destroyRef.onDestroy(() => this.setPhoto(undefined));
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
        (
          invalid[0] ?? this.element.nativeElement.querySelector<HTMLElement>('[role="alert"]')
        )?.focus();
      },
      { injector: this.injector },
    );
  }

  protected setPhoto(file: File | null | undefined) {
    const old = this.preview();
    if (old) URL.revokeObjectURL(old);
    this.photoError.set('');
    this.preview.set(file ? URL.createObjectURL(file) : null);
    this.photo.set(file);
  }

  protected async choosePhoto(files: FileList | null) {
    if (!files?.length || this.pending() || this.preparing()) return;
    this.preparing.set(true);
    const state = this.vehicle();
    try {
      if (files.length !== 1) throw new Error('count');
      const file = await preparePhoto(files[0]);
      if (!this.destroyRef.destroyed && state === this.vehicle()) this.setPhoto(file);
    } catch {
      this.photoError.set('Odaberi jednu ispravnu JPG, PNG ili WebP fotografiju.');
    } finally {
      this.preparing.set(false);
    }
  }

  protected save(): void {
    const state = this.vehicle();
    if (state.status !== 'ready' || this.pending() || this.preparing()) return;

    const { power_ks, ...input } = this.form.getRawValue();
    if (input.energy_type === 'electricity') {
      input.displacement_cc = null;
      input.emission_standard = null;
    }
    if (input.body_type !== 'other') input.body_type_other = null;
    if (input.transmission !== 'other') input.transmission_other = null;
    if (input.emission_standard !== 'other') input.emission_standard_other = null;
    const existing = this.savedProfile() ?? state.value;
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
      ? Object.keys(changes).length
        ? this.vehicles.update(existing.id, changes)
        : of(existing)
      : this.vehicles.create(input);
    const photo = this.photo();
    let savingPhoto = false;
    this.error.set(null);
    this.pending.set(true);
    request
      .pipe(
        switchMap((vehicle) => {
          if (photo === undefined) return of(vehicle);
          this.savedProfile.set(vehicle);
          savingPhoto = true;
          return this.vehicles.savePhoto(vehicle.id, photo).pipe(map(() => vehicle));
        }),
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.pending.set(false)),
      )
      .subscribe({
        next: (vehicle) => {
          this.form.markAsPristine();
          this.setPhoto(undefined);
          void this.router.navigate(['/vozila', vehicle.id], { state: { vehicleSaved: true } });
        },
        error: (error: unknown) => {
          const failure = vehicleError(
            error,
            savingPhoto ? ['file'] : Object.keys(this.form.controls),
          );
          if (savingPhoto) {
            failure.message =
              'Vozilo je spremljeno, ali promjena fotografije nije uspjela. ' +
              (failure.fields['file'] ?? failure.message);
          }
          this.showError(failure);
        },
      });
  }
}
