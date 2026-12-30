import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, computed, input } from '@angular/core';
import { EuroPipe } from './euro.pipe';
import type { MonthlyCosts, ConsumptionPoint } from './vehicle-records.service';

export function cents(amount: string) {
  return BigInt(amount.replace('.', ''));
}

export function euros(value: bigint) {
  return String(value / 100n) + '.' + String(value % 100n).padStart(2, '0');
}

@Component({
  selector: 'app-cost-charts',
  imports: [DatePipe, DecimalPipe, EuroPipe],
  templateUrl: './cost-charts.html',
  styleUrl: './cost-charts.css',
})
export class CostCharts {
  readonly months = input.required<MonthlyCosts[]>();
  readonly consumption = input<ConsumptionPoint[]>([]);
  readonly electric = input(false);
  readonly compact = input(false);
  readonly costsOnly = input(false);
  protected readonly euros = euros;
  protected readonly labels = computed(() => [
    'Servisi',
    this.compact() ? 'Gorivo i punjenja' : this.electric() ? 'Punjenja' : 'Gorivo',
    'Dodatni troškovi',
  ]);
  protected readonly chart = computed(() => {
    const totals = [0n, 0n, 0n];
    let max = 0n;
    const rows = this.months().map((m) => {
      const amounts = [cents(m.services_eur), cents(m.energy_eur), cents(m.expenses_eur)];
      amounts.forEach((value, i) => (totals[i] += value));
      const sum = amounts.reduce((a, b) => a + b);
      if (sum > max) max = sum;
      return { month: m.month, amounts, sum };
    });
    const total = totals.reduce((a, b) => a + b);
    const shares = totals.map((value) => this.percent(value, total));
    const first = shares[0] + '%';
    const second = shares[0] + shares[1] + '%';
    const ring = `conic-gradient(var(--color-primary) ${first}, var(--color-accent) ${first} ${second}, var(--color-control-border) ${second})`;
    return { rows, total, max, shares, ring };
  });
  protected readonly trend = computed(() => {
    const points = this.consumption();
    const max = points.reduce((value, p) => Math.max(value, p.litres_per_100_km), 1);
    const coords = points.map((point, i) => ({
      x: 10 + (480 * i) / Math.max(1, points.length - 1),
      y: 135 - (120 * point.litres_per_100_km) / max,
      ...point,
    }));
    return { max, coords, line: coords.map((c) => c.x + ',' + c.y).join(' ') };
  });
  protected percent(amount: bigint, total: bigint) {
    return total ? (Number(amount) * 100) / Number(total) : 0;
  }
}
