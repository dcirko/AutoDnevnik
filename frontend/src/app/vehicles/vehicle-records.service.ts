import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map } from 'rxjs';
import { AuthService } from '../auth/auth.service';
import { Vehicle } from './vehicle.service';

export const expenseCategories = {
  registration: 'Registracija',
  insurance: 'Osiguranje',
  parking: 'Parkiranje',
  toll: 'Cestarina',
  equipment: 'Oprema',
  other: 'Ostalo',
};

export type ExpenseCategory = keyof typeof expenseCategories;
export type RecordKind = 'services' | 'energy' | 'expenses';

interface RecordFields {
  occurred_on: string;
  amount_eur: string;
  odometer_km: number | null;
}

type ServiceFields = { description: string; workshop: string | null };
type EnergyFields = { quantity: string; is_full_tank: boolean | null; note: string | null };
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

interface RecordSummary {
  current_odometer_km: number;
  total_cost_eur: string;
}

@Injectable({ providedIn: 'root' })
export class VehicleRecordsService {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);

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
