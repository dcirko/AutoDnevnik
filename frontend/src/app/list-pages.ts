import { Component, computed, input, linkedSignal, output } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup } from '@angular/forms';

export class LocalList {
  readonly filters = new FormGroup({
    q: new FormControl('', { nonNullable: true }),
    filter: new FormControl('', { nonNullable: true }),
    sort: new FormControl('', { nonNullable: true }),
  });
  private readonly changes = toSignal(this.filters.valueChanges, {
    initialValue: this.filters.getRawValue(),
  });
  readonly criteria = computed(() => {
    const { q, filter, sort } = this.changes();
    return { q: q?.trim().toLocaleLowerCase('hr') ?? '', filter, sort };
  });
  readonly active = computed(() => Object.values(this.criteria()).some(Boolean));
  readonly page = linkedSignal({ source: this.criteria, computation: () => 1 });

  paginate<T>(items: T[], size = 10) {
    const last_page = Math.max(1, Math.ceil(items.length / size));
    const page = Math.min(this.page(), last_page);
    return { page, last_page, items: items.slice((page - 1) * size, page * size) };
  }
}

@Component({
  selector: 'app-list-pages',
  template: `
    @let meta = pagination();
    @if (meta.last_page > 1 || meta.page > 1) {
      <nav [attr.aria-label]="label()">
        <button
          type="button"
          [disabled]="disabled() || meta.page <= 1"
          (click)="changePage.emit(meta.page - 1)"
        >
          Prethodna
        </button>
        <span>Stranica {{ meta.page }} od {{ meta.last_page }}</span>
        <button
          type="button"
          [disabled]="disabled() || meta.page >= meta.last_page"
          (click)="changePage.emit(meta.page + 1)"
        >
          Sljedeća
        </button>
      </nav>
    }
  `,
  styles: `
    nav {
      display: flex;
      flex-wrap: wrap;
      justify-content: center;
      align-items: center;
      gap: 0.75rem;
      margin-top: 1rem;
    }
    button {
      min-height: 2.75rem;
      padding: 0.5rem 0.75rem;
      border: 1px solid var(--color-secondary);
      border-radius: 0.4rem;
      background: var(--color-surface);
      color: var(--color-secondary);
      font: inherit;
      font-weight: 650;
      cursor: pointer;
    }
    button:hover:not(:disabled) {
      background: var(--color-surface-hover);
    }
    button:disabled {
      opacity: 0.55;
      cursor: default;
    }
    @media (max-width: 32rem) {
      span {
        order: -1;
        flex-basis: 100%;
        text-align: center;
      }
    }
  `,
})
export class ListPages {
  readonly label = input.required<string>();
  readonly pagination = input.required<{ page: number; last_page: number }>();
  readonly disabled = input(false);
  readonly changePage = output<number>();
}
