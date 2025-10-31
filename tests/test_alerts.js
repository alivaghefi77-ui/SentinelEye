const request = require('supertest');
const app = require('../src/app');

describe('SentinelEye alerts and reset', () => {
  it('accumulates alerts and lists them', async () => {
    await request(app)
      .post('/events')
      .set('Content-Type', 'application/json')
      .send({ sourceIP: '192.168.1.10', userAgent: 'curl/7.79.1', status: 'failed', payload: '' });
    await request(app)
      .post('/events')
      .set('Content-Type', 'application/json')
      .send({ sourceIP: '192.168.1.10', userAgent: 'curl/7.79.1', status: 'failed', payload: '' });
    await request(app)
      .post('/events')
      .set('Content-Type', 'application/json')
      .send({ sourceIP: '192.168.1.10', userAgent: 'curl/7.79.1', status: 'failed', payload: '' });

    const resAlerts = await request(app).get('/alerts');
    expect(resAlerts.statusCode).toBe(200);
    expect(resAlerts.body).toHaveProperty('data');
    expect(typeof resAlerts.body.data.count).toBe('number');
  });

  it('resets in-memory stores', async () => {
    const res = await request(app).delete('/reset');
    expect(res.statusCode).toBe(200);
    const resAlerts = await request(app).get('/alerts');
    expect(resAlerts.body.data.count).toBe(0);
  });
});

