import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Icon } from '../icon';
@Component({
  imports: [RouterLink, Icon],
  template: `<section class="public-page empty-state not-found">
    <strong>404</strong>
    <h1>Stranica nije pronađena</h1>
    <p>Provjeri adresu ili se vrati na početnu stranicu.</p>
    <a routerLink="/" class="button button-accent"><app-icon name="home" /> Povratak na početnu</a>
  </section>`,
})
export class NotFound {}
