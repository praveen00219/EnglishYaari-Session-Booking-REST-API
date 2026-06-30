import { Types } from 'mongoose';
import { ApiError } from './ApiError';

/**
 * Lightweight manual validation guards. Each throws an ApiError (400) on
 * invalid input, which the central error handler turns into a clean response.
 * Kept dependency-free and reusable across controllers.
 */

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function requireString(value: unknown, field: string): string {
  if (typeof value !== 'string' || value.trim() === '') {
    throw ApiError.badRequest(`${field} is required and must be a non-empty string`);
  }
  return value.trim();
}

export function requireEmail(value: unknown, field = 'email'): string {
  const email = requireString(value, field).toLowerCase();
  if (!EMAIL_REGEX.test(email)) {
    throw ApiError.badRequest(`${field} must be a valid email address`);
  }
  return email;
}

export function requireObjectId(value: unknown, field: string): string {
  if (typeof value !== 'string' || !Types.ObjectId.isValid(value)) {
    throw ApiError.badRequest(`${field} must be a valid ObjectId`);
  }
  return value;
}

export function requireNumber(value: unknown, field: string): number {
  const num = typeof value === 'string' ? Number(value) : value;
  if (typeof num !== 'number' || !Number.isFinite(num)) {
    throw ApiError.badRequest(`${field} is required and must be a number`);
  }
  return num;
}

/**
 * Validates a value that should be an epoch-millisecond timestamp and returns
 * the corresponding Date. Accepts numbers or numeric strings.
 */
export function requireTimestampDate(value: unknown, field: string): Date {
  const ms = requireNumber(value, field);
  if (ms < 0) {
    throw ApiError.badRequest(`${field} must be a positive epoch-millisecond timestamp`);
  }
  const date = new Date(ms);
  if (Number.isNaN(date.getTime())) {
    throw ApiError.badRequest(`${field} is not a valid timestamp`);
  }
  return date;
}
