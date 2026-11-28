import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

@Component({
  imports: [RouterLink, RouterLinkActive, RouterOutlet],
  selector: 'app-root',
  template: `
    <header class="site-header">
      <a routerLink="/" aria-label="AutoDnevnik, početna">AutoDnevnik</a>
      <nav aria-label="Javne stranice">
        <a routerLink="/vijesti" routerLinkActive="active" ariaCurrentWhenActive="page">
          Vijesti i savjeti
        </a>
        <a routerLink="/o-projektu" routerLinkActive="active" ariaCurrentWhenActive="page">
          O projektu
        </a>
      </nav>
      <nav aria-label="Korisnički račun">
        <a routerLink="/registracija" routerLinkActive="active" ariaCurrentWhenActive="page"
          >Registracija</a
        >
        <a routerLink="/prijava" routerLinkActive="active" ariaCurrentWhenActive="page">Prijava</a>
        <a routerLink="/vozila" routerLinkActive="active" ariaCurrentWhenActive="page">
          Moja vozila
        </a>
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
