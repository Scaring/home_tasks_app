/**
 * Custom HTTP error class used by backend module services.
 * Allows domain services to signal specific HTTP status codes (400, 404, 409)
 * without coupling business logic directly to Express `res` objects.
 */
export class HttpError extends Error {
  public readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
    this.name = 'HttpError';
  }
}
