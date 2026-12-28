import { inject, LOCALE_ID, Pipe, PipeTransform } from '@angular/core';

@Pipe({ name: 'euro' })
export class EuroPipe implements PipeTransform {
  private readonly euro = new Intl.NumberFormat(inject(LOCALE_ID), {
    style: 'currency',
    currency: 'EUR',
  });

  transform(amount: string): string {
    const [whole, cents = ''] = amount.split('.');
    return this.euro
      .formatToParts(BigInt(whole))
      .map(({ type, value }) => (type === 'fraction' ? cents.padEnd(2, '0') : value))
      .join('');
  }
}
