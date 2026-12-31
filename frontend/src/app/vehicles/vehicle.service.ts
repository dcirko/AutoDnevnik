import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { catchError, map, Observable, of, startWith } from 'rxjs';
import { AuthService } from '../auth/auth.service';
import { accountError } from '../auth/account-error';
import type { bodyTypes, emissionStandards, transmissions, driveTypes } from './vehicle-options';

export const energyLabels = {
  petrol: 'Benzin',
  diesel: 'Dizel',
  electricity: 'Električni pogon',
};

export interface Vehicle {
  id: number;
  has_photo: boolean;
  name: string;
  make: string;
  model: string;
  production_year: number | null;
  energy_type: keyof typeof energyLabels;
  initial_odometer_km: number;
  vin: string | null;
  license_plate: string | null;
  model_year: number | null;
  first_registration_date: string | null;
  generation: string | null;
  production_country: string | null;
  body_type: keyof typeof bodyTypes | null;
  body_type_other: string | null;
  engine_code: string | null;
  power_kw: number | null;
  displacement_cc: number | null;
  emission_standard: keyof typeof emissionStandards | null;
  emission_standard_other: string | null;
  transmission: keyof typeof transmissions | null;
  transmission_other: string | null;
  gear_count: number | null;
  drive_type: keyof typeof driveTypes | null;
}

export type VehicleInput = Omit<
  Vehicle,
  'id' | 'has_photo' | 'production_country' | 'initial_odometer_km' | 'energy_type'
> & {
  energy_type: Vehicle['energy_type'] | '';
  initial_odometer_km: number | null;
};

export function vehicleError(error: unknown, controls: readonly string[] = []) {
  const status = error instanceof HttpErrorResponse ? error.status : 0;
  return {
    ...accountError(error, controls),
    signIn: status === 401 || status === 403,
    missing: status === 404,
  };
}

type VehicleState<T> =
  | { status: 'loading' }
  | { status: 'ready'; value: T }
  | { status: 'error'; error: ReturnType<typeof vehicleError> };

export function vehicleState<T>(
  request: Observable<T>,
  controls: readonly string[] = [],
): Observable<VehicleState<T>> {
  return request.pipe(
    map((value): VehicleState<T> => ({ status: 'ready', value })),
    catchError((error: unknown) =>
      of<VehicleState<T>>({ status: 'error', error: vehicleError(error, controls) }),
    ),
    startWith({ status: 'loading' } as const),
  );
}

@Injectable({ providedIn: 'root' })
export class VehicleService {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);
  private readonly url = '/api/v1/vehicles';

  list() {
    return this.http
      .get<{ data: (Vehicle & { current_odometer_km: number })[] }>(this.url)
      .pipe(map(({ data }) => data));
  }

  detail(id: string) {
    return this.http.get<{ data: Vehicle }>(this.vehicleUrl(id)).pipe(map(({ data }) => data));
  }

  create(vehicle: VehicleInput) {
    return this.auth
      .withCsrf(() => this.http.post<{ data: Vehicle }>(this.url, vehicle))
      .pipe(map(({ data }) => data));
  }

  update(id: number, changes: Partial<VehicleInput>) {
    return this.auth
      .withCsrf(() => this.http.patch<{ data: Vehicle }>(this.vehicleUrl(id), changes))
      .pipe(map(({ data }) => data));
  }

  photoUrl(id: number) {
    return this.vehicleUrl(id) + '/photo';
  }

  savePhoto(id: number, photo: File | null) {
    const url = this.photoUrl(id);
    if (!photo) return this.auth.withCsrf(() => this.http.delete<void>(url));
    const body = new FormData();
    body.append('file', photo);
    return this.auth.withCsrf(() => this.http.post<void>(url, body));
  }

  delete(id: number) {
    return this.auth.withCsrf(() => this.http.delete<void>(this.vehicleUrl(id)));
  }

  private vehicleUrl(id: number | string): string {
    return this.url + '/' + encodeURIComponent(id);
  }
}
