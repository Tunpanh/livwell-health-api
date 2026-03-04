import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import morgan from 'morgan';
import config from './config/env.js';
import { globalRateLimiter } from './middleware/rateLimit.js';
import httpsEnforce from './middleware/httpsEnforce.js';
import authRoutes from './routes/auth.routes.js';
import activityRoutes from './routes/activity.routes.js';
import errorHandler from './middleware/errorHandler.js';

const app = express();

app.set('trust proxy', 1);

app.use(helmet());
app.use(
  cors({
    origin: '*',
    methods: ['GET', 'POST', 'DELETE'],
  }),
);
app.use(express.json());
app.use(morgan(config.NODE_ENV === 'production' ? 'combined' : 'dev'));
app.use(globalRateLimiter);
app.use(httpsEnforce);

app.use('/auth', authRoutes);
app.use('/activities', activityRoutes);

app.use(errorHandler);

export default app;

