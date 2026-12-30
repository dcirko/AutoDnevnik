import { FleetOverview } from '../vehicles/fleet-overview';
import { Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { AuthService } from '../auth/auth.service';
import { ArticleCard } from './article-card';
import { NewsService } from './news.service';

@Component({
  imports: [FleetOverview, ArticleCard, RouterLink],
  templateUrl: './home.html',
})
export class Home {
  protected readonly account = inject(AuthService).account;
  protected readonly latest = toSignal(inject(NewsService).list(), { requireSync: true });
}
