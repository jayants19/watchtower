const mongoose = require('mongoose');
const { LOG_LEVELS } = require('../utils/constants');

const alertRuleSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    // '*' means "every service, evaluated separately"
    service: { type: String, default: '*', trim: true, maxlength: 50 },
    levels: {
      type: [{ type: String, enum: LOG_LEVELS }],
      default: ['ERROR', 'FATAL'],
      validate: {
        validator: (v) => v.length > 0,
        message: 'at least one level is required',
      },
    },
    threshold: { type: Number, required: true, min: 1, max: 10000 },
    windowMinutes: { type: Number, required: true, min: 1, max: 1440 },
    cooldownMinutes: { type: Number, default: 10, min: 0, max: 1440 },
    enabled: { type: Boolean, default: true },
  },
  { timestamps: true, versionKey: false }
);

alertRuleSchema.index({ enabled: 1, levels: 1, service: 1 });

module.exports = mongoose.model('AlertRule', alertRuleSchema);