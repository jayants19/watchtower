const AlertRule = require('../models/AlertRule');

const RULE_FIELDS = ['name', 'service', 'levels', 'threshold', 'windowMinutes', 'cooldownMinutes', 'enabled'];

const pickRuleFields = (body) =>
  Object.fromEntries(RULE_FIELDS.filter((key) => body[key] !== undefined).map((key) => [key, body[key]]));

const listRules = async (req, res, next) => {
  try {
    const rules = await AlertRule.find().sort({ createdAt: -1 }).lean();
    res.json({ status: 'success', data: rules });
  } catch (err) {
    next(err);
  }
};

const createRule = async (req, res, next) => {
  try {
    const rule = await AlertRule.create(pickRuleFields(req.body));
    res.status(201).json({ status: 'success', data: rule });
  } catch (err) {
    next(err);
  }
};

const updateRule = async (req, res, next) => {
  try {
    const rule = await AlertRule.findByIdAndUpdate(req.params.id, pickRuleFields(req.body), {
      new: true,
      runValidators: true,
    });
    if (!rule) return res.status(404).json({ status: 'fail', message: 'Rule not found' });
    res.json({ status: 'success', data: rule });
  } catch (err) {
    next(err);
  }
};

const deleteRule = async (req, res, next) => {
  try {
    const rule = await AlertRule.findByIdAndDelete(req.params.id);
    if (!rule) return res.status(404).json({ status: 'fail', message: 'Rule not found' });
    res.json({ status: 'success', message: 'Rule deleted' });
  } catch (err) {
    next(err);
  }
};

module.exports = { listRules, createRule, updateRule, deleteRule };