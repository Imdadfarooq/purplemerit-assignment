import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from './app.js';
import { buildSeed, DEMO, ONBOARDING_DEMO } from './db/seed.js';
import { store } from './db/store.js';

const app = createApp();

async function login() {
  const res = await request(app).post('/api/auth/login').send({ email: DEMO.email, password: DEMO.password });
  return res.body.accessToken as string;
}

beforeEach(() => store.reset(buildSeed()));

describe('auth', () => {
  it('identifies existing and new emails', async () => {
    expect((await request(app).post('/api/auth/identify').send({ email: DEMO.email })).body.exists).toBe(true);
    expect((await request(app).post('/api/auth/identify').send({ email: 'new@x.com' })).body.exists).toBe(false);
  });

  it('rejects invalid emails with the design copy', async () => {
    const res = await request(app).post('/api/auth/identify').send({ email: 'aanya.kapoor' });
    expect(res.status).toBe(422);
    expect(res.body.error.message).toBe('Please enter a valid email address.');
  });

  it('logs in, sets a refresh cookie and rotates it', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: DEMO.email, password: DEMO.password });
    expect(res.status).toBe(200);
    expect(res.body.user.nextStep).toBe('dashboard');
    const cookie = res.headers['set-cookie'];
    const refreshed = await request(app).post('/api/auth/refresh').set('Cookie', cookie);
    expect(refreshed.status).toBe(200);
    // The old refresh token is revoked after rotation.
    expect((await request(app).post('/api/auth/refresh').set('Cookie', cookie)).status).toBe(401);
  });

  it('seeds an onboarding demo account that starts at profile completion', async () => {
    const res = await request(app).post('/api/auth/login').send(ONBOARDING_DEMO);
    expect(res.status).toBe(200);
    expect(res.body.user.nextStep).toBe('profile');
  });

  it('returns the incorrect password message', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: DEMO.email, password: 'nope' });
    expect(res.status).toBe(401);
    expect(res.body.error.message).toBe('Incorrect password. Try again or reset it.');
  });

  it('enforces the password rule on sign up', async () => {
    const weak = await request(app).post('/api/auth/register').send({ email: 'new@x.com', password: 'weak123' });
    expect(weak.status).toBe(422);
    const ok = await request(app).post('/api/auth/register').send({ email: 'new@x.com', password: 'Strong#123' });
    expect(ok.status).toBe(201);
    expect(ok.body.user.nextStep).toBe('profile');
  });

  it('verifies phone OTPs and blocks wrong codes', async () => {
    const sent = await request(app).post('/api/auth/otp/send').send({ phone: '+91 90000 00001' });
    expect(sent.body.devCode).toMatch(/^\d{6}$/);
    const wrong = await request(app).post('/api/auth/otp/verify').send({ phone: '+91 90000 00001', code: '000000' === sent.body.devCode ? '111111' : '000000' });
    expect(wrong.body.error.code).toBe('OTP_INVALID');
    const ok = await request(app).post('/api/auth/otp/verify').send({ phone: '9000000001', code: sent.body.devCode });
    expect(ok.status).toBe(200);
    expect(ok.body.isNewUser).toBe(true);
  });
});

describe('profile', () => {
  it('suggests usernames when taken', async () => {
    const token = await login();
    const other = await request(app).post('/api/auth/register').send({ email: 'b@x.com', password: 'Strong#123' });
    const res = await request(app)
      .get('/api/profile/username-availability?username=aanya')
      .set('Authorization', `Bearer ${other.body.accessToken}`);
    expect(res.body.available).toBe(false);
    expect(res.body.suggestions.length).toBeGreaterThan(0);
    expect(token).toBeTruthy();
  });
});

describe('bookings', () => {
  it('saves availability and rejects overlapping blocks', async () => {
    const token = await login();
    const current = (await request(app).get('/api/availability').set('Authorization', `Bearer ${token}`)).body;
    const bad = structuredClone(current);
    bad.weekly.mon.blocks = [{ start: '10:00', end: '12:00' }, { start: '11:00', end: '13:00' }];
    expect((await request(app).put('/api/availability').set('Authorization', `Bearer ${token}`).send(bad)).status).toBe(422);
    const res = await request(app).put('/api/availability').set('Authorization', `Bearer ${token}`).send(current);
    expect(res.status).toBe(200);
    expect(res.body.bookingsSetUp).toBe(true);
  });

  it('declines a request with a refund and allows undo', async () => {
    const token = await login();
    const { requests } = (await request(app).get('/api/calls').set('Authorization', `Bearer ${token}`)).body;
    const priya = requests.find((r: { requester: { name: string } }) => r.requester.name === 'Priya Sharma');
    expect(priya.conflictCount).toBe(1);
    const res = await request(app)
      .post(`/api/calls/${priya.id}/decline`)
      .set('Authorization', `Bearer ${token}`)
      .send({ reason: 'I’m not available then', message: '', sendBookingLink: true });
    expect(res.body.refunded).toBe(1500);
    const undo = await request(app).post(`/api/calls/${priya.id}/undo-decline`).set('Authorization', `Bearer ${token}`);
    expect(undo.body.call.status).toBe('requested');
  });

  it('gives the slot to the first accepted request', async () => {
    const token = await login();
    const { requests } = (await request(app).get('/api/calls').set('Authorization', `Bearer ${token}`)).body;
    const priya = requests.find((r: { requester: { name: string } }) => r.requester.name === 'Priya Sharma');
    const res = await request(app).post(`/api/calls/${priya.id}/accept`).set('Authorization', `Bearer ${token}`);
    expect(res.body.call.status).toBe('upcoming');
    expect(res.body.released).toHaveLength(1);
  });
});
