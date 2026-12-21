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

describe('POST /api/logs', () => {
  const valid = { service: 'auth-api', level: 'info', message: 'User logged in' };

  test('creates a log and normalizes level to uppercase', async () => {
    const res = await request(app).post('/api/logs').send(valid);
    expect(res.status).toBe(201);
    expect(res.body.data.level).toBe('INFO');
    expect(await Log.countDocuments()).toBe(1);
  });

  test('rejects a missing service', async () => {
    const res = await request(app).post('/api/logs').send({ level: 'ERROR', message: 'Boom' });
    expect(res.status).toBe(400);
    expect(res.body.errors[0].field).toBe('service');
  });

  test('rejects an invalid level', async () => {
    const res = await request(app).post('/api/logs').send({ ...valid, level: 'loud' });
    expect(res.status).toBe(400);
  });

  test('rejects an invalid timestamp', async () => {
    const res = await request(app).post('/api/logs').send({ ...valid, timestamp: 'yesterday' });
    expect(res.status).toBe(400);
  });

  test('returns 404 for unknown routes', async () => {
    const res = await request(app).get('/api/nope');
    expect(res.status).toBe(404);
  });
});

describe('GET /api/logs', () => {
  const now = Date.now();

  beforeEach(async () => {
    await Log.insertMany([
      { service: 'auth-api', level: 'INFO', message: 'User logged in', timestamp: new Date(now - 3000) },
      { service: 'auth-api', level: 'ERROR', message: 'Token verification failed', timestamp: new Date(now - 2000) },
      { service: 'payment-api', level: 'ERROR', message: 'DB connection timeout', timestamp: new Date(now - 1000) },
      { service: 'payment-api', level: 'WARN', message: 'Retrying payment', timestamp: new Date(now) },
    ]);
  });

  test('returns logs newest first with pagination info', async () => {
    const res = await request(app).get('/api/logs');
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(4);
    expect(res.body.data[0].message).toBe('Retrying payment');
    expect(res.body.pagination.total).toBe(4);
  });

  test('filters by service', async () => {
    const res = await request(app).get('/api/logs?service=auth-api');
    expect(res.body.data).toHaveLength(2);
  });

  test('filters by multiple levels, case-insensitive', async () => {
    const res = await request(app).get('/api/logs?level=error,warn');
    expect(res.body.data).toHaveLength(3);
  });

  test('searches message text, case-insensitive', async () => {
    const res = await request(app).get('/api/logs?q=TIMEOUT');
    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0].service).toBe('payment-api');
  });

  test('filters by date range', async () => {
    const from = new Date(now - 1500).toISOString();
    const res = await request(app).get(`/api/logs?from=${from}`);
    expect(res.body.data).toHaveLength(2);
  });

  test('paginates results', async () => {
    const res = await request(app).get('/api/logs?limit=2&page=2');
    expect(res.body.data).toHaveLength(2);
    expect(res.body.pagination.totalPages).toBe(2);
  });

  test('rejects invalid limit and invalid level', async () => {
    const a = await request(app).get('/api/logs?limit=0');
    const b = await request(app).get('/api/logs?level=loud');
    expect(a.status).toBe(400);
    expect(b.status).toBe(400);
  });

  test('lists distinct services', async () => {
    const res = await request(app).get('/api/logs/services');
    expect(res.body.data).toEqual(['auth-api', 'payment-api']);
  });
});

