import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, input } from '@angular/core';
import { Estimate, tollExamples } from './trip.service';
import { EuroPipe } from './euro.pipe';
import { energyLabels } from './vehicle.service';

@Component({
  selector: 'app-trip-result',
  imports: [DatePipe, DecimalPipe, EuroPipe],
  templateUrl: './trip-result.html',
  styleUrl: './trip-result.css',
})
export class TripResult {
  readonly estimate = input.required<Estimate>();
  protected readonly tollExamples = tollExamples;
  protected readonly energyLabels = energyLabels;
  protected readonly directions = ['outbound', 'return'] as const;
}
