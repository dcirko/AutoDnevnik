import { Icon } from '../icon';
import { Subject, startWith, switchMap } from 'rxjs';
import { FleetOverview } from '../vehicles/fleet-overview';
import { Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { AuthService } from '../auth/auth.service';
import { ArticleCard } from './article-card';
import { NewsService } from './news.service';

@Component({
  imports: [Icon, FleetOverview, ArticleCard, RouterLink],
  templateUrl: './home.html',
})
export class Home {
  protected readonly account = inject(AuthService).account;
  private readonly news = inject(NewsService);
  protected readonly refresh = new Subject<void>();
  protected readonly latest = toSignal(
    this.refresh.pipe(
      startWith(undefined),
      switchMap(() => this.news.list()),
    ),
    { requireSync: true },
  );
}
