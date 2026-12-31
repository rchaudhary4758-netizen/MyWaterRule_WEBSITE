export class ApiError extends Error {
  public readonly statusCode: number;
  public readonly code: string;
  public readonly details?: unknown;
  public readonly isOperational: boolean;

  constructor(message: string, statusCode = 500, code = 'internalServerError', details?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
    this.isOperational = true;
    Object.setPrototypeOf(this, new.target.prototype);
  }

  static badRequest(message = 'Bad request', details?: unknown): ApiError {
    return new ApiError(message, 400, 'badRequest', details);
  }

  static unauthorized(message = 'Authentication required'): ApiError {
    return new ApiError(message, 401, 'unauthorized');
  }

  static forbidden(message = 'You do not have permission to perform this action'): ApiError {
    return new ApiError(message, 403, 'forbidden');
  }

  static notFound(message = 'Resource not found'): ApiError {
    return new ApiError(message, 404, 'notFound');
  }

  static conflict(message = 'Resource conflict'): ApiError {
    return new ApiError(message, 409, 'conflict');
  }

  static notImplemented(message = 'Endpoint not implemented yet'): ApiError {
    return new ApiError(message, 501, 'notImplemented');
  }
}
