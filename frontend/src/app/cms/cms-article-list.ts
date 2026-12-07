import { DatePipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { combineLatest, startWith, Subject, switchMap } from 'rxjs';
import { CmsService, cmsState } from './cms.service';

@Component({
  imports: [DatePipe, ReactiveFormsModule, RouterLink],
  templateUrl: './cms-article-list.html',
})
export class CmsArticleList {
  private readonly cms = inject(CmsService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  protected readonly deleted =
    this.router.currentNavigation()?.extras.state?.['articleDeleted'] === true;
  protected readonly refresh = new Subject<void>();
  protected readonly filters = new FormGroup({ q: new FormControl('', { nonNullable: true }) });

  protected readonly articles = toSignal(
    combineLatest([this.route.queryParamMap, this.refresh.pipe(startWith(undefined))]).pipe(
      switchMap(([params]) => {
        const query = params.get('q') ?? '';
        this.filters.controls.q.setValue(query);
        return cmsState(this.cms.list(query, params.get('page') ?? '1'));
      }),
    ),
    { requireSync: true },
  );

  protected search(): void {
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { q: this.filters.controls.q.value.trim() || null },
    });
  }
}
