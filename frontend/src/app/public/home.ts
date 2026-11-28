import { Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { ArticleCard } from './article-card';
import { NewsService } from './news.service';

@Component({
  imports: [ArticleCard, RouterLink],
  templateUrl: './home.html',
})
export class Home {
  protected readonly latest = toSignal(inject(NewsService).list(), { requireSync: true });
}
