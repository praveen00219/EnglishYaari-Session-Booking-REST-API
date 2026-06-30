import express, { Application, Request, Response } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import routes from './routes';
import { notFound } from './middlewares/notFound';
import { errorHandler } from './middlewares/errorHandler';
import { env } from './config/env';

const app: Application = express();

// Core middleware
app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
if (!env.isProduction) {
  app.use(morgan('dev'));
}

// Health check
app.get('/health', (_req: Request, res: Response) => {
  res.status(200).json({ success: true, message: 'OK', uptime: process.uptime() });
});

// API routes
app.use('/', routes);

// 404 + centralized error handling (must be registered last)
app.use(notFound);
app.use(errorHandler);

export default app;
