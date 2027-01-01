import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map } from 'rxjs';
import { AccountProfile, AuthService } from '../auth/auth.service';
import { ArticleCategory } from '../public/news.service';

export interface AdminUser extends AccountProfile {
  is_active: boolean;
}

export type AdminUserChanges = Partial<Pick<AdminUser, 'role' | 'is_active'>>;

interface AdminUserPage {
  data: AdminUser[];
  meta: { page: number; last_page: number; per_page: number; total: number };
}

@Injectable({ providedIn: 'root' })
export class AdminService {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);
  private readonly categoriesUrl = '/api/v1/admin/categories';
  private readonly usersUrl = '/api/v1/admin/users';

  categories() {
    return this.http
      .get<{ data: (ArticleCategory & { articles_count: number })[] }>(this.categoriesUrl)
      .pipe(map(({ data }) => data));
  }

  createCategory(name: string) {
    return this.auth
      .withCsrf(() => this.http.post<{ data: ArticleCategory }>(this.categoriesUrl, { name }))
      .pipe(map(({ data }) => data));
  }

  renameCategory(id: number, name: string) {
    return this.auth
      .withCsrf(() =>
        this.http.patch<{ data: ArticleCategory }>(this.categoriesUrl + '/' + id, { name }),
      )
      .pipe(map(({ data }) => data));
  }

  deleteCategory(id: number) {
    return this.auth.withCsrf(() => this.http.delete<void>(this.categoriesUrl + '/' + id));
  }

  users(params: Record<string, string>) {
    return this.http.get<AdminUserPage>(this.usersUrl, { params });
  }

  updateUser(id: number, changes: AdminUserChanges) {
    return this.auth
      .withCsrf(() => this.http.patch<{ data: AdminUser }>(this.usersUrl + '/' + id, changes))
      .pipe(map(({ data }) => data));
  }
}
