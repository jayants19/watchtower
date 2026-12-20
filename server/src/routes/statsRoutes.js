const express = require('express');
const { query } = require('express-validator');
const validate = require('../middleware/validate');
const { getStats } = require('../controllers/statsController');

const router = express.Router();

router.get(
  '/',
  [query('hours').optional().isInt({ min: 1, max: 720 }).withMessage('hours must be between 1 and 720')],
  validate,
  getStats
);

module.exports = router;