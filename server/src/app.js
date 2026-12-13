import express from 'express';
import cors from 'cors';
import { corsOptions } from './middlewares/cors.middleware.js';
import { requestLogger } from './middlewares/logger.middleware.js';
import { notFound } from './middlewares/not-found.middleware.js';
import { errorHandler } from './middlewares/error.middleware.js';
import userRoutes from './routes/user.routes.js';
import bookRoutes from './routes/book.routes.js';

export const createApp = () => {
  const app = express();

  // логгер первым: логируется каждый запрос, включая CORS-preflight и битый JSON
  app.use(requestLogger);
  app.use(cors(corsOptions));
  app.use(express.json());

  app.use('/users', userRoutes);
  app.use('/books', bookRoutes);

  app.use(notFound);
  app.use(errorHandler);

  return app;
};
