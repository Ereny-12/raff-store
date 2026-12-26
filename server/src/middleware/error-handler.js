// Turns any thrown error into the same JSON shape the frontend already handles.
function notFound(req, res) {
  res.status(404).json({ status: 'fail', message: `Route not found: ${req.method} ${req.originalUrl}` });
}

function errorHandler(error, req, res, next) { // eslint-disable-line no-unused-vars
  let statusCode = error.statusCode || 500;
  let message = error.message || 'Something went wrong';
  let details = error.details;

  // Mongoose validation errors -> 400 with the first clear message
  if (error.name === 'ValidationError' && error.errors) {
    statusCode = 400;
    message = Object.values(error.errors)[0].message;
    details = Object.values(error.errors).map((item) => ({ field: item.path, message: item.message }));
  }

  // Duplicate key (unique slug or email) -> 409
  if (error.code === 11000) {
    statusCode = 409;
    const field = Object.keys(error.keyValue || {})[0] || 'value';
    message = `That ${field} is already used by another record`;
    details = error.keyValue;
  }

  // Bad ObjectId in a URL -> 400
  if (error.name === 'CastError') {
    statusCode = 400;
    message = 'That id is not valid';
  }

  if (statusCode >= 500) {
    console.error('[error]', error);
  }

  res.status(statusCode).json({
    status: statusCode >= 500 ? 'error' : 'fail',
    message,
    ...(details ? { details } : {}),
  });
}

module.exports = { notFound, errorHandler };
