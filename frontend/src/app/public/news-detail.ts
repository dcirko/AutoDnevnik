import { Icon } from '../icon';
import { ArticleCard } from './article-card';
import { DatePipe } from '@angular/common';
import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { combineLatest, startWith, Subject, switchMap } from 'rxjs';
import { NewsService } from './news.service';

@Component({
  imports: [Icon, ArticleCard, DatePipe, RouterLink],
  templateUrl: './news-detail.html',
})
export class NewsDetail {
  private readonly route = inject(ActivatedRoute);
  private readonly news = inject(NewsService);
  private readonly refresh = new Subject<void>();

  protected readonly article = toSignal(
    combineLatest([this.route.paramMap, this.refresh.pipe(startWith(undefined))]).pipe(
      switchMap(([params]) => this.news.detail(params.get('id') ?? '')),
    ),
    { requireSync: true },
  );

  private readonly latest = toSignal(this.news.list(), { requireSync: true });
  protected readonly more = computed(() => {
    const current = this.article(),
      list = this.latest();
    if (current.status !== 'ready' || list.status !== 'ready') return [];
    return list.value.data.filter((item) => item.id !== current.value.id).slice(0, 2);
  });
  protected retry(): void {
    this.refresh.next();
  }
}
