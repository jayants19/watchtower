const Log = require('../models/Log');
const { emit } = require('../socket');
const escapeRegex = require('../utils/escapeRegex');
const { evaluateRulesForLog } = require('../services/alertService');
const createLog = async (req, res, next) => {
  try {
    const { service, level, message, timestamp, metadata } = req.body;
    const log = await Log.create({ service, level, message, timestamp, metadata });

    // Light-weight push so open dashboards update instantly
    emit('log:new', { _id: log._id, service: log.service, level: log.level, timestamp: log.timestamp });

    // Alerting must never make ingestion fail
    try {
      await evaluateRulesForLog(log);
    } catch (alertErr) {
      console.error('Alert evaluation failed:', alertErr.message);
    }

    res.status(201).json({ status: 'success', data: log });
  } catch (err) {
    next(err);
  }
};

const getLogs = async (req, res, next) => {
  try {
    const { service, level, from, to, q, order } = req.query;
    const page = parseInt(req.query.page, 10) || 1;
    const limit = Math.min(parseInt(req.query.limit, 10) || 20, 100);

    const filter = {};
    if (service) filter.service = service;
    if (level) filter.level = { $in: level.toUpperCase().split(',') };
    if (from || to) {
      filter.timestamp = {};
      if (from) filter.timestamp.$gte = new Date(from);
      if (to) filter.timestamp.$lte = new Date(to);
    }
    if (q) filter.message = { $regex: escapeRegex(q), $options: 'i' };

    const sortDir = order === 'asc' ? 1 : -1;

    const [logs, total] = await Promise.all([
      Log.find(filter)
        .sort({ timestamp: sortDir })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      Log.countDocuments(filter),
    ]);

    res.json({
      status: 'success',
      data: logs,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  } catch (err) {
    next(err);
  }
};

const getServices = async (req, res, next) => {
  try {
    const services = await Log.distinct('service');
    res.json({ status: 'success', data: services.sort() });
  } catch (err) {
    next(err);
  }
};

module.exports = { createLog, getLogs, getServices };