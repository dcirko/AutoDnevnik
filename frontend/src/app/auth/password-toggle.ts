import { Component, input, signal } from '@angular/core';
import { Icon } from '../icon';

@Component({
  selector: 'app-password-toggle',
  imports: [Icon],
  template: `<button
    type="button"
    class="password-toggle"
    [attr.aria-controls]="field().id"
    [attr.aria-label]="visible() ? 'Sakrij lozinku' : 'Prikaži lozinku'"
    (click)="toggle()"
  >
    <app-icon [name]="visible() ? 'hidden' : 'eye'" />
  </button>`,
})
export class PasswordToggle {
  readonly field = input.required<HTMLInputElement>();
  protected readonly visible = signal(false);
  protected toggle() {
    this.visible.update((value) => !value);
    this.field().type = this.visible() ? 'text' : 'password';
  }
}
