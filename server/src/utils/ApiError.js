// An error we throw on purpose. The central error handler turns it into the standard response:
//   { success: false, message, errors?, code? }
//
//   throw ApiError.notFound('Course not found');
//   throw ApiError.validation([{ field: 'title', message: 'Title is required' }]);
//   throw new ApiError(402, 'Payment has not been completed', { code: 'NOT_PAID', meta: { paymentStatus } });
class ApiError extends Error {
  constructor(statusCode, message, { errors, code, meta, detail } = {}) {
    super(message);
    this.name = 'ApiError';
    // PRIVATE: written to the server log by the global error handler, never sent to the client
    this.detail = detail;
    this.statusCode = statusCode;
    this.errors = errors; // [{ field, message }], for 400 validation failures
    this.code = code; // stable machine-readable code the client can switch on (for example INVALID_ID)
    this.meta = meta; // extra fields to include in the response body
  }

  static badRequest(message = 'Bad request', options) {
    return new ApiError(400, message, options);
  }

  // Accepts [{ field, message }] or a { field: message } map, and always stores the array form
  static validation(errors) {
    const list = Array.isArray(errors)
      ? errors
      : Object.entries(errors || {}).map(([field, message]) => ({ field, message }));
    return new ApiError(400, 'Validation failed', { errors: list });
  }

  static unauthorized(message = 'Not authorized', options) {
    return new ApiError(401, message, options);
  }

  static forbidden(message = 'Forbidden', options) {
    return new ApiError(403, message, options);
  }

  static notFound(message = 'Not found', options) {
    return new ApiError(404, message, options);
  }

  static conflict(message = 'Conflict', options) {
    return new ApiError(409, message, options);
  }
}

module.exports = { ApiError };
