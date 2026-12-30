import { Component, computed, DestroyRef, inject, input, signal } from '@angular/core';
import { takeUntilDestroyed, toObservable, toSignal } from '@angular/core/rxjs-interop';
import { finalize, Observable, of, switchMap } from 'rxjs';
import { RecordKind, VehicleRecordsService } from './vehicle-records.service';
import { vehicleError, vehicleState } from './vehicle.service';

@Component({
  selector: 'app-record-attachments',
  templateUrl: './record-attachments.html',
  styleUrl: './record-attachments.css',
})
export class RecordAttachments {
  readonly vehicle = input.required<number>();
  readonly kind = input.required<RecordKind | 'reminders'>();
  readonly record = input.required<number>();
  private readonly service = inject(VehicleRecordsService);
  private readonly destroy = inject(DestroyRef);
  protected readonly url = computed(
    () =>
      '/api/v1/vehicles/' + this.vehicle() + '/attachments/' + this.kind() + '/' + this.record(),
  );
  protected readonly expanded = signal(false);
  protected readonly revision = signal(0);
  protected readonly busy = signal(false);
  protected readonly failure = signal('');
  protected readonly confirm = signal<number | null>(null);
  protected readonly files = toSignal(
    toObservable(
      computed(() => ({ url: this.url(), open: this.expanded(), revision: this.revision() })),
    ).pipe(
      switchMap(({ url, open }) => (open ? vehicleState(this.service.attachments(url)) : of(null))),
    ),
  );
  protected upload(input: HTMLInputElement) {
    const file = input.files?.[0];
    if (!file || file.size > 2 * 1024 * 1024) {
      this.failure.set('Odaberi datoteku veličine do 2 MB.');
      return;
    }
    this.change(this.service.attach(this.url(), file));
  }
  protected remove(id: number) {
    this.change(this.service.deleteAttachment(this.url(), id));
  }
  private change(request: Observable<unknown>) {
    if (this.busy()) return;
    this.busy.set(true);
    this.failure.set('');
    request
      .pipe(
        takeUntilDestroyed(this.destroy),
        finalize(() => this.busy.set(false)),
      )
      .subscribe({
        next: () => {
          this.confirm.set(null);
          this.revision.update((n) => n + 1);
        },
        error: (error: unknown) => {
          const failure = vehicleError(error, ['file']);
          this.failure.set(failure.fields['file'] ?? failure.message);
        },
      });
  }
}
