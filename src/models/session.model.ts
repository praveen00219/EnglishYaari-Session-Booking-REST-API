import { Schema, model, Types, InferSchemaType } from 'mongoose';
import { SessionStatus } from '../types/session.types';

const sessionSchema = new Schema(
  {
    teacherId: {
      type: Schema.Types.ObjectId,
      ref: 'Teacher',
      required: true,
      index: true,
    },
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    startTime: {
      type: Date,
      required: true,
    },
    endTime: {
      type: Date,
      required: true,
    },
    status: {
      type: String,
      enum: Object.values(SessionStatus),
      default: SessionStatus.AVAILABLE,
      index: true,
    },
    completedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true },
);

// Backs the "available sessions for a date" aggregation (API 3).
sessionSchema.index({ status: 1, startTime: 1 });
// Backs the per-user session history aggregation (API 6).
sessionSchema.index({ userId: 1, status: 1 });

export type SessionDocument = InferSchemaType<typeof sessionSchema> & {
  _id: Types.ObjectId;
};

export const Session = model('Session', sessionSchema);
