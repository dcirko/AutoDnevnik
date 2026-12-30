import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import {
  Component,
  DestroyRef,
  OnInit,
  computed,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { finalize } from 'rxjs';
import { Vehicle, vehicleError } from './vehicle.service';
import { VehicleRecordsService } from './vehicle-records.service';
import {
  Catalog,
  Direction,
  Estimate,
  SavedTrip,
  Section,
  TripInput,
  TripService,
  tollExamples,
} from './trip.service';
import { TripResult } from './trip-result';
import { EuroPipe } from './euro.pipe';

interface Leg extends Direction {
  free: boolean;
}

function leg(value?: Direction): Leg {
  return { km: value?.km ?? '', tolls: value?.tolls ?? [], free: value?.tolls.length === 0 };
}

function decimal(value: string) {
  return value.trim().replace(',', '.');
}

function direction({ km, tolls }: Leg): Direction {
  return {
    km: decimal(km),
    tolls: tolls.map((item) =>
      'entry' in item ? item : { ...item, amount_eur: decimal(item.amount_eur) },
    ),
  };
}

@Component({
  selector: 'app-trip-editor',
  imports: [FormsModule, EuroPipe, DatePipe, TripResult],
  templateUrl: './trip-editor.html',
  styleUrl: './trip-editor.css',
})
export class TripEditor implements OnInit {
  readonly vehicle = input.required<Vehicle>();
  readonly original = input.required<SavedTrip | null>();
  readonly saved = output<SavedTrip>();
  readonly cancelled = output<void>();
  private readonly trips = inject(TripService);
  private readonly records = inject(VehicleRecordsService);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly busy = signal(false);
  protected readonly loading = signal(false);
  protected readonly catalog = signal<Catalog | null>(null);
  protected readonly catalogError = signal('');
  protected readonly error = signal('');
  protected readonly suggestion = signal('');
  protected readonly preview = signal<Estimate | null>(null);
  protected readonly directions = ['outbound', 'return'] as const;
  protected readonly labels = { outbound: 'Odlazak', return: 'Povratak' };
  protected readonly categories = Object.entries(tollExamples);
  protected readonly category = signal('');
  private readonly sections = computed(() => {
    const category = this.category();
    const grouped = new Map<string, Catalog['sections']>();
    for (const section of this.catalog()?.sections ?? []) {
      if (!section.prices[category]) continue;
      const exits = grouped.get(section.entry) ?? [];
      exits.push(section);
      grouped.set(section.entry, exits);
    }
    for (const exits of grouped.values()) {
      exits.sort((a, b) => a.exit.localeCompare(b.exit, 'hr'));
    }
    return grouped;
  });
  protected readonly entries = computed(() =>
    [...this.sections().keys()].sort((a, b) => a.localeCompare(b, 'hr')),
  );
  protected draft: TripInput & { outbound: Leg; return: Leg } = {
    name: '',
    origin: '',
    destination: '',
    unit: 'l',
    consumption: '',
    unit_price_eur: '',
    outbound: leg(),
    return: leg(),
    extras: [],
  };
  protected mode: 'one' | 'same' | 'different' = 'one';

  protected reversed(): Leg {
    const { km, tolls, free } = this.draft.outbound;
    return {
      km,
      free,
      tolls: tolls
        .slice()
        .reverse()
        .map((toll) =>
          'entry' in toll ? { entry: toll.exit, exit: toll.entry, highway: toll.highway } : toll,
        ),
    };
  }

  private matchesReturn(saved: Direction) {
    const reversed = this.reversed();
    return (
      saved.km === reversed.km &&
      saved.tolls.length === reversed.tolls.length &&
      saved.tolls.every((item, i) => {
        const other = reversed.tolls[i];
        return 'entry' in item
          ? 'entry' in other && this.sameSection(item, other)
          : 'description' in other &&
              item.description === other.description &&
              item.amount_eur === other.amount_eur;
      })
    );
  }

  ngOnInit() {
    const saved = this.original();
    const vehicle = this.vehicle();
    const unit = vehicle.energy_type === 'electricity' ? 'kWh' : 'l';
    this.draft.unit = unit;
    if (saved) {
      const input = structuredClone(saved.input);
      this.draft = {
        ...input,
        unit,
        outbound: leg(input.outbound),
        return: leg(input.return),
      };
      this.mode = !input.return ? 'one' : this.matchesReturn(input.return) ? 'same' : 'different';
      this.category.set(input.category ?? '');
      if (saved.energy_type !== vehicle.energy_type) {
        this.draft.consumption = '';
        this.draft.unit_price_eur = '';
        this.suggestion.set('Pogon vozila se promijenio. Unesi novu potrošnju i cijenu.');
      }
      if (saved.source) this.loadCatalog();
    } else if (unit === 'l') {
      this.suggestion.set('Provjeravam prosjek potrošnje…');
      this.records
        .dashboard(vehicle.id, { from: '', to: '' })
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe({
          next: ({ litres_per_100_km: average }) => {
            this.suggestion.set(
              average
                ? 'Prosjek od punog do punog spremnika iznosi ' +
                    average.toLocaleString('hr-HR') +
                    ' l/100 km. Možeš ga promijeniti.'
                : 'Nema prosjeka iz točenja. Upiši potrošnju.',
            );
            if (average && !this.draft.consumption)
              this.draft.consumption = String(average).replace('.', ',');
          },
          error: () => this.suggestion.set('Prosjek nije dostupan. Upiši potrošnju.'),
        });
    }
  }

  protected loadCatalog() {
    if (this.loading()) return;
    this.loading.set(true);
    this.catalogError.set('');
    this.trips
      .catalog(this.vehicle().id)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.loading.set(false)),
      )
      .subscribe({
        next: (catalog) => this.catalog.set(catalog),
        error: () =>
          this.catalogError.set(
            'Cjenik nije dostupan. Ponovi dohvat ili ukloni HAC dionicu i dodaj ručnu cestarinu.',
          ),
      });
  }

  protected needsDistanceCheck(km: string) {
    return Number(decimal(km)) >= 10_000;
  }

  protected addToll(leg: Leg, hac: boolean) {
    leg.free = false;
    leg.tolls.push(
      hac ? { entry: '', exit: '', highway: '' } : { description: '', amount_eur: '' },
    );
    if (hac && !this.catalog()) this.loadCatalog();
  }

  protected exits(entry: string) {
    return this.sections().get(entry) ?? [];
  }

  protected usesHac() {
    return this.directions.some(
      (key) =>
        (key === 'outbound' || this.mode === 'different') &&
        this.draft[key].tolls.some((item) => 'entry' in item),
    );
  }

  protected sameSection(a: Section | null, b: Section | null) {
    return a?.entry === b?.entry && a?.exit === b?.exit && a?.highway === b?.highway;
  }

  protected selectExit(toll: Section, section: Section | null) {
    toll.exit = section?.exit ?? '';
    toll.highway = section?.highway ?? '';
  }

  protected price(toll: Section) {
    return this.exits(toll.entry).find((section) => this.sameSection(section, toll))?.prices[
      this.category()
    ];
  }

  protected calculate() {
    if (this.busy() || (this.loading() && this.usesHac())) return;
    const plan = this.draft;
    const returning =
      this.mode === 'same' ? this.reversed() : this.mode === 'different' ? plan.return : null;
    for (const key of this.directions) {
      const leg = key === 'outbound' ? plan.outbound : returning;
      if (!leg) continue;
      if (!leg.free && !leg.tolls.length) {
        this.error.set(this.labels[key] + ' – dodaj dionicu ili odaberi vožnju bez cestarine.');
        return;
      }
      if (leg.tolls.some((item) => 'entry' in item && !this.price(item))) {
        this.error.set(
          key === 'return' && this.mode === 'same'
            ? 'Povratak – nema cijene za obrnutu dionicu. Odaberi drugu rutu i unesi cestarinu ručno.'
            : this.labels[key] + ' – odaberi skupinu i dostupnu dionicu ili unesi cestarinu ručno.',
        );
        return;
      }
    }
    const input: TripInput = {
      name: plan.name,
      origin: plan.origin,
      destination: plan.destination,
      unit: plan.unit,
      consumption: decimal(plan.consumption),
      unit_price_eur: decimal(plan.unit_price_eur),
      outbound: direction(plan.outbound),
      extras: plan.extras.map((item) => ({ ...item, amount_eur: decimal(item.amount_eur) })),
    };
    if (this.category()) input.category = this.category();
    if (returning) input.return = direction(returning);
    this.busy.set(true);
    this.error.set('');
    this.trips
      .estimate(this.vehicle().id, input)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.busy.set(false)),
      )
      .subscribe({
        next: (estimate) => this.preview.set(estimate),
        error: (error: unknown) => this.failed(error),
      });
  }

  protected save(estimate: Estimate) {
    if (this.busy()) return;
    this.busy.set(true);
    this.error.set('');
    this.trips
      .save(this.vehicle().id, this.original()?.id, estimate)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.busy.set(false)),
      )
      .subscribe({
        next: (plan) => this.saved.emit(plan),
        error: (error: unknown) => this.failed(error),
      });
  }

  private failed(error: unknown) {
    this.preview.set(null);
    const fields =
      error instanceof HttpErrorResponse ? Object.keys(error.error?.error?.fields ?? {}) : [];
    const failure = vehicleError(error, fields);
    this.error.set(Object.values(failure.fields)[0] ?? failure.message);
    if (
      error instanceof HttpErrorResponse &&
      this.usesHac() &&
      ([409, 503].includes(error.status) ||
        fields.some(
          (field) =>
            field.includes('.tolls.') &&
            !field.endsWith('.amount_eur') &&
            !field.endsWith('.description'),
        ))
    ) {
      this.catalog.set(null);
      this.catalogError.set('Cjenik treba ponovno dohvatiti. Možeš unijeti i ručnu cestarinu.');
    }
  }
}
