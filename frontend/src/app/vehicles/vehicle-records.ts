import { ListPages } from '../list-pages';
import { AccessNotice } from '../access-notice';
import { DatePipe, DecimalPipe, NgTemplateOutlet } from '@angular/common';
import {
  afterNextRender,
  afterRenderEffect,
  Component,
  computed,
  ElementRef,
  inject,
  input,
  OnInit,
  Injector,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed, toObservable, toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { combineLatest, distinctUntilChanged, finalize, map, of, switchMap } from 'rxjs';
import {
  FuelGrade,
  FuelOffer,
  fuelGrades,
  gradeLabels,
  ExpenseCategory,
  expenseCategories,
  RecordFilters,
  RecordKind,
  VehicleRecord,
  VehicleRecordInput,
  VehicleRecordsService,
} from './vehicle-records.service';
import { RecordAttachments } from './record-attachments';
import { CostCharts } from './cost-charts';
import { FuelStations } from './fuel-stations';
import { fuelAmount, fuelQuantity, unitPrice, validPrice, zagrebDate } from './fuel-price';
import { EuroPipe } from './euro.pipe';
import { Vehicle, vehicleError, VehicleService, vehicleState } from './vehicle.service';
import { FocusFormError } from '../focus-form-error';

import { Notification } from '../notification';
import { Icon } from '../icon';
@Component({
  selector: 'app-vehicle-records',
  imports: [
    ListPages,
    AccessNotice,
    Icon,
    Notification,
    RecordAttachments,
    CostCharts,
    EuroPipe,
    FuelStations,
    DatePipe,
    DecimalPipe,
    NgTemplateOutlet,
    ReactiveFormsModule,
    RouterLink,
    FocusFormError,
  ],
  templateUrl: './vehicle-records.html',
})
export class VehicleRecords implements OnInit {
  readonly selected = input<Vehicle>();
  readonly section = input<RecordKind>();
  readonly quick = input(false);

  ngOnInit() {
    const kind = this.section();
    const vehicle = this.selected();
    if (kind && vehicle) {
      this.choose(kind);
      if (this.quick()) this.edit(vehicle);
    }
  }
  private readonly vehicles = inject(VehicleService);
  private readonly records = inject(VehicleRecordsService);
  private readonly route = inject(ActivatedRoute);
  private readonly injector = inject(Injector);
  private readonly untilDestroyed = takeUntilDestroyed();
  private readonly dateField = viewChild<ElementRef<HTMLInputElement>>('dateField');
  private readonly addButton = viewChild<ElementRef<HTMLButtonElement>>('addButton');
  private readonly vehicleId = combineLatest([
    this.route.paramMap,
    toObservable(this.selected),
  ]).pipe(
    map(([params, selected]) => (selected ? String(selected.id) : (params.get('id') ?? ''))),
    distinctUntilChanged(),
  );
  private readonly vehicleRevision = signal(0);
  private readonly revision = signal(0);
  private readonly refresh = toObservable(this.revision);
  protected readonly selection = signal<{ kind: RecordKind; page: number }>({
    kind: 'services',
    page: 1,
  });
  protected readonly filtersOpen = signal(false);
  protected readonly filters = inject(FormBuilder).nonNullable.group({
    q: '',
    from: '',
    to: '',
    category: '',
    fuel_grade: '',
    sort: '',
  });
  protected readonly periodError = signal(false);
  protected readonly applied = signal<RecordFilters>({});
  protected readonly filtered = computed(() =>
    Object.keys(this.applied()).some((key) => key !== 'sort'),
  );
  private readonly listCriteria = computed(() => ({
    filters: this.applied(),
    ...this.selection(),
    revision: this.revision(),
  }));
  protected readonly vehicle = toSignal(
    combineLatest([this.vehicleId, toObservable(this.vehicleRevision)]).pipe(
      switchMap(([id]) => {
        const selected = this.selected();
        return vehicleState(selected ? of(selected) : this.vehicles.detail(id));
      }),
    ),
    { initialValue: { status: 'loading' } as const },
  );
  protected readonly summary = toSignal(
    combineLatest([this.vehicleId, this.refresh]).pipe(
      switchMap(([id]) => vehicleState(this.records.dashboard(Number(id), { from: '', to: '' }))),
    ),
    { initialValue: { status: 'loading' } as const },
  );

  protected readonly showCharts = signal(false);
  protected readonly history = toSignal(
    combineLatest([this.vehicleId, this.refresh, toObservable(this.showCharts)]).pipe(
      switchMap(([id, , open]) =>
        open
          ? vehicleState(this.records.dashboard(Number(id), { from: '', to: '' }, true))
          : of(null),
      ),
    ),
  );
  protected readonly entries = toSignal(
    combineLatest([this.vehicleId, toObservable(this.listCriteria)]).pipe(
      switchMap(([id, { kind, page, filters }]) =>
        vehicleState(this.records.list(id, kind, page, filters), ['from', 'to']),
      ),
    ),
    { initialValue: { status: 'loading' } as const },
  );
  protected readonly detail = signal<VehicleRecord | null>(null);
  private readonly panel = viewChild<ElementRef<HTMLDialogElement>>('panel');
  protected readonly editor = signal<{ vehicleId: number; record: number | null } | null>(null);
  protected readonly saving = signal(false);
  protected readonly message = signal('');
  protected readonly formError = signal<ReturnType<typeof vehicleError> | null>(null);
  protected readonly deletionError = signal<ReturnType<typeof vehicleError> | null>(null);
  protected readonly deleteTarget = signal<VehicleRecord | null>(null);
  protected readonly gradeLabel = (grade: FuelGrade) => gradeLabels[grade];
  protected readonly categoryLabel = (category: ExpenseCategory) => expenseCategories[category];
  protected readonly gradeOptions = {
    petrol: Object.entries(fuelGrades.petrol),
    diesel: Object.entries(fuelGrades.diesel),
    electricity: [],
  };
  protected readonly today = zagrebDate;
  protected readonly unitPrice = unitPrice;
  protected readonly offer = signal<FuelOffer | null>(null);
  protected readonly invalidPrice = signal(false);
  private fixedPrice = false;
  private lastInput: 'quantity' | 'amount_eur' = 'quantity';

  protected readonly categories = Object.entries(expenseCategories);
  protected readonly form = new FormGroup({
    occurred_on: new FormControl('', { nonNullable: true }),
    odometer_km: new FormControl<number | null>(null),
    amount_eur: new FormControl('', { nonNullable: true }),
    description: new FormControl('', { nonNullable: true }),
    workshop: new FormControl('', { nonNullable: true }),
    fuel_grade: new FormControl<FuelGrade | null>(null),
    price: new FormControl('', { nonNullable: true }),
    quantity: new FormControl('', { nonNullable: true }),
    is_full_tank: new FormControl(false, { nonNullable: true }),
    note: new FormControl('', { nonNullable: true }),
    category: new FormControl<ExpenseCategory | ''>('', { nonNullable: true }),
  });

  constructor() {
    afterRenderEffect(() => {
      if (this.editor() && this.dateField()) {
        this.panel()?.nativeElement.showModal();
        this.dateField()?.nativeElement.focus();
      }
    });
    const fields = this.form.controls;
    for (const key of ['quantity', 'amount_eur'] as const) {
      fields[key].valueChanges.pipe(takeUntilDestroyed()).subscribe(() => {
        if (this.selection().kind !== 'energy') return;
        this.lastInput = key;
        this.calculate();
      });
    }
    fields.price.valueChanges.pipe(takeUntilDestroyed()).subscribe((value) => {
      this.offer.set(null);
      this.setPrice(value);
    });
    fields.fuel_grade.valueChanges
      .pipe(takeUntilDestroyed())
      .subscribe(() => this.selectOffer(null));
    fields.occurred_on.valueChanges.pipe(takeUntilDestroyed()).subscribe(() => {
      if (this.offer()) this.selectOffer(null);
    });
  }

  protected selectOffer(offer: FuelOffer | null) {
    this.offer.set(offer);
    const price = offer?.price_eur.replace('.', ',') ?? '';
    this.form.controls.price.setValue(price, { emitEvent: false });
    this.setPrice(price);
  }

  private setPrice(price: string) {
    const fields = this.form.controls;
    this.invalidPrice.set(!!price && !validPrice(price));
    if (!price && this.fixedPrice) {
      const calculated = this.lastInput === 'quantity' ? fields.amount_eur : fields.quantity;
      calculated.setValue('', { emitEvent: false });
    }
    this.fixedPrice = !!price;
    if (!price) return;
    if (!fields.quantity.value) this.lastInput = 'amount_eur';
    if (!fields.amount_eur.value) this.lastInput = 'quantity';
    this.calculate();
  }

  private calculate() {
    const { amount_eur, quantity, price } = this.form.controls;
    if (!this.fixedPrice) {
      price.setValue(unitPrice(amount_eur.value, quantity.value), { emitEvent: false });
    } else if (this.lastInput === 'quantity') {
      amount_eur.setValue(fuelAmount(quantity.value, price.value), { emitEvent: false });
    } else {
      quantity.setValue(fuelQuantity(amount_eur.value, price.value), { emitEvent: false });
    }
  }

  protected choose(kind: RecordKind): void {
    if (kind === this.selection().kind) return;
    this.editor.set(null);
    this.message.set('');
    this.selection.set({ kind, page: 1 });
    this.applyFilters(true);
  }

  protected applyFilters(reset = false): void {
    if (reset) this.filters.reset();
    const values = this.filters.getRawValue();
    this.periodError.set(!!values.from && !!values.to && values.to < values.from);
    if (this.periodError()) return;
    values.q = values.q.trim();
    this.applied.set(Object.fromEntries(Object.entries(values).filter(([, value]) => value)));
    this.goToPage(1);
  }

  protected goToPage(page: number): void {
    this.selection.update((current) => ({ ...current, page }));
  }

  protected reload(): void {
    this.revision.update((current) => current + 1);
  }

  protected reloadVehicle(): void {
    this.vehicleRevision.update((current) => current + 1);
    this.reload();
  }

  protected edit(vehicle: Vehicle, record?: VehicleRecord): void {
    this.message.set('');
    this.showCharts.set(false);
    this.formError.set(null);
    this.offer.set(null);
    this.fixedPrice = false;
    this.invalidPrice.set(false);
    this.lastInput = 'quantity';
    this.form.reset(
      {
        occurred_on: this.selection().kind === 'energy' ? zagrebDate() : '',
        price: record && 'quantity' in record ? unitPrice(record.amount_eur, record.quantity) : '',
        ...record,
        workshop: record && 'workshop' in record ? (record.workshop ?? '') : '',
        note: record && 'note' in record ? (record.note ?? '') : '',
        is_full_tank: record && 'is_full_tank' in record ? (record.is_full_tank ?? false) : false,
      },
      { emitEvent: false },
    );
    this.editor.set({ vehicleId: vehicle.id, record: record?.id ?? null });
  }

  protected closeEditor(): void {
    this.panel()?.nativeElement.close();
    this.editor.set(null);
    if (this.detail()) {
      this.detail.set(null);
      return;
    }
    afterNextRender(() => this.addButton()?.nativeElement.focus(), { injector: this.injector });
  }

  protected save(vehicle: Vehicle): void {
    const editor = this.editor();
    if (editor?.vehicleId !== vehicle.id || this.saving() || this.invalidPrice()) return;

    const kind = this.selection().kind;
    this.saving.set(true);
    this.formError.set(null);
    this.records
      .save(
        vehicle.id,
        kind,
        editor.record,
        this.inputFor(kind, vehicle.energy_type === 'electricity'),
      )
      .pipe(
        this.untilDestroyed,
        finalize(() => this.saving.set(false)),
      )
      .subscribe({
        next: () => {
          this.closeEditor();
          this.message.set('Zapis je spremljen.');
          if (editor.record === null) this.applyFilters(true);
          else this.goToPage(1);
          this.reload();
        },
        error: (error: unknown) =>
          this.formError.set(vehicleError(error, Object.keys(this.form.controls))),
      });
  }

  protected confirm(record: VehicleRecord, dialog: HTMLDialogElement): void {
    this.deletionError.set(null);
    this.deleteTarget.set(record);
    dialog.showModal();
  }

  protected cancelDeletion(event: Event): void {
    if (this.saving()) event.preventDefault();
  }

  protected delete(vehicle: Vehicle, dialog: HTMLDialogElement): void {
    const record = this.deleteTarget();
    if (record === null || this.saving()) return;

    this.saving.set(true);
    this.deletionError.set(null);
    this.records
      .delete(vehicle.id, this.selection().kind, record.id)
      .pipe(
        this.untilDestroyed,
        finalize(() => this.saving.set(false)),
      )
      .subscribe({
        next: () => {
          dialog.close();
          if (this.detail()) this.closeEditor();
          this.message.set('Zapis je obrisan.');
          const entries = this.entries();
          if (entries.status === 'ready' && entries.value.data.length === 1) {
            this.goToPage(Math.max(1, entries.value.meta.page - 1));
          }
          this.reload();
          afterNextRender(() => this.addButton()?.nativeElement.focus(), {
            injector: this.injector,
          });
        },
        error: (error: unknown) => this.deletionError.set(vehicleError(error)),
      });
  }

  private inputFor(kind: RecordKind, electric: boolean): VehicleRecordInput {
    const values = this.form.getRawValue();
    const common = {
      occurred_on: values.occurred_on,
      amount_eur: values.amount_eur.trim().replace(',', '.'),
      odometer_km: values.odometer_km,
    };
    switch (kind) {
      case 'services':
        return {
          ...common,
          description: values.description.trim(),
          workshop: values.workshop.trim() || null,
        };
      case 'energy':
        return {
          ...common,
          fuel_grade: electric ? null : values.fuel_grade,
          quantity: values.quantity.trim().replace(',', '.'),
          is_full_tank: electric ? null : values.is_full_tank,
          note: values.note.trim() || null,
        };
      case 'expenses':
        return { ...common, description: values.description.trim(), category: values.category };
    }
  }
}
