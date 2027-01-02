import { ListPages, LocalList } from '../list-pages';
import { AccessNotice } from '../access-notice';
import { NgTemplateOutlet } from '@angular/common';
import { afterNextRender, computed, Injector } from '@angular/core';
import { Icon } from '../icon';
import { Notification } from '../notification';
import { Component, DestroyRef, ElementRef, inject, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { finalize, startWith, Subject, switchMap } from 'rxjs';
import { ArticleCategory } from '../public/news.service';
import { AdminService } from './admin.service';
import { cmsError, cmsState } from './cms.service';

@Component({
  imports: [
    ListPages,
    AccessNotice,
    NgTemplateOutlet,
    Icon,
    Notification,
    ReactiveFormsModule,
    RouterLink,
  ],
  templateUrl: './admin-categories.html',
})
export class AdminCategories {
  private readonly admin = inject(AdminService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly injector = inject(Injector);
  private readonly nameInput = viewChild<ElementRef<HTMLInputElement>>('nameInput');
  protected readonly refresh = new Subject<void>();
  protected readonly categories = toSignal(
    this.refresh.pipe(
      startWith(undefined),
      switchMap(() => cmsState(this.admin.categories())),
    ),
    { requireSync: true },
  );
  protected readonly browsing = new LocalList();
  protected readonly visible = computed(() => {
    const state = this.categories();
    const { q, sort, filter } = this.browsing.criteria();
    const matches = (state.status === 'ready' ? state.value : []).filter(
      (category) =>
        (!filter ||
          (filter === 'empty' ? !category.articles_count : category.articles_count > 0)) &&
        category.name.toLocaleLowerCase('hr').includes(q),
    );
    if (sort === 'count') matches.sort((a, b) => b.articles_count - a.articles_count);
    return this.browsing.paginate(matches, 15);
  });
  protected readonly form = new FormGroup({
    name: new FormControl('', { nonNullable: true }),
  });
  protected readonly editing = signal<ArticleCategory | null>(null);
  protected readonly pending = signal(false);
  protected readonly error = signal<ReturnType<typeof cmsError> | null>(null);
  protected readonly formError = signal('');
  protected readonly success = signal('');
  protected readonly deleting = signal<ArticleCategory | null>(null);

  protected edit(category: ArticleCategory): void {
    this.editing.set(category);
    this.form.reset({ name: category.name });
    this.formError.set('');
    this.error.set(null);
    this.success.set('');
    afterNextRender(() => this.nameInput()?.nativeElement.focus(), { injector: this.injector });
  }

  protected cancelEdit(): void {
    this.editing.set(null);
    this.form.reset();
    this.formError.set('');
    this.error.set(null);
  }

  protected save(): void {
    if (this.pending()) return;
    this.error.set(null);
    this.formError.set('');
    this.success.set('');
    const name = this.form.controls.name.value.trim();
    if (!name) {
      this.formError.set('Unesi naziv kategorije.');
      this.nameInput()?.nativeElement.focus();
      return;
    }

    const category = this.editing();
    const request = category
      ? this.admin.renameCategory(category.id, name)
      : this.admin.createCategory(name);
    this.pending.set(true);
    request
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.pending.set(false)),
      )
      .subscribe({
        next: () => {
          this.cancelEdit();
          this.browsing.filters.reset();
          this.success.set(category ? 'Naziv je spremljen.' : 'Kategorija je dodana.');
          this.refresh.next();
        },
        error: (error: unknown) => {
          const failure = cmsError(error, ['name']);
          this.error.set(failure);
          this.formError.set(failure.fields['name'] ?? '');
        },
      });
  }

  protected confirmDelete(category: ArticleCategory, dialog: HTMLDialogElement): void {
    this.error.set(null);
    this.success.set('');
    this.deleting.set(category);
    dialog.showModal();
  }

  protected remove(dialog: HTMLDialogElement): void {
    const category = this.deleting();
    if (!category || this.pending()) return;
    dialog.close();
    this.pending.set(true);
    this.admin
      .deleteCategory(category.id)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.pending.set(false)),
      )
      .subscribe({
        next: () => {
          if (this.editing()?.id === category.id) this.cancelEdit();
          this.success.set('Kategorija je obrisana.');
          this.refresh.next();
        },
        error: (error: unknown) => this.error.set(cmsError(error)),
      });
  }
}
