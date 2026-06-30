import { Response } from 'express';

/**
 * Uniform success envelope so every endpoint returns a predictable shape:
 *   { success: true, message, data }
 */
export function sendSuccess<T>(
  res: Response,
  statusCode: number,
  message: string,
  data: T,
): Response {
  return res.status(statusCode).json({
    success: true,
    message,
    data,
  });
}
