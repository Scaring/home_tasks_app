/**
 * Secret and personal-data redaction shared by the server logger and the browser logger.
 * Pure: never mutates the input. Server code imports it via `server/shared/logger/redact.ts`.
 */

const REDACTED = '[REDACTED]';

const SECRET_KEYS = new Set([
  'pin',
  'parentpin',
  'x-parent-pin',
  'parentpinhash',
  'pinhash',
  'password',
  'parentpassword',
  'passwordhash',
  'token',
  'verificationtoken',
  'emailverificationtokenhash',
  'code', // invite code
  'codehash',
  'authorization',
  'cookie',
  'set-cookie',
  'mongodb_uri',
]);

const MAX_DEPTH = 8;

export function maskPhone(phone: string): string {
  return `***${phone.slice(-2)}`;
}

export function maskEmail(email: string): string {
  const at = email.indexOf('@');
  return at < 1 ? REDACTED : `${email[0]}***${email.slice(at)}`;
}

/** Scrubs secrets that can hide inside free text such as error messages and stacks. */
export function redactText(text: string): string {
  return text
    .replace(/mongodb(\+srv)?:\/\/[^\s"']+/gi, 'mongodb://[REDACTED]')
    .replace(/\bBearer\s+[\w.~+/=-]+/gi, `Bearer ${REDACTED}`)
    .replace(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g, maskEmail)
    .replace(/\+[1-9]\d{7,14}\b/g, maskPhone);
}

function walk(value: unknown, depth: number, seen: Set<object>): unknown {
  if (typeof value === 'string') return redactText(value);
  if (value === null || typeof value !== 'object') return value;
  if (value instanceof Date) return value;
  if (seen.has(value) || depth >= MAX_DEPTH) return '[TRUNCATED]';

  seen.add(value);
  let result: unknown;
  if (value instanceof Error) {
    // Only these fields: driver errors can carry whole documents (including PINs).
    result = {
      type: value.name,
      message: redactText(value.message),
      stack: value.stack ? redactText(value.stack) : undefined,
      code: (value as { code?: unknown }).code,
    };
  } else if (Array.isArray(value)) {
    result = value.map((item) => walk(item, depth + 1, seen));
  } else {
    result = Object.fromEntries(
      Object.entries(value).map(([key, item]) => {
        const name = key.toLowerCase();
        if (item === undefined || item === null) return [key, item];
        if (SECRET_KEYS.has(name)) return [key, REDACTED];
        if (name === 'phone' || name === 'phonenumber' || name === 'parentphone') return [key, maskPhone(String(item))];
        if (name === 'email' || name === 'parentemail') return [key, maskEmail(String(item))];
        return [key, walk(item, depth + 1, seen)];
      })
    );
  }
  seen.delete(value);
  return result;
}

/** Returns a copy of `value` that is safe to write to a log. Keys match case-insensitively. */
export function redact<T = unknown>(value: T): T {
  return walk(value, 0, new Set()) as T;
}
