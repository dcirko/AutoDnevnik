import { Component, computed, inject, input, signal } from '@angular/core';
import { Vehicle, VehicleService } from './vehicle.service';

const silhouettes = {
  sedan: [
    'M24 64 L29 46 62 41 Q87 22 107 22 H134 Q149 23 177 43 L214 49 229 58 232 76',
    'M72 41 Q91 26 107 26 H112 V41 Z M117 26 H133 Q147 27 168 42 L117 41 Z',
  ],
  hatchback: [
    'M32 65 L35 45 45 20 109 19 Q133 19 167 42 L205 49 220 61 223 76',
    'M45 42 L51 25 86 24 90 42 Z M95 42 L92 24 H109 Q131 24 157 42 Z',
  ],
  liftback: [
    'M24 64 L29 44 86 24 Q100 20 128 22 Q149 24 177 43 L216 49 230 60 232 76',
    'M49 42 L88 28 107 26 110 42 Z M115 26 Q141 23 168 42 H115 Z',
  ],
  wagon: [
    'M19 66 L22 42 32 19 122 19 Q144 19 175 42 L217 48 231 59 233 76',
    'M31 41 L37 24 H69 L73 41 Z M79 41 L75 24 H108 V41 Z M114 41 V24 H122 Q142 24 165 41 Z',
  ],
  suv: [
    'M20 63 L23 35 35 13 H132 L174 36 221 42 232 54 234 76',
    'M33 35 L40 19 H67 L73 35 Z M79 35 L74 19 H107 V35 Z M113 35 V19 H130 L163 35 Z',
  ],
  coupe: [
    'M24 64 L32 49 61 43 Q119 3 175 45 L221 53 232 64 234 76',
    'M75 43 Q118 16 165 44 L112 43 108 33 107 43 Z',
  ],
  convertible: [
    'M23 63 L29 45 71 43 76 33 85 34 95 43 H131 L136 27 142 27 168 44 219 51 231 62 233 76',
    'M140 31 L160 43 H136 Z',
  ],
  mpv: [
    'M23 65 L26 38 41 13 H115 Q137 13 184 45 L214 50 229 63 230 76',
    'M37 39 L46 19 H73 L77 39 Z M83 39 L79 19 H109 V39 Z M115 19 Q134 19 172 43 L115 39 Z',
  ],
  pickup: [
    'M14 66 L16 38 H90 L96 14 H150 L182 37 227 42 238 52 240 76',
    'M97 36 L101 20 H122 V36 Z M128 36 V20 H147 L173 36 Z M22 43 H85 V46 H22 Z',
  ],
  van: [
    'M19 68 L21 15 Q21 9 28 9 H157 L192 42 220 49 230 62 232 76',
    'M132 41 V15 H154 L181 41 Z M125 15 H127 V61 H125 Z',
  ],
  other: [
    'M24 64 L27 45 56 41 80 22 H140 L175 42 215 49 230 59 232 76',
    'M66 41 L83 27 H108 V41 Z M114 27 H138 L165 41 H114 Z',
  ],
};

@Component({
  selector: 'app-vehicle-photo',
  templateUrl: './vehicle-photo.html',
  styleUrl: './vehicle-photo.css',
})
export class VehiclePhoto {
  private readonly vehicles = inject(VehicleService);
  readonly vehicle = input<Vehicle | null>(null);
  readonly body = input<Vehicle['body_type']>();
  readonly zoom = input(false);
  protected readonly type = computed(() => this.body() ?? this.vehicle()?.body_type ?? 'other');
  protected readonly shape = computed(() => silhouettes[this.type()] ?? silhouettes.other);
  protected readonly failed = signal<string | null>(null);
  protected readonly source = computed(() => {
    const car = this.vehicle();
    return car?.has_photo ? this.vehicles.photoUrl(car.id) : null;
  });
}
