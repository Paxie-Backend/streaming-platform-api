import * as seriesFilmService from '../services/seriesFilm.service.js';
import {
  validateCreateSeriesFilm,
  validateId,
  validatePatchSeriesFilm,
} from '../utils/seriesFilm.validation.js';

export async function getSeriesFilms(req, res) {
  const result = await seriesFilmService.findAllSeriesFilms(req.query);
  res.status(200).json({
    success: true,
    message: 'Series/film data retrieved successfully.',
    ...result,
  });
}

export async function getSeriesFilmById(req, res) {
  const id = validateId(req.params.id);
  const data = await seriesFilmService.findSeriesFilmById(id);
  res.status(200).json({
    success: true,
    message: 'Series/film data retrieved successfully.',
    data,
  });
}

export async function createSeriesFilm(req, res) {
  const payload = validateCreateSeriesFilm(req.body);
  const data = await seriesFilmService.createSeriesFilm(payload);
  res.status(201).json({
    success: true,
    message: 'Series/film created successfully.',
    data,
  });
}

export async function patchSeriesFilm(req, res) {
  const id = validateId(req.params.id);
  const payload = validatePatchSeriesFilm(req.body);
  const data = await seriesFilmService.updateSeriesFilm(id, payload);
  res.status(200).json({
    success: true,
    message: 'Series/film updated successfully.',
    data,
  });
}

export async function deleteSeriesFilm(req, res) {
  const id = validateId(req.params.id);
  await seriesFilmService.deleteSeriesFilm(id);
  res.status(200).json({
    success: true,
    message: 'Series/film deleted successfully.',
  });
}
