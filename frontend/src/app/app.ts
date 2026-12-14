import { Component, inject } from '@angular/core';
import { catchError, EMPTY } from 'rxjs';
import { AuthService } from './auth/auth.service';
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
        @if (auth.signedIn()) {
          <a routerLink="/planer" routerLinkActive="active" ariaCurrentWhenActive="page"
            >Planer putovanja</a
          >
        }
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
export class App {
  protected readonly auth = inject(AuthService);

  constructor() {
    this.auth
      .me()
      .pipe(catchError(() => EMPTY))
      .subscribe();
  }
}
