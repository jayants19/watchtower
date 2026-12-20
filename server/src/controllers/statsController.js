const Log = require('../models/Log');
const { LOG_LEVELS } = require('../utils/constants');

const ERROR_LEVELS = ['ERROR', 'FATAL'];

// Smaller windows get finer time buckets so the chart stays readable
const pickBucket = (hours) => {
  if (hours <= 1) return { unit: 'minute', binSize: 5, ms: 5 * 60 * 1000 };
  if (hours <= 6) return { unit: 'minute', binSize: 15, ms: 15 * 60 * 1000 };
  if (hours <= 48) return { unit: 'hour', binSize: 1, ms: 60 * 60 * 1000 };
  return { unit: 'hour', binSize: 6, ms: 6 * 60 * 60 * 1000 };
};

const errorCount = { $sum: { $cond: [{ $in: ['$level', ERROR_LEVELS] }, 1, 0] } };

const getStats = async (req, res, next) => {
  try {
    const hours = parseInt(req.query.hours, 10) || 24;
    const now = Date.now();
    const since = new Date(now - hours * 60 * 60 * 1000);
    const { unit, binSize, ms } = pickBucket(hours);

    const [raw] = await Log.aggregate([
      { $match: { timestamp: { $gte: since } } },
      {
        $facet: {
          byLevel: [{ $group: { _id: '$level', count: { $sum: 1 } } }],
          byService: [
            { $group: { _id: '$service', total: { $sum: 1 }, errors: errorCount } },
            { $sort: { errors: -1, total: -1 } },
          ],
          timeline: [
            {
              $group: {
                _id: { $dateTrunc: { date: '$timestamp', unit, binSize } },
                total: { $sum: 1 },
                errors: errorCount,
              },
            },
            { $sort: { _id: 1 } },
          ],
        },
      },
    ]);

    const byLevel = Object.fromEntries(LOG_LEVELS.map((l) => [l, 0]));
    raw.byLevel.forEach((l) => { byLevel[l._id] = l.count; });

    const total = Object.values(byLevel).reduce((a, b) => a + b, 0);
    const errors = ERROR_LEVELS.reduce((sum, l) => sum + byLevel[l], 0);

    // Fill empty buckets with zeros so the chart has no gaps
    const found = new Map(raw.timeline.map((p) => [new Date(p._id).getTime(), p]));
    const timeline = [];
    for (let t = Math.floor(since.getTime() / ms) * ms; t <= now; t += ms) {
      const p = found.get(t);
      timeline.push({
        time: new Date(t).toISOString(),
        total: p ? p.total : 0,
        errors: p ? p.errors : 0,
      });
    }

    res.json({
      status: 'success',
      data: {
        range: { hours, since },
        summary: {
          total,
          errors,
          errorRate: total ? Math.round((errors / total) * 1000) / 10 : 0,
          services: raw.byService.length,
        },
        byLevel,
        byService: raw.byService.map((s) => ({ service: s._id, total: s.total, errors: s.errors })),
        timeline,
      },
    });
  } catch (err) {
    next(err);
  }
};

module.exports = { getStats };