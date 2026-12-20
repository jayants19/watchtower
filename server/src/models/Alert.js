const mongoose = require('mongoose');

const alertSchema = new mongoose.Schema(
  {
    rule: { type: mongoose.Schema.Types.ObjectId, ref: 'AlertRule', required: true },
    ruleName: { type: String, required: true },
    service: { type: String, required: true },
    levels: { type: [String], default: [] },
    count: { type: Number, required: true },
    threshold: { type: Number, required: true },
    windowMinutes: { type: Number, required: true },
    message: { type: String, required: true },
    status: { type: String, enum: ['open', 'acknowledged'], default: 'open' },
    triggeredAt: { type: Date, default: Date.now },
    acknowledgedAt: { type: Date },
  },
  { versionKey: false }
);

alertSchema.index({ status: 1, triggeredAt: -1 });
alertSchema.index({ rule: 1, service: 1, triggeredAt: -1 });

module.exports = mongoose.model('Alert', alertSchema);