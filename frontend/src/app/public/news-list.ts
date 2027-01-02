import { Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { combineLatest, map, startWith, Subject, switchMap, tap } from 'rxjs';
import { ArticleCard } from './article-card';
import { NewsFilters, NewsService } from './news.service';

@Component({
  imports: [ArticleCard, ReactiveFormsModule, RouterLink],
  templateUrl: './news-list.html',
})
export class NewsList {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly news = inject(NewsService);
  private readonly refresh = new Subject<void>();
  private readonly refreshCategories = new Subject<void>();

  protected readonly filters = new FormGroup({
    sort: new FormControl('', { nonNullable: true }),
    q: new FormControl('', { nonNullable: true, validators: Validators.maxLength(200) }),
    category_id: new FormControl('', { nonNullable: true }),
  });

  private readonly query = this.route.queryParamMap.pipe(
    map((params): NewsFilters => ({
      q: params.get('q') ?? undefined,
      category_id: params.get('category_id') ?? undefined,
      sort: params.get('sort') ?? undefined,
      page: params.get('page') ?? undefined,
    })),
    tap(({ q, category_id, sort }) =>
      this.filters.setValue({ sort: sort ?? '', q: q ?? '', category_id: category_id ?? '' }),
    ),
  );

  protected readonly articles = toSignal(
    combineLatest([this.query, this.refresh.pipe(startWith(undefined))]).pipe(
      switchMap(([filters]) => this.news.list(filters)),
    ),
    { requireSync: true },
  );

  protected readonly categories = toSignal(
    this.refreshCategories.pipe(
      startWith(undefined),
      switchMap(() => this.news.categories()),
    ),
    { requireSync: true },
  );

  protected search(): void {
    if (this.filters.invalid) return;

    const { q, category_id, sort } = this.filters.getRawValue();
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { q: q.trim() || null, category_id: category_id || null, sort: sort || null },
    });
  }

  protected retryArticles(): void {
    this.refresh.next();
  }

  protected retryCategories(): void {
    this.refreshCategories.next();
  }
}
