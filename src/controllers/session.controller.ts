import { Request, Response } from 'express';
import { asyncHandler } from '../utils/asyncHandler';
import { sendSuccess } from '../utils/ApiResponse';
import {
  requireObjectId,
  requireTimestampDate,
} from '../utils/validators';
import {
  createSession,
  getAvailableSessionsForDate,
  bookSession,
  completeSession,
} from '../services/session.service';

/**
 * API 2 — POST /sessions
 */
export const createSessionHandler = asyncHandler(async (req: Request, res: Response) => {
  const teacherId = requireObjectId(req.body.teacherId, 'teacherId');
  const startTime = requireTimestampDate(req.body.startTime, 'startTime');
  const endTime = requireTimestampDate(req.body.endTime, 'endTime');

  const session = await createSession({ teacherId, startTime, endTime });
  return sendSuccess(res, 201, 'Session created successfully', session);
});

/**
 * API 3 — GET /sessions/available?dateTimestamp={ms}
 */
export const getAvailableSessionsHandler = asyncHandler(async (req: Request, res: Response) => {
  const date = requireTimestampDate(req.query.dateTimestamp, 'dateTimestamp');

  const sessions = await getAvailableSessionsForDate(date);
  return sendSuccess(res, 200, 'Available sessions retrieved successfully', sessions);
});

/**
 * API 4 — POST /sessions/:id/book
 */
export const bookSessionHandler = asyncHandler(async (req: Request, res: Response) => {
  const sessionId = requireObjectId(req.params.id, 'id');
  const userId = requireObjectId(req.body.userId, 'userId');

  const session = await bookSession(sessionId, userId);
  return sendSuccess(res, 200, 'Session booked successfully', session);
});

/**
 * API 5 — PATCH /sessions/:id/complete
 */
export const completeSessionHandler = asyncHandler(async (req: Request, res: Response) => {
  const sessionId = requireObjectId(req.params.id, 'id');

  const session = await completeSession(sessionId);
  return sendSuccess(res, 200, 'Session marked as completed', session);
});
