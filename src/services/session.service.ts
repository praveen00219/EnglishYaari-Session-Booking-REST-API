import { Types } from 'mongoose';
import { Session, SessionDocument } from '../models/session.model';
import { SessionStatus } from '../types/session.types';
import { ApiError } from '../utils/ApiError';
import { getTeacherOrThrow } from './teacher.service';
import { getUserOrThrow } from './user.service';

interface CreateSessionInput {
  teacherId: string;
  startTime: Date;
  endTime: Date;
}

/**
 * API 2 — Creates an AVAILABLE session for an existing teacher.
 * Validates the teacher exists and that endTime is strictly after startTime.
 */
export async function createSession(input: CreateSessionInput): Promise<SessionDocument> {
  await getTeacherOrThrow(input.teacherId);

  if (input.endTime.getTime() <= input.startTime.getTime()) {
    throw ApiError.badRequest('endTime must be greater than startTime');
  }

  const session = await Session.create({
    teacherId: input.teacherId,
    startTime: input.startTime,
    endTime: input.endTime,
    status: SessionStatus.AVAILABLE,
    userId: null,
  });

  return session.toObject() as SessionDocument;
}

/**
 * Projection reused by the aggregation pipelines to return a clean session
 * shape with a compact teacher summary instead of the raw foreign document.
 */
const SESSION_PROJECTION = {
  _id: 1,
  status: 1,
  startTime: 1,
  endTime: 1,
  completedAt: 1,
  userId: 1,
  createdAt: 1,
  updatedAt: 1,
  teacher: {
    _id: '$teacher._id',
    fullName: '$teacher.fullName',
    email: '$teacher.email',
    specialization: '$teacher.specialization',
    experience: '$teacher.experience',
  },
} as const;

/**
 * API 3 — Returns all AVAILABLE sessions whose startTime falls on the supplied
 * date. Implemented with the MongoDB Aggregation Pipeline (mandatory).
 *
 * The dateTimestamp is interpreted as epoch milliseconds and the day window is
 * computed in UTC: [startOfDay, startOfDay + 24h).
 */
export async function getAvailableSessionsForDate(dateTimestamp: Date): Promise<unknown[]> {
  const dayStart = new Date(
    Date.UTC(
      dateTimestamp.getUTCFullYear(),
      dateTimestamp.getUTCMonth(),
      dateTimestamp.getUTCDate(),
    ),
  );
  const dayEnd = new Date(dayStart.getTime() + 24 * 60 * 60 * 1000);

  return Session.aggregate([
    {
      $match: {
        status: SessionStatus.AVAILABLE,
        startTime: { $gte: dayStart, $lt: dayEnd },
      },
    },
    {
      $lookup: {
        from: 'teachers',
        localField: 'teacherId',
        foreignField: '_id',
        as: 'teacher',
      },
    },
    { $unwind: '$teacher' },
    { $sort: { startTime: 1 } },
    { $project: SESSION_PROJECTION },
  ]);
}

/**
 * API 4 — Books an AVAILABLE session for an existing user.
 *
 * Existence checks first (for precise 404s), then an atomic findOneAndUpdate
 * guarded by `status: AVAILABLE`. The guard makes the transition race-safe:
 * concurrent booking attempts cannot both succeed, and a null result means the
 * session was no longer available.
 */
export async function bookSession(sessionId: string, userId: string): Promise<SessionDocument> {
  await getUserOrThrow(userId);

  const session = await Session.findById(sessionId).lean();
  if (!session) {
    throw ApiError.notFound('Session not found');
  }

  const booked = await Session.findOneAndUpdate(
    { _id: sessionId, status: SessionStatus.AVAILABLE },
    { $set: { status: SessionStatus.BOOKED, userId: new Types.ObjectId(userId) } },
    { new: true },
  ).lean();

  if (!booked) {
    throw ApiError.conflict('Session is not available for booking');
  }

  return booked as SessionDocument;
}

/**
 * API 5 — Marks a BOOKED session as COMPLETED and stamps completedAt.
 *
 * Atomic findOneAndUpdate guarded by `status: BOOKED`. A null result is
 * disambiguated: missing session -> 404, wrong status -> 409.
 */
export async function completeSession(sessionId: string): Promise<SessionDocument> {
  const completed = await Session.findOneAndUpdate(
    { _id: sessionId, status: SessionStatus.BOOKED },
    { $set: { status: SessionStatus.COMPLETED, completedAt: new Date() } },
    { new: true },
  ).lean();

  if (!completed) {
    const exists = await Session.exists({ _id: sessionId });
    if (!exists) {
      throw ApiError.notFound('Session not found');
    }
    throw ApiError.conflict('Only BOOKED sessions can be marked as completed');
  }

  return completed as SessionDocument;
}

interface UserSessionList {
  upcoming: unknown[];
  completed: unknown[];
}

/**
 * API 6 — Returns a user's sessions split into upcoming (BOOKED) and completed
 * (COMPLETED). Implemented with the MongoDB Aggregation Pipeline (mandatory),
 * using $facet to produce both buckets in a single round-trip.
 */
export async function getUserSessions(userId: string): Promise<UserSessionList> {
  const results = await Session.aggregate([
    { $match: { userId: new Types.ObjectId(userId) } },
    {
      $lookup: {
        from: 'teachers',
        localField: 'teacherId',
        foreignField: '_id',
        as: 'teacher',
      },
    },
    { $unwind: '$teacher' },
    {
      $facet: {
        upcoming: [
          { $match: { status: SessionStatus.BOOKED } },
          { $sort: { startTime: 1 } },
          { $project: SESSION_PROJECTION },
        ],
        completed: [
          { $match: { status: SessionStatus.COMPLETED } },
          { $sort: { completedAt: -1 } },
          { $project: SESSION_PROJECTION },
        ],
      },
    },
  ]);

  const facet = results[0] ?? { upcoming: [], completed: [] };
  return {
    upcoming: facet.upcoming ?? [],
    completed: facet.completed ?? [],
  };
}
