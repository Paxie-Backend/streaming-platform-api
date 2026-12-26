import { AppError } from './AppError.js';

const ALLOWED_CONTENT_TYPES = new Set(['film', 'series']);
const ALLOWED_PUBLICATION_STATUSES = new Set(['draft', 'published', 'archived']);

const OPTIONAL_STRING_LIMITS = {
  synopsis: 60000,
  age_rating: 10,
  poster_url: 500,
  trailer_url: 500,
};

function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function validateOptionalString(payload, field, maxLength) {
  if (!(field in payload)) return;
  const value = payload[field];
  if (value === null) return;
  if (typeof value !== 'string') {
    throw new AppError(`${field} must be a string or null.`, 400);
  }
  if (value.length > maxLength) {
    throw new AppError(`${field} must not exceed ${maxLength} characters.`, 400);
  }
}

function validatePayload(body, { partial = false } = {}) {
  if (!isPlainObject(body)) {
    throw new AppError('Request body must be a JSON object.', 400);
  }

  const allowedFields = new Set([
    'title',
    'content_type',
    'synopsis',
    'release_year',
    'age_rating',
    'poster_url',
    'trailer_url',
    'publication_status',
  ]);

  const unknownFields = Object.keys(body).filter((key) => !allowedFields.has(key));
  if (unknownFields.length > 0) {
    throw new AppError('Request contains unsupported fields.', 400, {
      fields: unknownFields,
    });
  }

  if (!partial && (!('title' in body) || !('content_type' in body))) {
    throw new AppError('title and content_type are required.', 400);
  }

  if (partial && Object.keys(body).length === 0) {
    throw new AppError('Provide at least one field to update.', 400);
  }

  if ('title' in body) {
    if (typeof body.title !== 'string' || body.title.trim().length === 0) {
      throw new AppError('title must be a non-empty string.', 400);
    }
    if (body.title.trim().length > 200) {
      throw new AppError('title must not exceed 200 characters.', 400);
    }
  }

  if ('content_type' in body && !ALLOWED_CONTENT_TYPES.has(body.content_type)) {
    throw new AppError('content_type must be either "film" or "series".', 400);
  }

  if ('publication_status' in body && !ALLOWED_PUBLICATION_STATUSES.has(body.publication_status)) {
    throw new AppError(
      'publication_status must be "draft", "published", or "archived".',
      400,
    );
  }

  for (const [field, maxLength] of Object.entries(OPTIONAL_STRING_LIMITS)) {
    validateOptionalString(body, field, maxLength);
  }

  if ('release_year' in body && body.release_year !== null) {
    if (!Number.isInteger(body.release_year) || body.release_year < 1888 || body.release_year > 2155) {
      throw new AppError('release_year must be an integer between 1888 and 2155, or null.', 400);
    }
  }

  return body;
}

export function validateCreateSeriesFilm(body) {
  return validatePayload(body);
}

export function validatePatchSeriesFilm(body) {
  return validatePayload(body, { partial: true });
}

export function validateId(value) {
  // IDs are BIGINT UNSIGNED. Keep them as strings so JavaScript Number
  // precision does not silently change large database IDs.
  if (typeof value !== 'string' || !/^\d{1,20}$/.test(value) || /^0+$/.test(value)) {
    throw new AppError('id must be a positive integer.', 400);
  }
  if (value.length === 20 && value > '18446744073709551615') {
    throw new AppError('id is outside the BIGINT UNSIGNED range.', 400);
  }
  return value;
}
