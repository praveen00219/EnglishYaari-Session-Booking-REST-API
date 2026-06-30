import { Request, Response } from 'express';
import { asyncHandler } from '../utils/asyncHandler';
import { sendSuccess } from '../utils/ApiResponse';
import { requireString, requireEmail, requireNumber } from '../utils/validators';
import { createTeacher } from '../services/teacher.service';
import { ApiError } from '../utils/ApiError';

/**
 * Helper endpoint — POST /teachers
 * Not in the original spec, but required so sessions (which need an existing
 * teacher) can be created and the flow tested end-to-end.
 */
export const createTeacherHandler = asyncHandler(async (req: Request, res: Response) => {
  const fullName = requireString(req.body.fullName, 'fullName');
  const email = requireEmail(req.body.email);
  const specialization = requireString(req.body.specialization, 'specialization');
  const experience = requireNumber(req.body.experience, 'experience');

  if (experience < 0) {
    throw ApiError.badRequest('experience must be zero or greater');
  }

  const teacher = await createTeacher({ fullName, email, specialization, experience });
  return sendSuccess(res, 201, 'Teacher created successfully', teacher);
});
