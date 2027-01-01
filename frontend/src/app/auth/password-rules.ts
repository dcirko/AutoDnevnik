import { Component, computed, input } from '@angular/core';
import { Icon } from '../icon';
@Component({
  selector: 'app-password-rules',
  imports: [Icon],
  template: `<div class="password-rules">
      @for (rule of rules(); track rule.label) {
        <span [class.met]="rule.met">
          @if (rule.met) {
            <app-icon name="check" /><span class="sr-only">Ispunjeno</span>
          }
          {{ rule.label }}</span
        >
      }
    </div>
    @if (tooLong()) {
      <span class="error">Lozinka smije imati najviše 72 bajta.</span>
    }`,
})
export class PasswordRules {
  readonly password = input.required<string>();
  protected readonly tooLong = computed(
    () => new TextEncoder().encode(this.password()).length > 72,
  );
  protected readonly rules = computed(() => {
    const value = this.password();
    return [
      { label: 'Najmanje 12 znakova', met: Array.from(value).length >= 12 },
      { label: 'Veliko i malo slovo', met: /\p{Lu}/u.test(value) && /\p{Ll}/u.test(value) },
      { label: 'Znamenka', met: /\p{Nd}/u.test(value) },
      { label: 'Poseban znak', met: /[\p{P}\p{S}]/u.test(value) },
    ];
  });
}
