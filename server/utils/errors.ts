export class HttpError extends Error {
  status: number;
  field?: string;
  extra?: Record<string, unknown>;

  constructor(status: number, message: string, field?: string, extra?: Record<string, unknown>) {
    super(message);
    this.name = 'HttpError';
    this.status = status;
    this.field = field;
    this.extra = extra;
  }
}

export function fail(
  status: number,
  message: string,
  field?: string,
  extra?: Record<string, unknown>
): never {
  throw new HttpError(status, message, field, extra);
}
