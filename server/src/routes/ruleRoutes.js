const express = require('express');
const { body, param } = require('express-validator');
const validate = require('../middleware/validate');
const { listRules, createRule, updateRule, deleteRule } = require('../controllers/ruleController');
const { LOG_LEVELS } = require('../utils/constants');

const router = express.Router();

// On create, name/threshold/windowMinutes are required. On update, everything is optional.
const ruleRules = (isUpdate) => {
  const field = (name) => (isUpdate ? body(name).optional() : body(name));
  return [
    field('name')
      .trim()
      .notEmpty().withMessage('name is required')
      .isLength({ max: 100 }).withMessage('name must be at most 100 characters'),
    body('service')
      .optional()
      .trim()
      .notEmpty().withMessage('service cannot be empty (use * for all services)')
      .isLength({ max: 50 }).withMessage('service must be at most 50 characters'),
    body('levels')
      .optional()
      .isArray({ min: 1 }).withMessage('levels must be a non-empty array'),
    body('levels.*')
      .trim()
      .toUpperCase()
      .isIn(LOG_LEVELS).withMessage(`each level must be one of: ${LOG_LEVELS.join(', ')}`),
    field('threshold')
      .isInt({ min: 1, max: 10000 }).withMessage('threshold must be between 1 and 10000')
      .toInt(),
    field('windowMinutes')
      .isInt({ min: 1, max: 1440 }).withMessage('windowMinutes must be between 1 and 1440')
      .toInt(),
    body('cooldownMinutes')
      .optional()
      .isInt({ min: 0, max: 1440 }).withMessage('cooldownMinutes must be between 0 and 1440')
      .toInt(),
    body('enabled')
      .optional()
      .isBoolean().withMessage('enabled must be true or false')
      .toBoolean(),
  ];
};

const idRule = param('id').isMongoId().withMessage('Invalid rule id');

router.get('/', listRules);
router.post('/', ruleRules(false), validate, createRule);
router.put('/:id', idRule, ruleRules(true), validate, updateRule);
router.delete('/:id', idRule, validate, deleteRule);

module.exports = router;