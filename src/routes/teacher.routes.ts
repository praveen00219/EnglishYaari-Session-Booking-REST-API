import { Router } from 'express';
import { createTeacherHandler } from '../controllers/teacher.controller';

const router = Router();

// Helper endpoint — Create Teacher (needed before creating sessions)
router.post('/', createTeacherHandler);

export default router;
