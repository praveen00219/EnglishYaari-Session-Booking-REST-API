import { Request, Response } from 'express';
import { asyncHandler } from '../utils/asyncHandler';
import { sendSuccess } from '../utils/ApiResponse';
import { requireString, requireEmail, requireObjectId } from '../utils/validators';
import { createUser, getUserOrThrow } from '../services/user.service';
import { getUserSessions } from '../services/session.service';

/**
 * API 1 — POST /users
 */
export const createUserHandler = asyncHandler(async (req: Request, res: Response) => {
  const fullName = requireString(req.body.fullName, 'fullName');
  const email = requireEmail(req.body.email);
  const phone = requireString(req.body.phone, 'phone');

  const user = await createUser({ fullName, email, phone });
  return sendSuccess(res, 201, 'User created successfully', user);
});

/**
 * API 6 — GET /users/:id/sessions
 */
export const getUserSessionsHandler = asyncHandler(async (req: Request, res: Response) => {
  const userId = requireObjectId(req.params.id, 'id');

  await getUserOrThrow(userId);
  const sessions = await getUserSessions(userId);

  return sendSuccess(res, 200, 'User sessions retrieved successfully', sessions);
});
