import { db } from '../config/database.js';
import { AppError } from '../utils/AppError.js';

const SELECT_COLUMNS = `
  series_film_id AS id,
  title,
  content_type,
  synopsis,
  release_year,
  age_rating,
  poster_url,
  trailer_url,
  publication_status,
  created_at,
  updated_at
`;

const SORTABLE_COLUMNS = new Set(['created_at', 'updated_at', 'title', 'release_year']);

export async function findAllSeriesFilms(filters = {}) {
  const page = Math.max(1, Number.parseInt(filters.page ?? '1', 10) || 1);
  const limit = Math.min(100, Math.max(1, Number.parseInt(filters.limit ?? '10', 10) || 10));
  const offset = (page - 1) * limit;
  const where = [];
  const params = [];

  if (filters.content_type) {
    where.push('content_type = ?');
    params.push(filters.content_type);
  }

  if (filters.publication_status) {
    where.push('publication_status = ?');
    params.push(filters.publication_status);
  }

  if (filters.q?.trim()) {
    where.push('MATCH(title, synopsis) AGAINST (? IN NATURAL LANGUAGE MODE)');
    params.push(filters.q.trim());
  }

  const whereSql = where.length > 0 ? `WHERE ${where.join(' AND ')}` : '';
  const sortBy = SORTABLE_COLUMNS.has(filters.sort_by) ? filters.sort_by : 'created_at';
  const sortOrder = String(filters.sort_order).toLowerCase() === 'asc' ? 'ASC' : 'DESC';

  const [countRows] = await db.execute(
    `SELECT COUNT(*) AS total FROM series_films ${whereSql}`,
    params,
  );

  const [rows] = await db.execute(
    `SELECT ${SELECT_COLUMNS}
     FROM series_films
     ${whereSql}
     ORDER BY ${sortBy} ${sortOrder}
     LIMIT ? OFFSET ?`,
    [...params, limit, offset],
  );

  return {
    data: rows,
    pagination: {
      page,
      limit,
      total: Number(countRows[0].total),
      total_pages: Math.ceil(Number(countRows[0].total) / limit),
    },
  };
}

export async function findSeriesFilmById(id) {
  const [rows] = await db.execute(
    `SELECT ${SELECT_COLUMNS} FROM series_films WHERE series_film_id = ? LIMIT 1`,
    [id],
  );

  if (rows.length === 0) {
    throw new AppError('Series/film not found.', 404);
  }

  return rows[0];
}

export async function createSeriesFilm(payload) {
  const {
    title,
    content_type,
    synopsis = null,
    release_year = null,
    age_rating = null,
    poster_url = null,
    trailer_url = null,
    publication_status = 'draft',
  } = payload;

  const [result] = await db.execute(
    `INSERT INTO series_films
      (title, content_type, synopsis, release_year, age_rating,
       poster_url, trailer_url, publication_status)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      title.trim(),
      content_type,
      synopsis,
      release_year,
      age_rating,
      poster_url,
      trailer_url,
      publication_status,
    ],
  );

  return findSeriesFilmById(String(result.insertId));
}

export async function updateSeriesFilm(id, payload) {
  const fields = Object.keys(payload);
  const assignments = fields.map((field) => `${field} = ?`).join(', ');
  const values = fields.map((field) =>
    field === 'title' ? payload[field].trim() : payload[field],
  );

  const [result] = await db.execute(
    `UPDATE series_films SET ${assignments} WHERE series_film_id = ?`,
    [...values, id],
  );

  if (result.affectedRows === 0) {
    // Distinguish "not found" from a request that sets values to their current values.
    return findSeriesFilmById(id);
  }

  return findSeriesFilmById(id);
}

export async function deleteSeriesFilm(id) {
  // Verify existence first, then let FK constraints protect related records.
  await findSeriesFilmById(id);
  const [result] = await db.execute('DELETE FROM series_films WHERE series_film_id = ?', [id]);
  return result.affectedRows === 1;
}
