import { Component, ElementRef, viewChild } from '@angular/core';
import { CanDeactivateFn } from '@angular/router';
import { Icon } from './icon';

@Component({
  selector: 'app-discard-dialog',
  imports: [Icon],
  template: `<dialog
    #dialog
    class="confirmation"
    aria-labelledby="discard-title"
    (close)="finish(dialog.returnValue)"
  >
    <app-icon name="warning" />
    <h2 id="discard-title">Odbaciti promjene?</h2>
    <p>Ako napustiš obrazac, izgubit ćeš promjene koje još nisi spremio.</p>
    <form method="dialog">
      <button autofocus value="cancel">Odustani</button
      ><button class="destructive" value="discard">Odbaci promjene</button>
    </form>
  </dialog>`,
})
export class DiscardDialog {
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');
  private resolve?: (answer: boolean) => void;
  confirm() {
    const dialog = this.dialog().nativeElement;
    if (dialog.open) return false;
    dialog.returnValue = '';
    dialog.showModal();
    return new Promise<boolean>((resolve) => (this.resolve = resolve));
  }
  protected finish(value: string) {
    this.resolve?.(value === 'discard');
    this.resolve = undefined;
  }
}
export const confirmChanges: CanDeactivateFn<{ canLeave(): boolean | Promise<boolean> }> = (page) =>
  page.canLeave();
