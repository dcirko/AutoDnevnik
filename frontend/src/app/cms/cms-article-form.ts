import { FocusFormError } from '../focus-form-error';
import { AccessNotice } from '../access-notice';
import { DatePipe } from '@angular/common';
import { Component, DestroyRef, inject, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { combineLatest, finalize, map, Observable, startWith, Subject, switchMap, tap } from 'rxjs';
import { AuthService } from '../auth/auth.service';
import { NewsService } from '../public/news.service';
import { CmsRichText } from './cms-rich-text';
import { CmsArticle, CmsService, CreatedArticle, cmsError, cmsState } from './cms.service';

import { Icon } from '../icon';
import { Notification } from '../notification';
import { DiscardDialog } from '../discard-dialog';
@Component({
  imports: [
    FocusFormError,
    AccessNotice,
    Icon,
    Notification,
    DiscardDialog,
    DatePipe,
    ReactiveFormsModule,
    RouterLink,
    CmsRichText,
  ],
  templateUrl: './cms-article-form.html',
})
export class CmsArticleForm {
  private readonly cms = inject(CmsService);
  private readonly auth = inject(AuthService);
  private readonly news = inject(NewsService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly forms = inject(FormBuilder);
  private readonly destroyRef = inject(DestroyRef);

  private readonly discard = viewChild.required(DiscardDialog);
  private leaving = false;
  protected readonly account = this.auth.account;
  protected readonly file = signal<File | null>(null);
  protected readonly previewUrl = signal('');
  constructor() {
    this.destroyRef.onDestroy(() => this.clearPreview());
  }

  canLeave() {
    if (
      this.leaving ||
      !this.account() ||
      (!this.form.dirty && !this.file() && !this.imageForm.dirty)
    )
      return true;
    return this.discard().confirm();
  }

  protected selectFile(file: File | null) {
    if (this.pending()) return;
    this.clearPreview();
    this.file.set(file);
    this.imageWarning.set('');
    this.imageError.set(null);
    if (
      file &&
      ['image/png', 'image/jpeg', 'image/webp'].includes(file.type) &&
      file.size <= 2097152
    )
      this.previewUrl.set(URL.createObjectURL(file));
  }
  private clearPreview() {
    if (this.previewUrl()) URL.revokeObjectURL(this.previewUrl());
    this.previewUrl.set('');
  }
  private creation = this.router.currentNavigation()?.extras.info;

  protected readonly refresh = new Subject<void>();
  protected readonly refreshCategories = new Subject<void>();
  protected readonly pending = signal(false);
  protected readonly success = signal('');
  protected readonly error = signal<ReturnType<typeof cmsError> | null>(null);
  protected readonly imageWarning = signal('');
  protected readonly imageError = signal<ReturnType<typeof cmsError> | null>(null);
  protected readonly deletionError = signal<ReturnType<typeof cmsError> | null>(null);
  protected readonly article = signal<CmsArticle | null>(null);
  protected readonly editing = this.route.snapshot.paramMap.has('id');
  protected readonly form = this.forms.nonNullable.group({
    title: '',
    summary: '',
    category_id: this.forms.control<number | null>(null),
    content_html: '',
  });
  protected readonly imageForm = this.forms.nonNullable.group({ alt_text: '' });

  protected readonly initial = toSignal(
    combineLatest([this.route.paramMap, this.refresh.pipe(startWith(undefined))]).pipe(
      switchMap(([params]) => {
        const id = params.get('id');
        return id ? cmsState(this.cms.detail(id)) : this.newArticle();
      }),
      tap((state) => {
        if (state.status === 'ready') {
          this.imageError.set(null);
          this.resetForm(state.value);
          this.imageForm.reset({ alt_text: state.value?.image?.alt ?? '' });
          this.showCreationResult(state.value);
        }
      }),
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

  protected contentChanged(content: string): void {
    this.form.controls.content_html.setValue(content);
    this.form.controls.content_html.markAsDirty();
  }

  protected save(publish = false): void {
    if (this.pending() || this.initial().status !== 'ready') return;

    const article = this.article();
    const input = this.form.getRawValue();
    const file = this.file();
    const fields = Object.keys(this.form.controls);
    if (article) {
      this.send(
        this.cms.update(article.id, input),
        (saved) => {
          this.resetForm(saved);
          this.success.set('Vijest je spremljena.');
        },
        this.error,
        fields,
      );
      return;
    }

    this.send(
      this.cms.create(
        input,
        publish,
        file ? { file, alt: this.imageForm.controls.alt_text.value } : undefined,
      ),
      (created) => {
        this.leaving = true;
        void this.router.navigate(['/urednistvo', created.id, 'uredi'], {
          info: created,
          queryParamsHandling: 'preserve',
        });
      },
      this.error,
      fields,
    );
  }

  protected publish(published: boolean): void {
    const article = this.article();
    if (!article || this.pending() || this.form.dirty || this.file()) return;

    this.send(
      this.cms.changePublication(article.id, published),
      (saved) => {
        this.resetForm(saved);
        this.success.set(published ? 'Vijest je objavljena.' : 'Vijest je povučena.');
      },
      this.error,
      ['content_html'],
    );
  }

  protected uploadImage(entry: CmsArticle, field: HTMLInputElement): void {
    if (this.pending()) return;

    const request = this.cms.uploadImage(
      entry.id,
      this.file(),
      this.imageForm.controls.alt_text.value,
    );
    this.send(
      request,
      (saved) => {
        this.updateImage(entry, saved, field);
        this.success.set('Slika je spremljena.');
      },
      this.imageError,
      ['image', 'alt_text'],
    );
  }

  protected removeImage(entry: CmsArticle, field: HTMLInputElement): void {
    if (this.pending()) return;

    const request = this.cms
      .removeImage(entry.id)
      .pipe(switchMap(() => this.cms.detail(String(entry.id))));
    this.send(
      request,
      (saved) => {
        this.updateImage(entry, saved, field);
        this.success.set('Slika je uklonjena.');
      },
      this.imageError,
    );
  }

  protected confirmDeletion(dialog: HTMLDialogElement): void {
    this.deletionError.set(null);
    dialog.showModal();
  }

  protected cancelDeletion(event: Event): void {
    if (this.pending()) event.preventDefault();
  }

  protected deleteArticle(id: number, dialog: HTMLDialogElement): void {
    if (this.pending()) return;

    this.send(
      this.cms.delete(id),
      () => {
        dialog.close();
        this.leaving = true;
        void this.router.navigate(['/urednistvo'], {
          queryParamsHandling: 'preserve',
          state: { articleDeleted: true },
        });
      },
      this.deletionError,
    );
  }

  private newArticle() {
    return cmsState(this.auth.me()).pipe(
      map((state) => {
        if (state.status !== 'ready') return state;
        if (state.value.data.role === 'user') {
          return {
            status: 'error',
            error: { code: 403, message: 'Nemaš dopuštenje za pristup uredništvu.', fields: {} },
          } as const;
        }
        return { status: 'ready', value: null } as const;
      }),
    );
  }

  private showCreationResult(article: CmsArticle | null): void {
    this.error.set(null);
    this.success.set('');
    const created = this.creation;
    this.creation = undefined;
    if (!(created instanceof CreatedArticle) || article?.id !== created.id) return;

    if (created.failedImage) {
      this.selectFile(created.failedImage.file);
      this.imageForm.reset({ alt_text: created.failedImage.alt });
      this.imageError.set(created.failedImage.error);
      this.imageWarning.set(
        'Nacrt je spremljen bez slike. Provjeri sliku i prenesi je prije objave.',
      );
    } else if (article.status === 'published') {
      this.success.set('Vijest je objavljena.');
    } else if (created.publicationError) {
      this.error.set({
        ...created.publicationError,
        message:
          'Nacrt je spremljen, ali vijest nije objavljena. ' + created.publicationError.message,
      });
    } else {
      this.success.set('Nacrt je spremljen.');
    }
  }

  private resetForm(article: CmsArticle | null): void {
    this.article.set(article);
    this.form.reset({
      title: article?.title ?? '',
      summary: article?.summary ?? '',
      category_id: article?.category.id ?? null,
      content_html: article?.content_html ?? '',
    });
  }

  private updateImage(entry: CmsArticle, saved: CmsArticle, field: HTMLInputElement): void {
    this.article.set({ ...entry, image: saved.image, updated_at: saved.updated_at });
    this.imageForm.reset({ alt_text: saved.image?.alt ?? '' });
    field.value = '';
    this.file.set(null);
    this.clearPreview();
  }

  private send<T>(
    request: Observable<T>,
    next: (result: T) => void,
    errorState: typeof this.error,
    fields: readonly string[] = [],
  ): void {
    errorState.set(null);
    this.success.set('');
    this.pending.set(true);
    request
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.pending.set(false)),
      )
      .subscribe({
        next,
        error: (error: unknown) => errorState.set(cmsError(error, fields)),
      });
  }
}
