import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { map } from 'rxjs';
import { AuthService } from '../auth/auth.service';
import type { Vehicle } from './vehicle.service';

export const tollExamples: Record<string, string> = {
  IA: 'motocikl',
  I: 'osobni auto',
  II: 'auto s prikolicom',
  III: 'kamion s 2 osovine',
  IV: 'tegljač s poluprikolicom',
};

export interface Section {
  entry: string;
  exit: string;
  highway: string;
}

export interface Catalog {
  source: string;
  fetched_at: string;
  sections: (Section & { prices: Record<string, string> })[];
}

export interface TripItem {
  description: string;
  amount_eur: string;
}

export interface Direction {
  km: string;
  tolls: (Section | TripItem)[];
}

export interface TripInput {
  name: string;
  origin: string;
  destination: string;
  category?: string;
  unit: 'l' | 'kWh';
  consumption: string;
  unit_price_eur: string;
  outbound: Direction;
  return?: Direction;
  extras: TripItem[];
}

interface Costs {
  quantity: string;
  energy_eur: string;
  tolls_eur: string;
  total_eur: string;
}

interface DirectionEstimate extends Costs {
  toll_prices_eur: string[];
}

export interface Estimate extends Costs {
  input: TripInput;
  energy_type: Vehicle['energy_type'];
  outbound: DirectionEstimate;
  return?: DirectionEstimate;
  extras_eur: string;
  source?: string;
  fetched_at?: string;
  quote: string;
}

export interface TripSummary {
  id: number;
  name: string;
  total_eur: string;
}

export type SavedTrip = Estimate & { id: number };

@Injectable({ providedIn: 'root' })
export class TripService {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);

  catalog(vehicle: number) {
    return this.http
      .get<{ data: Catalog }>(`/api/v1/vehicles/${vehicle}/tolls`)
      .pipe(map(({ data }) => data));
  }

  list(vehicle: number) {
    return this.http.get<{ data: TripSummary[] }>(this.url(vehicle)).pipe(map(({ data }) => data));
  }

  detail(vehicle: number, id: number) {
    return this.http
      .get<{ data: SavedTrip }>(this.url(vehicle) + '/' + id)
      .pipe(map(({ data }) => data));
  }

  estimate(vehicle: number, input: TripInput) {
    return this.auth
      .withCsrf(() => this.http.post<{ data: Estimate }>(this.url(vehicle) + '/estimate', input))
      .pipe(map(({ data }) => data));
  }

  save(vehicle: number, id: number | undefined, estimate: Estimate) {
    const body = { ...estimate.input, quote: estimate.quote };
    return this.auth
      .withCsrf(() =>
        id
          ? this.http.put<{ data: SavedTrip }>(this.url(vehicle) + '/' + id, body)
          : this.http.post<{ data: SavedTrip }>(this.url(vehicle), body),
      )
      .pipe(map(({ data }) => data));
  }

  delete(vehicle: number, id: number) {
    return this.auth.withCsrf(() => this.http.delete<void>(this.url(vehicle) + '/' + id));
  }

  private url(vehicle: number) {
    return `/api/v1/vehicles/${vehicle}/trips`;
  }
}
