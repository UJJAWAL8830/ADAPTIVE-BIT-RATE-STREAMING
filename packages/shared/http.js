export class HttpError extends Error {
  constructor(status, message, options) {
    super(message, options);
    this.name = "HttpError";
    this.status = status;
  }
}

export function sendSuccess(res, data, status = 200) {
  return res.status(status).json({ success: true, ...data });
}

export function sendFailure(res, status, message) {
  return res.status(status).json({ success: false, message });
}

export function createErrorHandler(logger) {
  return (error, _req, res, _next) => {
    logger.error({ err: error }, "Request failed");
    const status = error instanceof HttpError ? error.status : 500;
    const message = error instanceof HttpError ? error.message : "Internal server error";
    return sendFailure(res, status, message);
  };
}
