const request = require('supertest');
const app = require('../src/app');

describe('SentinelEye /status', () => {
  it('returns service health', async () => {
    const res = await request(app).get('/status');
    expect(res.statusCode).toBe(200);
    expect(res.body).toHaveProperty('service', 'SentinelEye');
    expect(res.body).toHaveProperty('status', 'ok');
  });
});

describe('SentinelEye /events detection', () => {
  it('detects SQL injection patterns', async () => {
    const res = await request(app)
      .post('/events')
      .set('Content-Type', 'application/json')
      .send({
        sourceIP: '10.0.0.1',
        userAgent: 'Mozilla/5.0',
        status: 'success',
        payload: "username='admin' OR 1=1 --"
      });
    expect(res.statusCode).toBe(201);
    expect(res.body.data.threats.find(t => t.type === 'injection')).toBeTruthy();
  });

  it('detects brute-force failed attempts', async () => {
    for (let i = 0; i < 5; i++) {
      const res = await request(app)
        .post('/events')
        .set('Content-Type', 'application/json')
        .send({ sourceIP: '10.0.0.2', userAgent: 'Mozilla/5.0', status: 'failed', payload: '' });
      expect(res.statusCode).toBe(201);
    }
    const res = await request(app)
      .post('/events')
      .set('Content-Type', 'application/json')
      .send({ sourceIP: '10.0.0.2', userAgent: 'Mozilla/5.0', status: 'failed', payload: '' });
    expect(res.statusCode).toBe(201);
    expect(res.body.data.threats.find(t => t.type === 'brute-force')).toBeTruthy();
  });

  it('detects bot-like user-agents', async () => {
    const res = await request(app)
      .post('/events')
      .set('Content-Type', 'application/json')
      .send({ sourceIP: '10.0.0.3', userAgent: 'SomeBot/1.0', status: 'success', payload: '' });
    expect(res.statusCode).toBe(201);
    expect(res.body.data.threats.find(t => t.type === 'bot')).toBeTruthy();
  });
});

