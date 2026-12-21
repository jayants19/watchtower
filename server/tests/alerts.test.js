const os = require('node:os');
const mongoose = require('mongoose');
const request = require('supertest');
const { MongoMemoryServer } = require('mongodb-memory-server');
const app = require('../src/app');
const Log = require('../src/models/Log');
const AlertRule = require('../src/models/AlertRule');
const Alert = require('../src/models/Alert');

jest.setTimeout(60000);

let mongo;

beforeAll(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri(), {
    runtimeAdapters: { os },
  });
});

afterEach(async () => {
  await Promise.all([Log.deleteMany({}), AlertRule.deleteMany({}), Alert.deleteMany({})]);
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

const postLog = (service, level = 'ERROR', message = 'boom') =>
  request(app).post('/api/logs').send({ service, level, message });

const createRule = (overrides = {}) =>
  request(app)
    .post('/api/rules')
    .send({ name: 'High errors', threshold: 3, windowMinutes: 5, cooldownMinutes: 10, ...overrides });

const postMany = async (service, count, level = 'ERROR') => {
  for (let i = 0; i < count; i += 1) await postLog(service, level);
};

const getAlerts = (qs = '') => request(app).get(`/api/alerts${qs}`);

describe('Alert rules API', () => {
  test('creates a rule with sensible defaults', async () => {
    const res = await createRule();
    expect(res.status).toBe(201);
    expect(res.body.data.service).toBe('*');
    expect(res.body.data.levels).toEqual(['ERROR', 'FATAL']);
    expect(res.body.data.enabled).toBe(true);
  });

  test('rejects an invalid rule', async () => {
    const res = await createRule({ threshold: 0, levels: ['loud'] });
    expect(res.status).toBe(400);
  });

  test('updates a rule', async () => {
    const created = await createRule();
    const res = await request(app)
      .put(`/api/rules/${created.body.data._id}`)
      .send({ enabled: false, threshold: 7 });
    expect(res.status).toBe(200);
    expect(res.body.data.enabled).toBe(false);
    expect(res.body.data.threshold).toBe(7);
  });

  test('deletes a rule', async () => {
    const created = await createRule();
    const res = await request(app).delete(`/api/rules/${created.body.data._id}`);
    expect(res.status).toBe(200);
    expect(await AlertRule.countDocuments()).toBe(0);
  });

  test('returns 404 for an unknown rule', async () => {
    const id = new mongoose.Types.ObjectId().toString();
    const res = await request(app).put(`/api/rules/${id}`).send({ enabled: false });
    expect(res.status).toBe(404);
  });
});

describe('Alert evaluation', () => {
  test('fires an alert when the threshold is reached', async () => {
    await createRule();
    await postMany('payment-api', 3);
    const res = await getAlerts();
    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0]).toMatchObject({
      service: 'payment-api',
      count: 3,
      status: 'open',
      ruleName: 'High errors',
    });
    expect(res.body.openCount).toBe(1);
  });

  test('does not fire below the threshold', async () => {
    await createRule();
    await postMany('payment-api', 2);
    const res = await getAlerts();
    expect(res.body.data).toHaveLength(0);
  });

  test('respects the cooldown', async () => {
    await createRule();
    await postMany('payment-api', 6);
    const res = await getAlerts();
    expect(res.body.data).toHaveLength(1);
  });

  test('ignores disabled rules', async () => {
    await createRule({ enabled: false });
    await postMany('payment-api', 5);
    const res = await getAlerts();
    expect(res.body.data).toHaveLength(0);
  });

  test('a service-specific rule ignores other services', async () => {
    await createRule({ service: 'payment-api' });
    await postMany('auth-api', 3);
    expect((await getAlerts()).body.data).toHaveLength(0);
    await postMany('payment-api', 3);
    expect((await getAlerts()).body.data).toHaveLength(1);
  });

  test('ignores levels that are not in the rule', async () => {
    await createRule();
    await postMany('payment-api', 5, 'WARN');
    const res = await getAlerts();
    expect(res.body.data).toHaveLength(0);
  });

  test('does not count logs outside the time window', async () => {
    await createRule();
    const old = new Date(Date.now() - 20 * 60 * 1000);
    await Log.insertMany(
      Array.from({ length: 5 }, () => ({
        service: 'payment-api',
        level: 'ERROR',
        message: 'old error',
        timestamp: old,
      }))
    );
    await postMany('payment-api', 2);
    expect((await getAlerts()).body.data).toHaveLength(0);
    await postMany('payment-api', 1);
    const res = await getAlerts();
    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0].count).toBe(3);
  });

  test('evaluates each service separately for wildcard rules', async () => {
    await createRule({ threshold: 2 });
    await postMany('auth-api', 2);
    await postMany('payment-api', 2);
    const res = await getAlerts();
    expect(res.body.data.map((a) => a.service).sort()).toEqual(['auth-api', 'payment-api']);
  });
});

describe('Alerts API', () => {
  const fireAlert = async () => {
    await createRule({ threshold: 1 });
    await postLog('payment-api');
    const res = await getAlerts();
    return res.body.data[0];
  };

  test('acknowledges an alert, and doing it twice is harmless', async () => {
    const alert = await fireAlert();
    const first = await request(app).patch(`/api/alerts/${alert._id}/acknowledge`);
    expect(first.status).toBe(200);
    expect(first.body.data.status).toBe('acknowledged');
    expect(first.body.data.acknowledgedAt).toBeDefined();

    const second = await request(app).patch(`/api/alerts/${alert._id}/acknowledge`);
    expect(second.status).toBe(200);
    expect((await getAlerts()).body.openCount).toBe(0);
  });

  test('rejects a bad id and returns 404 for an unknown id', async () => {
    const bad = await request(app).patch('/api/alerts/not-an-id/acknowledge');
    expect(bad.status).toBe(400);
    const unknown = await request(app).patch(
      `/api/alerts/${new mongoose.Types.ObjectId().toString()}/acknowledge`
    );
    expect(unknown.status).toBe(404);
  });

  test('filters alerts by status and rejects an invalid status', async () => {
    await createRule({ threshold: 1 });
    await postLog('auth-api');
    await postLog('payment-api');
    const all = await getAlerts();
    expect(all.body.data).toHaveLength(2);

    await request(app).patch(`/api/alerts/${all.body.data[0]._id}/acknowledge`);

    expect((await getAlerts('?status=open')).body.data).toHaveLength(1);
    expect((await getAlerts('?status=acknowledged')).body.data).toHaveLength(1);
    expect((await getAlerts()).body.openCount).toBe(1);
    expect((await getAlerts('?status=foo')).status).toBe(400);
  });
});