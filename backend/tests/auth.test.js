// These tests don't touch the real database — they check things that fail
// or succeed before any Prisma call happens (health check, input validation).
// This is a starting point, not full coverage: it catches "the server won't
// even boot" or "login validation broke" type mistakes, not business logic bugs.
const request = require('supertest');
const app = require('../src/app');

describe('GET /api/health', () => {
  it('responds with status ok', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok' });
  });
});

describe('POST /api/auth/login', () => {
  it('rejects a request with no email or password', async () => {
    const res = await request(app).post('/api/auth/login').send({});
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/required/i);
  });

  it('rejects a request with only an email', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: 'test@example.com' });
    expect(res.status).toBe(400);
  });
});

describe('CORS', () => {
  it('reflects the configured frontend origin on preflight requests', async () => {
    const res = await request(app)
      .options('/api/auth/login')
      .set('Origin', process.env.FRONTEND_URL || 'http://localhost:5173')
      .set('Access-Control-Request-Method', 'POST');
    expect(res.headers['access-control-allow-origin']).toBe(process.env.FRONTEND_URL || 'http://localhost:5173');
  });
});
