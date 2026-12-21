const os = require('node:os');
const http = require('http');
const mongoose = require('mongoose');
const request = require('supertest');
const { io: connect } = require('socket.io-client');
const { MongoMemoryServer } = require('mongodb-memory-server');
const app = require('../src/app');
const { init } = require('../src/socket');
const Log = require('../src/models/Log');
const AlertRule = require('../src/models/AlertRule');
const Alert = require('../src/models/Alert');

jest.setTimeout(60000);

let mongo;
let io;
let client;

beforeAll(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri(), {
    runtimeAdapters: { os },
  });

  const httpServer = http.createServer(app);
  io = init(httpServer);
  await new Promise((resolve) => httpServer.listen(0, resolve));

  client = connect(`http://127.0.0.1:${httpServer.address().port}`, { transports: ['websocket'] });
  await new Promise((resolve) => client.on('connect', resolve));
});


afterEach(async () => {
  await Promise.all([Log.deleteMany({}), AlertRule.deleteMany({}), Alert.deleteMany({})]);
});

afterAll(async () => {
  client.close();
  await new Promise((resolve) => io.close(resolve));
  await mongoose.disconnect();
  await mongo.stop();
});

const nextEvent = (event, ms = 3000) =>
  new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`No "${event}" event within ${ms}ms`)), ms);
    client.once(event, (payload) => {
      clearTimeout(timer);
      resolve(payload);
    });
  });

describe('Socket.io events', () => {
  test('broadcasts log:new when a log is ingested', async () => {
    const received = nextEvent('log:new');
    await request(app).post('/api/logs').send({ service: 'auth-api', level: 'info', message: 'hello' });
    expect(await received).toMatchObject({ service: 'auth-api', level: 'INFO' });
  });

  test('broadcasts alert:new when a rule fires', async () => {
    await request(app).post('/api/rules').send({ name: 'Any error', threshold: 1, windowMinutes: 5 });
    const received = nextEvent('alert:new');
    await request(app).post('/api/logs').send({ service: 'payment-api', level: 'error', message: 'boom' });
    expect(await received).toMatchObject({ ruleName: 'Any error', service: 'payment-api', status: 'open' });
  });

  test('broadcasts alert:updated when an alert is acknowledged', async () => {
    await request(app).post('/api/rules').send({ name: 'Any error', threshold: 1, windowMinutes: 5 });
    await request(app).post('/api/logs').send({ service: 'payment-api', level: 'error', message: 'boom' });
    const list = await request(app).get('/api/alerts');

    const received = nextEvent('alert:updated');
    await request(app).patch(`/api/alerts/${list.body.data[0]._id}/acknowledge`);
    expect(await received).toMatchObject({ status: 'acknowledged' });
  });
});