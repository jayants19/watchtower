const os = require('node:os');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const Log = require('../src/models/Log');
const Alert = require('../src/models/Alert');
const { detectAnomalies, zScore } = require('../src/services/anomalyService');

jest.setTimeout(60000);

const BUCKET_MS = 5 * 60 * 1000;
let mongo;

beforeAll(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri(), {
    runtimeAdapters: { os },
  });
});
afterEach(async () => {
  await Promise.all([Log.deleteMany({}), Alert.deleteMany({})]);
});

afterAll(async () => {
  await mongoose.disconnect().catch(() => {});
  if (mongo) await mongo.stop();
});


// Adds `count` error logs into a 5-minute bucket (0 = the last 5 minutes)
const addErrors = (service, bucket, count, now) =>
  Log.insertMany(
    Array.from({ length: count }, () => ({
      service,
      level: 'ERROR',
      message: 'boom',
      timestamp: new Date(now - bucket * BUCKET_MS - 30 * 1000),
    }))
  );

const fillBaseline = async (service, counts, now) => {
  for (let i = 0; i < counts.length; i += 1) {
    if (counts[i] > 0) await addErrors(service, i + 1, counts[i], now);
  }
};

const quiet = Array.from({ length: 24 }, (_, i) => (i % 2 ? 2 : 1)); // mean 1.5
const noisy = Array.from({ length: 24 }, (_, i) => (i % 2 ? 12 : 8)); // mean 10, std 2

describe('zScore', () => {
  test('measures distance from the mean in standard deviations', () => {
    expect(zScore(16, [8, 12, 8, 12]).z).toBe(3);
    expect(zScore(10, [8, 12, 8, 12]).z).toBe(0);
  });

  test('floors a zero-variance baseline so the result stays finite', () => {
    const result = zScore(5, [0, 0, 0, 0]);
    expect(result.z).toBe(5);
    expect(Number.isFinite(result.z)).toBe(true);
  });
});

describe('detectAnomalies', () => {
  test('flags a spike over a quiet baseline', async () => {
    const now = Date.now();
    await fillBaseline('payment-api', quiet, now);
    await addErrors('payment-api', 0, 12, now);

    const created = await detectAnomalies({ now });
    expect(created).toHaveLength(1);
    expect(created[0]).toMatchObject({ type: 'anomaly', service: 'payment-api', count: 12, status: 'open' });
    expect(created[0].zScore).toBeGreaterThanOrEqual(3);
    expect(await Alert.countDocuments({ type: 'anomaly' })).toBe(1);
  });

  test('ignores normal fluctuation on a noisy service', async () => {
    const now = Date.now();
    await fillBaseline('order-api', noisy, now);
    await addErrors('order-api', 0, 12, now);

    expect(await detectAnomalies({ now })).toHaveLength(0);
  });

  test('ignores spikes below the minimum count', async () => {
    const now = Date.now();
    await addErrors('auth-api', 0, 4, now);

    expect(await detectAnomalies({ now })).toHaveLength(0);
  });

  test('does not alert twice for the same service during the cooldown', async () => {
    const now = Date.now();
    await fillBaseline('payment-api', quiet, now);
    await addErrors('payment-api', 0, 12, now);

    await detectAnomalies({ now });
    await detectAnomalies({ now });
    expect(await Alert.countDocuments({ type: 'anomaly' })).toBe(1);
  });

  test('judges each service against its own baseline', async () => {
    const now = Date.now();
    await fillBaseline('order-api', noisy, now);
    await addErrors('order-api', 0, 12, now); // normal for this service
    await fillBaseline('payment-api', quiet, now);
    await addErrors('payment-api', 0, 12, now); // a spike for this one

    const created = await detectAnomalies({ now });
    expect(created.map((a) => a.service)).toEqual(['payment-api']);
  });
});