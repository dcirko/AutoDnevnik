import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { catchError, map, Observable, of, startWith } from 'rxjs';

export interface ArticleCategory {
  id: number;
  name: string;
}

export interface ArticleSummary {
  id: number;
  title: string;
  summary: string;
  author: string;
  category: ArticleCategory;
  published_at: string;
  image: { url: string; alt: string } | null;
}

interface Article extends ArticleSummary {
  content_html: string;
}

export interface NewsFilters {
  page?: string;
  sort?: string;
  q?: string;
  category_id?: string;
}

interface ArticlePage {
  data: ArticleSummary[];
  meta: { page: number; last_page: number; per_page: number; total: number };
}

type NewsState<T> =
  { status: 'loading' } | { status: 'ready'; value: T } | { status: 'error'; code: number };

function newsState<T>(request: Observable<T>): Observable<NewsState<T>> {
  return request.pipe(
    map((value): NewsState<T> => ({ status: 'ready', value })),
    catchError((error: unknown) =>
      of<NewsState<T>>({
        status: 'error',
        code: error instanceof HttpErrorResponse ? error.status : 0,
      }),
    ),
    startWith({ status: 'loading' } as const),
  );
}

@Injectable({ providedIn: 'root' })
export class NewsService {
  private readonly http = inject(HttpClient);

  list({ q, category_id, page, sort }: NewsFilters = {}) {
    const params = {
      ...(q ? { q } : {}),
      ...(category_id ? { category_id } : {}),
      ...(sort ? { sort } : {}),
      ...(page ? { page } : {}),
    };
    return newsState(this.http.get<ArticlePage>('/api/v1/articles', { params }));
  }

  detail(id: string) {
    return newsState(
      this.http
        .get<{ data: Article }>('/api/v1/articles/' + encodeURIComponent(id))
        .pipe(map(({ data }) => data)),
    );
  }

  categories() {
    return newsState(
      this.http
        .get<{ data: ArticleCategory[] }>('/api/v1/categories')
        .pipe(map(({ data }) => data)),
    );
  }
}
