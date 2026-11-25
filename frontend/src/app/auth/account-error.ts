import { HttpErrorResponse } from '@angular/common/http';

export function accountError(error: unknown, controls: readonly string[] = []) {
  const fields: Record<string, string> = {};
  const fallback = { message: 'Usluga trenutačno nije dostupna. Pokušaj ponovno.', fields };
  const payload: unknown = error instanceof HttpErrorResponse ? error.error : null;
  if (!payload || typeof payload !== 'object' || !('error' in payload)) return fallback;

  const details = payload.error;
  if (!details || typeof details !== 'object') return fallback;

  if ('fields' in details && details.fields && typeof details.fields === 'object') {
    for (const control of controls) {
      const messages: unknown = Reflect.get(details.fields, control);
      if (Array.isArray(messages) && typeof messages[0] === 'string') fields[control] = messages[0];
    }
  }

  const message =
    'message' in details && typeof details.message === 'string'
      ? details.message
      : fallback.message;
  return { message, fields };
}
