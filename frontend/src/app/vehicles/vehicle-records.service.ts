import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { forkJoin, map, of, switchMap } from 'rxjs';
import { AuthService } from '../auth/auth.service';
import { Vehicle, VehicleService } from './vehicle.service';

export const expenseCategories = {
  registration: 'Registracija',
  insurance: 'Osiguranje',
  parking: 'Parkiranje',
  toll: 'Cestarina',
  equipment: 'Oprema',
  adblue: 'AdBlue',
  other: 'Ostalo',
};

export const fuelGrades = {
  petrol: {
    eurosuper_95: 'Eurosuper 95',
    eurosuper_95_premium: 'Eurosuper 95 Premium',
    eurosuper_98: 'Eurosuper 98',
    eurosuper_100: 'Eurosuper 100',
    lpg: 'LPG (autoplin)',
  },
  diesel: {
    eurodiesel: 'Eurodizel',
    eurodiesel_premium: 'Eurodizel Premium',
    eurodiesel_arctic: 'Eurodizel Arktik',
    blue_diesel: 'Plavi dizel',
    hvo100: 'HVO100',
  },
  electricity: {},
};

export const gradeLabels = { ...fuelGrades.petrol, ...fuelGrades.diesel };
export type FuelGrade = keyof typeof gradeLabels;

export interface FuelOffer {
  station: string;
  product: string;
  fuel_grade: FuelGrade;
  price_eur: string;
}

export interface Attachment {
  id: number;
  name: string;
}
export type ExpenseCategory = keyof typeof expenseCategories;
export type RecordKind = 'services' | 'energy' | 'expenses';

interface RecordFields {
  occurred_on: string;
  amount_eur: string;
  odometer_km: number | null;
}

type ServiceFields = { description: string; workshop: string | null };
type EnergyFields = {
  fuel_grade: FuelGrade | null;
  quantity: string;
  is_full_tank: boolean | null;
  note: string | null;
};
type ExpenseFields = { description: string; category: ExpenseCategory };

export type VehicleRecordInput = RecordFields &
  (ServiceFields | EnergyFields | { description: string; category: ExpenseCategory | '' });

export type VehicleRecord = RecordFields & { id: number } & (
    | ServiceFields
    | (EnergyFields & { energy_type: Vehicle['energy_type']; unit: 'l' | 'kWh' })
    | ExpenseFields
  );

interface RecordPage {
  data: VehicleRecord[];
  meta: { page: number; last_page: number; per_page: number; total: number };
}

export interface RecordSummary {
  current_odometer_km: number;
  total_cost_eur: string;
}

export interface ReminderInput {
  title: string;
  due_on: string | null;
  due_odometer_km: number | null;
  note: string | null;
  completed: boolean;
}

export interface Reminder extends ReminderInput {
  id: number;
  status: 'due' | 'soon' | 'open' | 'completed';
  date_reached: boolean;
  distance_reached: boolean;
}

export interface MonthlyCosts {
  month: string;
  services_eur: string;
  energy_eur: string;
  expenses_eur: string;
}
export interface ConsumptionPoint {
  date: string;
  litres_per_100_km: number;
}
export interface Dashboard extends RecordSummary {
  monthly?: MonthlyCosts[];
  consumption?: ConsumptionPoint[];
  recent?: { kind: RecordKind; occurred_on: string; amount_eur: string; description: string }[];
  services_eur: string;
  energy_eur: string;
  expenses_eur: string;
  charged_kwh: string | null;
  litres_per_100_km: number | null;
  reminders: Reminder[];
}

@Injectable({ providedIn: 'root' })
export class VehicleRecordsService {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);

  private readonly vehicles = inject(VehicleService);

  fleet(from: string, to: string) {
    return this.vehicles
      .list()
      .pipe(
        switchMap((vehicles) =>
          vehicles.length
            ? forkJoin(
                vehicles.map((vehicle) =>
                  this.dashboard(vehicle.id, { from, to }, true).pipe(
                    map((dashboard) => ({ vehicle, dashboard })),
                  ),
                ),
              )
            : of([]),
        ),
      );
  }

  dashboard(id: number, { from, to }: { from: string; to: string }, history = false) {
    const params: Record<string, string> = {};
    if (history) params['history'] = '1';
    if (from) params['from'] = from;
    if (to) params['to'] = to;
    return this.http
      .get<{ data: Dashboard }>(`/api/v1/vehicles/${id}/dashboard`, { params })
      .pipe(map(({ data }) => data));
  }

  profileSummary(id: number) {
    return forkJoin({
      dashboard: this.dashboard(id, { from: '', to: '' }),
      services: this.list(String(id), 'services', 1),
    }).pipe(
      map(({ dashboard, services }) => ({
        odometer: dashboard.current_odometer_km,
        lastService: services.data[0]?.occurred_on,
        reminders: dashboard.reminders
          .filter((r) => r.status === 'due' || r.status === 'soon')
          .slice(0, 3),
      })),
    );
  }

  attachments(url: string) {
    return this.http.get<{ data: Attachment[] }>(url).pipe(map(({ data }) => data));
  }

  attach(url: string, file: File) {
    const body = new FormData();
    body.append('file', file);
    return this.auth.withCsrf(() => this.http.post<{ data: Attachment }>(url, body));
  }

  deleteAttachment(url: string, id: number) {
    return this.auth.withCsrf(() => this.http.delete<void>(url + '/' + id));
  }

  saveReminder(id: number, reminderId: number | null, input: ReminderInput) {
    const url = `/api/v1/vehicles/${id}/reminders`;
    return this.auth.withCsrf(() =>
      reminderId === null
        ? this.http.post<{ data: { id: number } }>(url, input).pipe(map(() => undefined))
        : this.http.put<void>(`${url}/${reminderId}`, input),
    );
  }

  deleteReminder(id: number, reminderId: number) {
    return this.auth.withCsrf(() =>
      this.http.delete<void>(`/api/v1/vehicles/${id}/reminders/${reminderId}`),
    );
  }

  fuelPrices(id: number) {
    return this.http
      .get<{ data: { updated_at: string; offers: FuelOffer[] } }>(
        `/api/v1/vehicles/${id}/fuel-prices`,
      )
      .pipe(map(({ data }) => data));
  }

  summary(id: string) {
    return this.http
      .get<{ data: RecordSummary }>(`/api/v1/vehicles/${encodeURIComponent(id)}/records-summary`)
      .pipe(map(({ data }) => data));
  }

  list(id: string, kind: RecordKind, page: number) {
    return this.http.get<RecordPage>(this.url(id, kind), { params: { page } });
  }

  save(id: number, kind: RecordKind, record: number | null, input: VehicleRecordInput) {
    const url = this.url(id, kind);
    return this.auth.withCsrf(() =>
      record === null
        ? this.http.post<{ data: VehicleRecord }>(url, input)
        : this.http.patch<{ data: VehicleRecord }>(`${url}/${record}`, input),
    );
  }

  delete(id: number, kind: RecordKind, record: number) {
    return this.auth.withCsrf(() => this.http.delete<void>(`${this.url(id, kind)}/${record}`));
  }

  private url(id: number | string, kind: RecordKind): string {
    return `/api/v1/vehicles/${encodeURIComponent(id)}/records/${kind}`;
  }
}
