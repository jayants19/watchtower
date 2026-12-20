const notFound = (req, res) => {
  res.status(404).json({ status: 'fail', message: `Route not found: ${req.originalUrl}` });
};

const errorHandler = (err, req, res, next) => {
  // Malformed JSON body
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ status: 'fail', message: 'Invalid JSON body' });
  }

  // Mongoose schema validation
  if (err.name === 'ValidationError') {
    return res.status(400).json({
      status: 'fail',
      errors: Object.values(err.errors).map((e) => ({ field: e.path, message: e.message })),
    });
  }

  // Bad ObjectId etc.
  if (err.name === 'CastError') {
    return res.status(400).json({ status: 'fail', message: `Invalid ${err.path}` });
  }

  console.error(err);
  res.status(500).json({ status: 'error', message: 'Internal server error' });
};

module.exports = { notFound, errorHandler };
