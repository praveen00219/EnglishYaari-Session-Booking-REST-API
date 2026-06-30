import { Router } from 'express';
import {
  createSessionHandler,
  getAvailableSessionsHandler,
  bookSessionHandler,
  completeSessionHandler,
} from '../controllers/session.controller';

const router = Router();

// API 3 — Available Sessions for Booking (declared before "/:id" routes)
router.get('/available', getAvailableSessionsHandler);

// API 2 — Create Session
router.post('/', createSessionHandler);

// API 4 — Book Session
router.post('/:id/book', bookSessionHandler);

// API 5 — Mark Session Complete
router.patch('/:id/complete', completeSessionHandler);

export default router;
