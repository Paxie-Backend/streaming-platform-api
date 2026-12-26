import { AppError } from '../utils/AppError.js';

export function errorHandler(error, req, res, next) { // eslint-disable-line no-unused-vars
  if (res.headersSent) return next(error);

  if (error instanceof AppError) {
    return res.status(error.statusCode).json({
      success: false,
      message: error.message,
      ...(error.details ? { details: error.details } : {}),
    });
  }

  // MySQL constraint errors are translated into client-friendly responses.
  if (error.code === 'ER_DUP_ENTRY') {
    return res.status(409).json({
      success: false,
      message: 'A record with the same unique value already exists.',
    });
  }

  if (error.code === 'ER_ROW_IS_REFERENCED_2' || error.code === 'ER_ROW_IS_REFERENCED') {
    return res.status(409).json({
      success: false,
      message: 'This record cannot be deleted because related records still reference it.',
    });
  }

  if (error.code === 'ER_CHECK_CONSTRAINT_VIOLATED') {
    return res.status(400).json({
      success: false,
      message: 'One or more values violate a database constraint.',
    });
  }

  console.error(error);
  return res.status(500).json({
    success: false,
    message: 'Internal server error.',
  });
}
