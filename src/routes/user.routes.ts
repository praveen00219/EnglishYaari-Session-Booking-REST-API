import { Router } from 'express';
import {
  createUserHandler,
  getUserSessionsHandler,
} from '../controllers/user.controller';

const router = Router();

// API 1 — Create User
router.post('/', createUserHandler);

// API 6 — User Session List (upcoming / completed)
router.get('/:id/sessions', getUserSessionsHandler);

export default router;
