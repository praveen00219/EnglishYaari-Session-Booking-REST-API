import { User, UserDocument } from '../models/user.model';
import { ApiError } from '../utils/ApiError';

interface CreateUserInput {
  fullName: string;
  email: string;
  phone: string;
}

/**
 * Creates a user. Email uniqueness is enforced by a unique index; a duplicate
 * surfaces as an E11000 error which the central error handler maps to 409.
 */
export async function createUser(input: CreateUserInput): Promise<UserDocument> {
  const user = await User.create(input);
  return user.toObject();
}

/**
 * Returns the user document or throws 404. Used to validate existence before
 * booking a session or listing a user's history.
 */
export async function getUserOrThrow(userId: string): Promise<UserDocument> {
  const user = await User.findById(userId).lean();
  if (!user) {
    throw ApiError.notFound('User not found');
  }
  return user;
}
