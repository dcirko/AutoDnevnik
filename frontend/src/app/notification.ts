import { Component, effect, input, signal } from '@angular/core';
import { Icon } from './icon';

@Component({
  selector: 'app-notification',
  imports: [Icon],
  template: `@if (open()) {
    <div class="notification">
      <app-icon name="tick" /><span role="status">{{ message() }}</span
      ><button aria-label="Zatvori obavijest" type="button" (click)="open.set(false)">
        <app-icon name="close" />
      </button>
    </div>
  }`,
})
export class Notification {
  readonly message = input.required<string>();
  protected readonly open = signal(true);
  constructor() {
    effect((cleanup) => {
      this.message();
      this.open.set(true);
      const timer = setTimeout(() => this.open.set(false), 5000);
      cleanup(() => clearTimeout(timer));
    });
  }
}
