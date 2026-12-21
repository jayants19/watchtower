const os = require('node:os');
const mongoose = require('mongoose');
const request = require('supertest');
const { MongoMemoryServer } = require('mongodb-memory-server');
const app = require('../src/app');
const Log = require('../src/models/Log');

jest.setTimeout(60000);

let mongo;

beforeAll(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri(), {
    runtimeAdapters: { os },
  });
});
afterEach(async () => {
  await Log.deleteMany({});
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

const minutesAgo = (m) => new Date(Date.now() - m * 60 * 1000);

describe('GET /api/stats', () => {
  beforeEach(async () => {
    await Log.insertMany([
      { service: 'auth-api', level: 'INFO', message: 'ok', timestamp: minutesAgo(5) },
      { service: 'auth-api', level: 'ERROR', message: 'fail', timestamp: minutesAgo(4) },
      { service: 'payment-api', level: 'ERROR', message: 'timeout', timestamp: minutesAgo(3) },
      { service: 'payment-api', level: 'FATAL', message: 'crash', timestamp: minutesAgo(2) },
      { service: 'payment-api', level: 'INFO', message: 'older', timestamp: minutesAgo(120) },
      { service: 'payment-api', level: 'INFO', message: 'ancient', timestamp: minutesAgo(60 * 30) },
    ]);
  });

  test('summarizes the last 24 hours', async () => {
    const res = await request(app).get('/api/stats?hours=24');
    expect(res.status).toBe(200);
    expect(res.body.data.summary).toEqual({ total: 5, errors: 3, errorRate: 60, services: 2 });
  });

  test('a shorter window excludes older logs', async () => {
    const res = await request(app).get('/api/stats?hours=1');
    expect(res.body.data.summary.total).toBe(4);
    expect(res.body.data.summary.errorRate).toBe(75);
  });

  test('includes every level, even with zero logs', async () => {
    const res = await request(app).get('/api/stats?hours=24');
    expect(res.body.data.byLevel.DEBUG).toBe(0);
    expect(res.body.data.byLevel.ERROR).toBe(2);
  });

  test('ranks services by error count', async () => {
    const res = await request(app).get('/api/stats?hours=24');
    expect(res.body.data.byService[0].service).toBe('payment-api');
    expect(res.body.data.byService[0].errors).toBe(2);
  });

  test('timeline buckets add up to the total', async () => {
    const res = await request(app).get('/api/stats?hours=24');
    const sum = res.body.data.timeline.reduce((a, p) => a + p.total, 0);
    expect(sum).toBe(res.body.data.summary.total);
  });

  test('handles an empty database', async () => {
    await Log.deleteMany({});
    const res = await request(app).get('/api/stats');
    expect(res.body.data.summary).toEqual({ total: 0, errors: 0, errorRate: 0, services: 0 });
  });

  test('rejects an invalid hours value', async () => {
    const res = await request(app).get('/api/stats?hours=0');
    expect(res.status).toBe(400);
  });
});