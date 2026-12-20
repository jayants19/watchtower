const mongoose = require('mongoose');
const { LOG_LEVELS } = require('../utils/constants');

const logSchema = new mongoose.Schema(
  {
    service: { type: String, required: true, trim: true, maxlength: 50 },
    level: { type: String, required: true, enum: LOG_LEVELS },
    message: { type: String, required: true, trim: true, maxlength: 2000 },
    timestamp: { type: Date, default: Date.now },
    metadata: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  { versionKey: false }
);

// Indexes match the queries we will run (filters + newest first)
logSchema.index({ timestamp: -1 });
logSchema.index({ service: 1, level: 1, timestamp: -1 });

module.exports = mongoose.model('Log', logSchema);
