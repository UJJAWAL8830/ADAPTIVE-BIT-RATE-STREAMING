import type { ErrorRequestHandler, Response } from "express";
import type { Logger } from "pino";

export class HttpError extends Error {
  status: number;
  constructor(status: number, message: string, options?: ErrorOptions);
}
export function sendSuccess<T extends object>(res: Response, data: T, status?: number): Response;
export function sendFailure(res: Response, status: number, message: string): Response;
export function createErrorHandler(logger: Logger): ErrorRequestHandler;
