import {
  afterNextRender,
  Component,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  input,
  output,
  SecurityContext,
  signal,
  viewChild,
} from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';
import { Editor } from '@tiptap/core';
import StarterKit from '@tiptap/starter-kit';

import { Icon } from '../icon';
@Component({
  imports: [Icon],
  selector: 'app-cms-rich-text',
  template: `
    <div class="cms-editor" [class.invalid]="invalid()">
      <div class="cms-tools" role="group" aria-label="Oblikovanje teksta">
        @for (format of formats; track format.name) {
          <button
            type="button"
            class="text-action"
            [attr.aria-label]="format.label"
            [title]="format.label"
            [attr.aria-pressed]="active().includes(format.name)"
            [disabled]="disabled() || !editor()"
            (click)="toggle(format.name)"
          >
            @switch (format.name) {
              @case ('bold') {
                <strong>B</strong>
              }
              @case ('italic') {
                <i>I</i>
              }
              @default {
                <app-icon name="list" />
              }
            }
          </button>
        }
      </div>
      <div #surface class="cms-editor-surface"></div>
    </div>
  `,
})
export class CmsRichText {
  private readonly sanitizer = inject(DomSanitizer);
  private readonly surface = viewChild.required<ElementRef<HTMLElement>>('surface');
  protected readonly editor = signal<Editor | null>(null);
  protected readonly active = signal<string[]>([]);
  protected readonly formats = [
    { name: 'bold', label: 'Podebljano' },
    { name: 'italic', label: 'Kurziv' },
    { name: 'bulletList', label: 'Popis' },
  ] as const;

  readonly content = input.required<string>();
  readonly disabled = input(false);
  readonly invalid = input(false);
  readonly changed = output<string>();

  constructor() {
    afterNextRender(() => {
      const editor = new Editor({
        element: this.surface().nativeElement,
        editable: !this.disabled(),
        extensions: [
          StarterKit.configure({
            heading: { levels: [2, 3] },
            code: false,
            codeBlock: false,
            horizontalRule: false,
            link: false,
            strike: false,
            underline: false,
          }),
        ],
        editorProps: {
          attributes: {
            role: 'textbox',
            'aria-label': 'Sadržaj vijesti',
            'aria-multiline': 'true',
            'aria-required': 'true',
            'aria-describedby': 'cms-content-error',
          },
        },
        onUpdate: ({ editor }) => this.changed.emit(editor.getHTML()),
        onTransaction: ({ editor }) =>
          this.active.set(
            this.formats.filter(({ name }) => editor.isActive(name)).map(({ name }) => name),
          ),
      });
      this.editor.set(editor);
    });
    effect(() => {
      const content = this.sanitizer.sanitize(SecurityContext.HTML, this.content()) ?? '';
      this.editor()?.commands.setContent(content, { emitUpdate: false });
    });
    effect(() => {
      const editor = this.editor();
      const disabled = this.disabled();
      const invalid = this.invalid();
      editor?.setEditable(!disabled, false);
      editor?.view.dom.setAttribute('aria-invalid', String(invalid));
    });
    inject(DestroyRef).onDestroy(() => this.editor()?.destroy());
  }

  protected toggle(name: (typeof this.formats)[number]['name']): void {
    const chain = this.editor()?.chain().focus();
    if (name === 'bold') chain?.toggleBold().run();
    if (name === 'italic') chain?.toggleItalic().run();
    if (name === 'bulletList') chain?.toggleBulletList().run();
  }
}
