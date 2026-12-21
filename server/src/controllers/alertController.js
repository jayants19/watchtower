const Alert = require('../models/Alert');
const { emit } = require('../socket');
const listAlerts = async (req, res, next) => {
  try {
    const { status } = req.query;
    const page = parseInt(req.query.page, 10) || 1;
    const limit = Math.min(parseInt(req.query.limit, 10) || 20, 100);
    const filter = status ? { status } : {};

    const [alerts, total, openCount] = await Promise.all([
      Alert.find(filter)
        .sort({ triggeredAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      Alert.countDocuments(filter),
      Alert.countDocuments({ status: 'open' }),
    ]);

    res.json({
      status: 'success',
      data: alerts,
      openCount,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  } catch (err) {
    next(err);
  }
};

const acknowledgeAlert = async (req, res, next) => {
  try {
    const alert = await Alert.findById(req.params.id);
    if (!alert) return res.status(404).json({ status: 'fail', message: 'Alert not found' });

    // Idempotent: acknowledging twice is harmless
        if (alert.status === 'open') {
      alert.status = 'acknowledged';
      alert.acknowledgedAt = new Date();
      await alert.save();
      emit('alert:updated', { _id: alert._id, status: alert.status });
    }
    res.json({ status: 'success', data: alert });
  } catch (err) {
    next(err);
  }
};

module.exports = { listAlerts, acknowledgeAlert };