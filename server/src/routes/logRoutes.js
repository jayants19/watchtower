const express = require('express');
const { body, query } = require('express-validator');
const validate = require('../middleware/validate');
const { createLog, getLogs, getServices } = require('../controllers/logController');
const { LOG_LEVELS } = require('../utils/constants');

const router = express.Router();

const createLogRules = [
  body('service')
    .trim()
    .notEmpty().withMessage('service is required')
    .isLength({ max: 50 }).withMessage('service must be at most 50 characters'),
  body('level')
    .trim()
    .toUpperCase()
    .isIn(LOG_LEVELS).withMessage(`level must be one of: ${LOG_LEVELS.join(', ')}`),
  body('message')
    .trim()
    .notEmpty().withMessage('message is required')
    .isLength({ max: 2000 }).withMessage('message must be at most 2000 characters'),
  body('timestamp')
    .optional()
    .isISO8601().withMessage('timestamp must be a valid ISO 8601 date'),
  body('metadata')
    .optional()
    .isObject().withMessage('metadata must be an object'),
];

const listLogRules = [
  query('service').optional().isLength({ max: 50 }).withMessage('service is too long'),
  query('level')
    .optional()
    .custom((v) => String(v).toUpperCase().split(',').every((l) => LOG_LEVELS.includes(l)))
    .withMessage(`level must be one or more of: ${LOG_LEVELS.join(', ')}`),
  query('from').optional().isISO8601().withMessage('from must be a valid ISO 8601 date'),
  query('to').optional().isISO8601().withMessage('to must be a valid ISO 8601 date'),
  query('q').optional().isLength({ max: 100 }).withMessage('q must be at most 100 characters'),
  query('page').optional().isInt({ min: 1 }).withMessage('page must be 1 or more'),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('limit must be between 1 and 100'),
  query('order').optional().isIn(['asc', 'desc']).withMessage('order must be asc or desc'),
];

router.post('/', createLogRules, validate, createLog);
router.get('/', listLogRules, validate, getLogs);
router.get('/services', getServices);

module.exports = router;