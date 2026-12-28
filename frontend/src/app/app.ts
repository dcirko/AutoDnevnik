import { NgTemplateOutlet } from '@angular/common';
import { Component, ElementRef, inject, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import {
  NavigationEnd,
  NavigationSkipped,
  Router,
  RouterLink,
  RouterLinkActive,
  RouterOutlet,
} from '@angular/router';
import { finalize, fromEvent, map } from 'rxjs';
import { AuthService, roleNames } from './auth/auth.service';
import { accountError } from './auth/account-error';

@Component({
  imports: [NgTemplateOutlet, RouterLink, RouterLinkActive, RouterOutlet],
  selector: 'app-root',
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  protected readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly drawer = viewChild<ElementRef<HTMLDialogElement>>('drawer');
  private readonly media = matchMedia('(max-width: 48rem)');
  protected readonly mobile = toSignal(
    fromEvent(this.media, 'change').pipe(map(() => this.media.matches)),
    { initialValue: this.media.matches },
  );
  protected readonly account = this.auth.account;
  protected readonly roleNames = roleNames;
  protected readonly compact = signal(false);
  protected readonly adminOpen = signal(false);
  protected readonly signingOut = signal(false);
  protected readonly logoutError = signal('');

  constructor() {
    this.auth.loadSession();
    this.router.events.pipe(takeUntilDestroyed()).subscribe((event) => {
      if (event instanceof NavigationEnd || event instanceof NavigationSkipped) this.closeDrawer();
      if (event instanceof NavigationEnd) {
        this.adminOpen.set(event.urlAfterRedirects.startsWith('/administracija/'));
      }
    });
  }

  protected closeDrawer() {
    this.drawer()?.nativeElement.close();
  }

  protected toggleAdmin() {
    if (!this.mobile() && this.compact()) {
      this.compact.set(false);
      this.adminOpen.set(true);
    } else {
      this.adminOpen.update((open) => !open);
    }
  }

  protected logout() {
    if (this.signingOut()) return;
    this.signingOut.set(true);
    this.logoutError.set('');
    this.auth
      .logout()
      .pipe(finalize(() => this.signingOut.set(false)))
      .subscribe({
        next: () => void this.router.navigateByUrl('/prijava'),
        error: (error: unknown) => {
          if (this.account() === null) {
            void this.router.navigateByUrl('/prijava');
            return;
          }
          this.compact.set(false);
          this.logoutError.set(accountError(error).message);
        },
      });
  }
}
