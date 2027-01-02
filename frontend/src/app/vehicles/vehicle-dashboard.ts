import { Notification } from '../notification';
import { DatePipe, DecimalPipe } from '@angular/common';
import {
  afterNextRender,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  viewChild,
  inject,
  Injector,
  input,
  signal,
} from '@angular/core';
import { takeUntilDestroyed, toObservable, toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { ListPages, LocalList } from '../list-pages';
import { AccessNotice } from '../access-notice';
import { finalize, Observable, switchMap } from 'rxjs';
import { RecordAttachments } from './record-attachments';
import { CostCharts } from './cost-charts';
import { EuroPipe } from './euro.pipe';
import { Reminder, VehicleRecordsService } from './vehicle-records.service';
import { Vehicle, vehicleError, vehicleState } from './vehicle.service';

@Component({
  selector: 'app-vehicle-dashboard',
  imports: [
    Notification,
    RecordAttachments,
    CostCharts,
    DatePipe,
    DecimalPipe,
    EuroPipe,
    ReactiveFormsModule,
    ListPages,
    AccessNotice,
  ],
  templateUrl: './vehicle-dashboard.html',
})
export class VehicleDashboard {
  readonly mode = input.required<'statistics' | 'reminders'>();
  readonly vehicle = input.required<Vehicle>();
  private readonly injector = inject(Injector);
  private readonly records = inject(VehicleRecordsService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly builder = inject(FormBuilder);
  protected readonly period = this.builder.nonNullable.group({ from: '', to: '' });
  private readonly applied = signal(this.period.getRawValue());
  private readonly query = computed(() => ({ id: this.vehicle().id, period: this.applied() }));
  protected readonly overview = toSignal(
    toObservable(this.query).pipe(
      switchMap(({ id, period }) =>
        vehicleState(this.records.dashboard(id, period, this.mode() === 'statistics'), [
          'from',
          'to',
        ]),
      ),
    ),
    { initialValue: { status: 'loading' } as const },
  );
  protected readonly groups = computed(() => {
    const state = this.overview();
    const items = state.status === 'ready' ? state.value.reminders : [];
    const due = items.filter((item) => item.status === 'due');
    const soon = items.filter((item) => item.status === 'soon');
    const open = items.filter((item) => item.status === 'open');
    return {
      due: due.length,
      soon: soon.length,
      open: open.length,
      active: [...due, ...soon, ...open],
      completed: items.filter((item) => item.completed),
    };
  });
  protected readonly browsing = new LocalList();
  protected readonly visible = computed(() => {
    const { q, filter, sort } = this.browsing.criteria();
    const groups = this.groups();
    const matches = [...groups.active, ...groups.completed].filter(
      (item) =>
        (!filter || item.status === filter) &&
        [item.title, item.note].join(' ').toLocaleLowerCase('hr').includes(q),
    );
    if (sort) {
      matches.sort((a, b) => {
        if (a.completed !== b.completed) return a.completed ? 1 : -1;
        if (sort === 'date')
          return (a.due_on ?? '9999-12-31').localeCompare(b.due_on ?? '9999-12-31');
        return (
          (a.due_odometer_km ?? Number.MAX_SAFE_INTEGER) -
          (b.due_odometer_km ?? Number.MAX_SAFE_INTEGER)
        );
      });
    }
    const page = this.browsing.paginate(matches);
    return {
      ...page,
      active: page.items.filter((item) => !item.completed),
      completed: page.items.filter((item) => item.completed),
    };
  });
  protected readonly detail = signal<Reminder | null>(null);
  private readonly panel = viewChild<ElementRef<HTMLDialogElement>>('panel');
  protected readonly form = this.builder.group({
    title: this.builder.nonNullable.control(''),
    due_on: this.builder.control<string | null>(null),
    due_odometer_km: this.builder.control<number | null>(null),
    note: this.builder.control<string | null>(null),
    completed: this.builder.nonNullable.control(false),
  });
  protected readonly saving = signal(false);
  protected readonly editing = signal<{ id: number | null } | null>(null);
  protected readonly deleting = signal<Reminder | null>(null);
  protected readonly failure = signal<ReturnType<typeof vehicleError> | null>(null);
  protected readonly message = signal('');

  protected filter(reset = false): void {
    if (reset) this.period.reset();
    this.message.set('');
    this.applied.set(this.period.getRawValue());
  }

  protected retry(): void {
    this.applied.update((period) => ({ ...period }));
  }

  protected status(reminder: Reminder): string {
    switch (reminder.status) {
      case 'completed':
        return 'Dovršeno';
      case 'soon':
        return 'Uskoro';
      case 'open':
        return 'Otvoreno';
      case 'due':
        return (
          'Dospjelo · ' +
          (reminder.date_reached
            ? reminder.distance_reached
              ? 'datum i kilometraža'
              : 'datum'
            : 'kilometraža')
        );
    }
  }

  protected edit(input: HTMLInputElement, reminder?: Reminder): void {
    this.failure.set(null);
    this.message.set('');
    this.form.reset(reminder);
    this.editing.set({ id: reminder?.id ?? null });
    afterNextRender(
      () => {
        this.panel()?.nativeElement.showModal();
        input.focus();
      },
      { injector: this.injector },
    );
  }

  protected cancel(): void {
    this.panel()?.nativeElement.close();
    this.detail.set(null);
    this.failure.set(null);
    this.editing.set(null);
  }

  protected save(): void {
    const editor = this.editing();
    if (!editor) return;
    const input = this.form.getRawValue();
    this.change(
      this.records.saveReminder(this.vehicle().id, editor.id, {
        ...input,
        due_on: input.due_on || null,
      }),
      'Podsjetnik je spremljen.',
    );
  }

  protected toggle(reminder: Reminder): void {
    const { id, title, due_on, due_odometer_km, note, completed } = reminder;
    this.change(
      this.records.saveReminder(this.vehicle().id, id, {
        title,
        due_on,
        due_odometer_km,
        note,
        completed: !completed,
      }),
      completed ? 'Podsjetnik je ponovno otvoren.' : 'Podsjetnik je dovršen.',
    );
  }

  protected confirm(reminder: Reminder, dialog: HTMLDialogElement): void {
    this.failure.set(null);
    this.deleting.set(reminder);
    dialog.showModal();
  }

  protected remove(dialog: HTMLDialogElement): void {
    const reminder = this.deleting();
    if (!reminder) return;
    this.change(
      this.records.deleteReminder(this.vehicle().id, reminder.id),
      'Podsjetnik je obrisan.',
      dialog,
    );
  }

  private change(request: Observable<void>, message: string, dialog?: HTMLDialogElement): void {
    if (this.saving()) return;
    this.saving.set(true);
    this.message.set('');
    this.failure.set(null);
    request
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.saving.set(false)),
      )
      .subscribe({
        next: () => {
          dialog?.close();
          this.cancel();
          this.message.set(message);
          this.retry();
        },
        error: (error: unknown) =>
          this.failure.set(vehicleError(error, Object.keys(this.form.controls))),
      });
  }
}
