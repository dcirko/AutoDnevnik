import { AccessNotice } from '../access-notice';
import { Icon } from '../icon';
import { Notification } from '../notification';
import { NewsService } from '../public/news.service';
import { DatePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { combineLatest, startWith, Subject, switchMap } from 'rxjs';
import { CmsService, cmsState } from './cms.service';

@Component({
  imports: [AccessNotice, Icon, Notification, DatePipe, ReactiveFormsModule, RouterLink],
  templateUrl: './cms-article-list.html',
})
export class CmsArticleList {
  private readonly cms = inject(CmsService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  protected readonly deleted =
    this.router.currentNavigation()?.extras.state?.['articleDeleted'] === true;
  protected readonly refresh = new Subject<void>();
  protected readonly topics = toSignal(inject(NewsService).categories(), { requireSync: true });
  protected readonly filters = new FormGroup({
    sort: new FormControl('', { nonNullable: true }),
    status: new FormControl('', { nonNullable: true }),
    category_id: new FormControl('', { nonNullable: true }),
    q: new FormControl('', { nonNullable: true }),
  });

  protected readonly filtered = signal(false);
  protected readonly articles = toSignal(
    combineLatest([this.route.queryParamMap, this.refresh.pipe(startWith(undefined))]).pipe(
      switchMap(([params]) => {
        const sort = params.get('sort') ?? '',
          q = params.get('q') ?? '',
          status = params.get('status') ?? '',
          category_id = params.get('category_id') ?? '';
        this.filtered.set(Boolean(q || status || category_id));
        this.filters.reset({ q, status, category_id, sort });
        return cmsState(
          this.cms.list({
            q,
            page: params.get('page') ?? '1',
            ...(sort ? { sort } : {}),
            ...(status ? { status } : {}),
            ...(category_id ? { category_id } : {}),
          }),
        );
      }),
    ),
    { requireSync: true },
  );

  protected readonly empty = computed(() => {
    const list = this.articles();
    return (
      list.status === 'ready' &&
      !list.value.data.length &&
      list.value.meta.page === 1 &&
      !this.filtered()
    );
  });
  protected search(): void {
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: {
        sort: this.filters.controls.sort.value || null,
        q: this.filters.controls.q.value.trim() || null,
        status: this.filters.controls.status.value || null,
        category_id: this.filters.controls.category_id.value || null,
      },
    });
  }
}
