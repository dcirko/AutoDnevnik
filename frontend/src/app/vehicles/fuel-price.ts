export function zagrebDate(date = new Date()): string {
  return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Zagreb' }).format(date);
}

function decimal(value: string, digits: number): bigint | null {
  const match = /^(\d{1,10})(?:[.,](\d+))?$/.exec(value.trim());
  if (!match || (match[2]?.length ?? 0) > digits) return null;
  return BigInt(match[1] + (match[2] ?? '').padEnd(digits, '0'));
}

export function validPrice(price: string): boolean {
  return !!decimal(price, 3);
}

function rounded(value: bigint, divisor: bigint, digits: number): string {
  const result = ((value + divisor / 2n) / divisor).toString().padStart(digits + 1, '0');
  return result.slice(0, -digits) + ',' + result.slice(-digits);
}

export function unitPrice(amount: string, quantity: string): string {
  const cents = decimal(amount, 2);
  const millilitres = decimal(quantity, 3);
  return cents !== null && millilitres ? rounded(cents * 10000n, millilitres, 3) : '';
}

export function fuelAmount(quantity: string, price: string): string {
  const millilitres = decimal(quantity, 3);
  const mills = decimal(price, 3);
  return millilitres && mills ? rounded(millilitres * mills, 10000n, 2) : '';
}

export function fuelQuantity(amount: string, price: string): string {
  const cents = decimal(amount, 2);
  const mills = decimal(price, 3);
  return cents && mills ? rounded(cents * 10000n, mills, 3) : '';
}
