import { afterNextRender, Directive, ElementRef, inject } from '@angular/core';

@Directive({
  selector: '[appFocusFormError]',
  host: { tabindex: '-1' },
})
export class FocusFormError {
  constructor() {
    const alert = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    afterNextRender(() => {
      const field = alert.closest('form')?.querySelector<HTMLElement>('[aria-invalid="true"]');
      (field ?? alert).focus();
    });
  }
}
