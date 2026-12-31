import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { switchMap } from 'rxjs';
import { AuthService } from '../auth/auth.service';
import { CostCharts, cents, euros } from './cost-charts';
import { EuroPipe } from './euro.pipe';
import { zagrebDate } from './fuel-price';
import { vehicleState } from './vehicle.service';
import { VehicleRecordsService } from './vehicle-records.service';
import { VehiclePhoto } from './vehicle-photo';
import { sections } from './vehicle-sections';

@Component({
  selector: 'app-fleet-overview',
  imports: [RouterLink, CostCharts, EuroPipe, DatePipe, DecimalPipe, VehiclePhoto],
  templateUrl: './fleet-overview.html',
  styleUrl: './fleet-overview.css',
})
export class FleetOverview {
  protected readonly account = inject(AuthService).account;
  private readonly service = inject(VehicleRecordsService);
  private readonly router = inject(Router);
  private readonly params = toSignal(inject(ActivatedRoute).queryParamMap, { requireSync: true });
  protected readonly id = computed(() => this.params().get('vozilo') ?? '');
  private readonly today = zagrebDate();
  private readonly monthStarts = Array.from({ length: 6 }, (_, i) => {
    const date = new Date(this.today.slice(0, 7) + '-01T00:00:00Z');
    date.setUTCMonth(date.getUTCMonth() - 5 + i);
    return date.toISOString().slice(0, 7);
  });
  protected readonly refresh = signal(0);
  protected readonly state = toSignal(
    toObservable(this.refresh).pipe(
      switchMap(() => vehicleState(this.service.fleet(this.monthStarts[0] + '-01', this.today))),
    ),
    { initialValue: { status: 'loading' } as const },
  );
  protected readonly summary = computed(() => {
    const state = this.state();
    if (state.status !== 'ready') return null;
    const cars = state.value.filter((item) => !this.id() || String(item.vehicle.id) === this.id());
    const monthly = this.monthStarts.map((month) => {
      const entries = cars
        .flatMap((item) => item.dashboard.monthly ?? [])
        .filter((row) => row.month === month);
      const sum = (field: 'services_eur' | 'energy_eur' | 'expenses_eur') =>
        euros(entries.reduce((total, row) => total + cents(row[field]), 0n));
      return {
        month,
        services_eur: sum('services_eur'),
        energy_eur: sum('energy_eur'),
        expenses_eur: sum('expenses_eur'),
      };
    });
    const last = monthly[monthly.length - 1];
    const total = euros(
      cents(last.services_eur) + cents(last.energy_eur) + cents(last.expenses_eur),
    );
    const recent = cars
      .flatMap(({ vehicle, dashboard }) =>
        (dashboard.recent ?? []).map((record) => ({
          ...record,
          vehicle,
          path: sections.find((s) => s.kind === record.kind)?.path,
        })),
      )
      .sort((a, b) => b.occurred_on.localeCompare(a.occurred_on))
      .slice(0, 5);
    const priorities = { due: 0, soon: 1, open: 2, completed: 3 };
    const reminders = cars
      .flatMap(({ vehicle, dashboard }) =>
        dashboard.reminders
          .filter((r) => !r.completed)
          .map((r) => ({
            ...r,
            vehicle,
            remaining:
              r.due_odometer_km === null
                ? Infinity
                : r.due_odometer_km - dashboard.current_odometer_km,
          })),
      )
      .sort(
        (a, b) =>
          priorities[a.status] - priorities[b.status] ||
          (a.due_on ?? 'z').localeCompare(b.due_on ?? 'z') ||
          a.remaining - b.remaining,
      )
      .slice(0, 5);
    return { cars, monthly, total, recent, reminders };
  });
  protected select(vozilo: string) {
    void this.router.navigate(['/'], { queryParams: { vozilo: vozilo || null } });
  }
}
