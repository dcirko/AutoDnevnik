import { DatePipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { combineLatest, startWith, Subject, switchMap } from 'rxjs';
import { NewsService } from './news.service';

@Component({
  imports: [DatePipe, RouterLink],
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

  protected retry(): void {
    this.refresh.next();
  }
}
