import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { catchError, map, Observable, of, startWith, switchMap } from 'rxjs';
import { accountError } from '../auth/account-error';
import { AuthService } from '../auth/auth.service';
import { ArticleCategory } from '../public/news.service';

export interface CmsArticleSummary {
  id: number;
  title: string;
  summary: string;
  author: string;
  category: ArticleCategory;
  status: 'draft' | 'published';
  published_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface CmsArticle extends CmsArticleSummary {
  content_html: string;
  image: { url: string; alt: string } | null;
}

export interface CmsArticleInput {
  title: string;
  summary: string;
  category_id: number | null;
  content_html: string;
}

interface CmsArticlePage {
  data: CmsArticleSummary[];
  meta: { page: number; last_page: number; per_page: number; total: number };
}

export function cmsError(error: unknown, controls: readonly string[] = []) {
  return {
    ...accountError(error, controls),
    code: error instanceof HttpErrorResponse ? error.status : 0,
  };
}

interface ArticleImage {
  file: File;
  alt: string;
}
export class CreatedArticle {
  constructor(
    readonly id: number,
    readonly publicationError: ReturnType<typeof cmsError> | null = null,
    readonly failedImage: (ArticleImage & { error: ReturnType<typeof cmsError> }) | null = null,
  ) {}
}

type CmsState<T> =
  | { status: 'loading' }
  | { status: 'ready'; value: T }
  | { status: 'error'; error: ReturnType<typeof cmsError> };

export function cmsState<T>(request: Observable<T>): Observable<CmsState<T>> {
  return request.pipe(
    map((value): CmsState<T> => ({ status: 'ready', value })),
    catchError((error: unknown) => of<CmsState<T>>({ status: 'error', error: cmsError(error) })),
    startWith({ status: 'loading' } as const),
  );
}

@Injectable({ providedIn: 'root' })
export class CmsService {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);
  private readonly url = '/api/v1/cms/articles';

  list(params: Record<string, string>) {
    return this.http.get<CmsArticlePage>(this.url, { params });
  }

  detail(id: string) {
    return this.http
      .get<{ data: CmsArticle }>(this.url + '/' + encodeURIComponent(id))
      .pipe(map(({ data }) => data));
  }

  create(article: CmsArticleInput, publish: boolean, image?: ArticleImage) {
    return this.auth
      .withCsrf(() => this.http.post<{ data: CmsArticle }>(this.url, article))
      .pipe(
        switchMap(({ data: draft }) => {
          const saved = new CreatedArticle(draft.id);
          if (!image) return of(saved);
          return this.uploadImage(draft.id, image.file, image.alt).pipe(
            map(() => saved),
            catchError((error: unknown) =>
              of(
                new CreatedArticle(draft.id, null, {
                  ...image,
                  error: cmsError(error, ['image', 'alt_text']),
                }),
              ),
            ),
          );
        }),
        switchMap((saved) => {
          if (!publish || saved.failedImage) return of(saved);

          return this.changePublication(saved.id, true).pipe(
            map(() => saved),
            catchError((error: unknown) =>
              of(new CreatedArticle(saved.id, cmsError(error, ['content_html']))),
            ),
          );
        }),
      );
  }

  update(id: number, article: CmsArticleInput) {
    return this.auth
      .withCsrf(() => this.http.patch<{ data: CmsArticle }>(this.url + '/' + id, article))
      .pipe(map(({ data }) => data));
  }

  changePublication(id: number, published: boolean) {
    return this.auth
      .withCsrf(() =>
        this.http.put<{ data: CmsArticle }>(this.url + '/' + id + '/publication', { published }),
      )
      .pipe(map(({ data }) => data));
  }

  uploadImage(id: number, file: File | null, alt: string) {
    const body = new FormData();
    if (file) body.set('image', file);
    body.set('alt_text', alt);
    return this.auth
      .withCsrf(() => this.http.post<{ data: CmsArticle }>(this.url + '/' + id + '/image', body))
      .pipe(map(({ data }) => data));
  }

  removeImage(id: number) {
    return this.auth.withCsrf(() => this.http.delete<void>(this.url + '/' + id + '/image'));
  }

  delete(id: number) {
    return this.auth.withCsrf(() => this.http.delete<void>(this.url + '/' + id));
  }
}
