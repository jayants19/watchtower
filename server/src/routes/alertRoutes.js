const express = require('express');
const { query, param } = require('express-validator');
const validate = require('../middleware/validate');
const { listAlerts, acknowledgeAlert } = require('../controllers/alertController');

const router = express.Router();

router.get(
  '/',
  [
    query('status').optional().isIn(['open', 'acknowledged']).withMessage('status must be open or acknowledged'),
    query('page').optional().isInt({ min: 1 }).withMessage('page must be 1 or more'),
    query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('limit must be between 1 and 100'),
  ],
  validate,
  listAlerts
);

router.patch(
  '/:id/acknowledge',
  [param('id').isMongoId().withMessage('Invalid alert id')],
  validate,
  acknowledgeAlert
);

module.exports = router;