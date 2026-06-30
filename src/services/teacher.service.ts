import { Teacher, TeacherDocument } from '../models/teacher.model';
import { ApiError } from '../utils/ApiError';

interface CreateTeacherInput {
  fullName: string;
  email: string;
  specialization: string;
  experience: number;
}

/**
 * Creates a teacher. Helper endpoint so sessions (which require an existing
 * teacher) can be created and the system tested end-to-end.
 */
export async function createTeacher(input: CreateTeacherInput): Promise<TeacherDocument> {
  const teacher = await Teacher.create(input);
  return teacher.toObject();
}

/**
 * Returns the teacher document or throws 404. Used to validate that a session's
 * teacher exists before creation (API 2).
 */
export async function getTeacherOrThrow(teacherId: string): Promise<TeacherDocument> {
  const teacher = await Teacher.findById(teacherId).lean();
  if (!teacher) {
    throw ApiError.notFound('Teacher not found');
  }
  return teacher;
}
