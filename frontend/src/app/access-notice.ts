import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Icon } from './icon';

@Component({
  selector: 'app-access-notice',
  imports: [RouterLink, Icon],
  template: ` <div class="public-page empty-state access">
    <app-icon [name]="denied() ? 'shield' : 'person'" />
    <h2>{{ denied() ? 'Nemaš pristup ovoj stranici' : 'Potrebna je prijava' }}</h2>
    <p role="alert">{{ message() }}</p>
    @if (denied()) {
      <a class="button button-accent" routerLink="/"
        ><app-icon name="home" /> Povratak na početnu</a
      >
    } @else {
      <a class="button button-accent" routerLink="/prijava"><app-icon name="login" />Prijavi se</a>
    }
  </div>`,
  styles: `
    .access {
      max-width: 36rem;
      margin: 6vh auto;
    }
    .access h2 {
      margin-bottom: 0;
    }
    .access p {
      margin: 0.65rem 0 1.4rem;
    }
  `,
})
export class AccessNotice {
  readonly message = input.required<string>();
  readonly denied = input(false);
}
