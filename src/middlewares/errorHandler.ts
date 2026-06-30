import { Request, Response, NextFunction } from 'express';
import mongoose from 'mongoose';
import { ApiError } from '../utils/ApiError';
import { env } from '../config/env';

interface ErrorBody {
  success: false;
  message: string;
  errors?: unknown;
  stack?: string;
}

/**
 * Centralized error handler — the last middleware in the stack. Translates
 * known error types into appropriate HTTP status codes and a uniform body.
 *
 * Express identifies an error handler by its four-argument signature, so
 * `next` must remain in the signature even though it is unused.
 */
export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void {
  let statusCode = 500;
  let message = 'Internal server error';
  let errors: unknown;

  if (err instanceof ApiError) {
    statusCode = err.statusCode;
    message = err.message;
  } else if (err instanceof mongoose.Error.ValidationError) {
    statusCode = 400;
    message = 'Validation failed';
    errors = Object.values(err.errors).map((e) => e.message);
  } else if (err instanceof mongoose.Error.CastError) {
    statusCode = 400;
    message = `Invalid value for field "${err.path}"`;
  } else if (isDuplicateKeyError(err)) {
    statusCode = 409;
    const field = Object.keys(err.keyValue ?? {})[0] ?? 'field';
    message = `A record with that ${field} already exists`;
  } else if (err instanceof Error) {
    message = err.message || message;
  }

  // Server-side errors are unexpected — log them for diagnosis.
  if (statusCode >= 500) {
    console.error('[error]', err);
  }

  const body: ErrorBody = { success: false, message };
  if (errors) {
    body.errors = errors;
  }
  if (!env.isProduction && err instanceof Error) {
    body.stack = err.stack;
  }

  res.status(statusCode).json(body);
}

interface MongoDuplicateKeyError extends Error {
  code: number;
  keyValue?: Record<string, unknown>;
}

function isDuplicateKeyError(err: unknown): err is MongoDuplicateKeyError {
  return (
    typeof err === 'object' &&
    err !== null &&
    'code' in err &&
    (err as { code: unknown }).code === 11000
  );
}
