import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, computed, inject, input, output, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { combineLatest, switchMap } from 'rxjs';
import { FuelGrade, FuelOffer, VehicleRecordsService } from './vehicle-records.service';
import { vehicleState } from './vehicle.service';
import { zagrebDate } from './fuel-price';

@Component({
  selector: 'app-fuel-stations',
  imports: [DatePipe, DecimalPipe],
  templateUrl: './fuel-stations.html',
})
export class FuelStations {
  readonly vehicleId = input.required<number>();
  readonly grade = input.required<FuelGrade>();
  readonly selected = input<FuelOffer | null>(null);
  readonly choose = output<FuelOffer | null>();
  protected readonly query = signal('');
  protected readonly revision = signal(0);
  private readonly records = inject(VehicleRecordsService);
  protected readonly catalog = toSignal(
    combineLatest([toObservable(this.vehicleId), toObservable(this.revision)]).pipe(
      switchMap(([id]) => vehicleState(this.records.fuelPrices(id))),
    ),
    { initialValue: { status: 'loading' } as const },
  );
  protected readonly offers = computed(() => {
    const state = this.catalog();
    if (state.status !== 'ready' || zagrebDate(new Date(state.value.updated_at)) !== zagrebDate())
      return [];
    return state.value.offers
      .filter((offer) => offer.fuel_grade === this.grade())
      .sort((a, b) => a.station.localeCompare(b.station, 'hr'));
  });
  protected readonly matches = computed(() => {
    const query = this.query().trim().toLocaleLowerCase('hr');
    if (!query) return this.offers();
    const terms = query.split(/\s+/);
    const local: FuelOffer[] = [];
    const other: FuelOffer[] = [];
    for (const offer of this.offers()) {
      const station = offer.station.toLocaleLowerCase('hr');
      if (station.startsWith(query + ' ·')) local.push(offer);
      else if (terms.every((term) => station.includes(term))) other.push(offer);
    }
    return [...local, ...other];
  });

  protected readonly selectedIndex = computed(() => {
    const selected = this.selected();
    return selected ? this.matches().indexOf(selected) : -1;
  });

  protected search(term: string) {
    this.query.set(term);
    if (this.selected()) this.choose.emit(null);
  }
}
