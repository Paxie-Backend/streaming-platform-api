import { Router } from 'express';
import {
  createSeriesFilm,
  deleteSeriesFilm,
  getSeriesFilmById,
  getSeriesFilms,
  patchSeriesFilm,
} from '../controllers/seriesFilm.controller.js';

const router = Router();

// Keep the specific collection route before the parameterized route.
router.get('/', getSeriesFilms);
router.get('/:id', getSeriesFilmById);
router.post('/', createSeriesFilm);
router.patch('/:id', patchSeriesFilm);
router.delete('/:id', deleteSeriesFilm);

export default router;
