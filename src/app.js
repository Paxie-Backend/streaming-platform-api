import express from 'express';
import helmet from 'helmet';
import seriesFilmRoutes from './routes/seriesFilm.routes.js';
import { notFound } from './middlewares/notFound.js';
import { errorHandler } from './middlewares/errorHandler.js';

const app = express();

app.disable('x-powered-by');
app.use(helmet());
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (req, res) => {
  res.status(200).json({ success: true, message: 'API is running.' });
});

app.use('/api/series-films', seriesFilmRoutes);

app.use(notFound);
app.use(errorHandler);

export default app;
