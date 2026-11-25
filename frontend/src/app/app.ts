import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

@Component({
  imports: [RouterLink, RouterLinkActive, RouterOutlet],
  selector: 'app-root',
  template: `
    <header class="site-header">
      <a routerLink="/">AutoDnevnik</a>
      <nav aria-label="Korisnički račun">
        <a routerLink="/registracija" routerLinkActive="active" ariaCurrentWhenActive="page"
          >Registracija</a
        >
        <a routerLink="/prijava" routerLinkActive="active" ariaCurrentWhenActive="page">Prijava</a>
        <a routerLink="/profil" routerLinkActive="active" ariaCurrentWhenActive="page"
          >Moj profil</a
        >
      </nav>
    </header>
    <main>
      <router-outlet />
    </main>
  `,
})
export class App {}
