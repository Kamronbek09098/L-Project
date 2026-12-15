import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { DataSource } from 'typeorm';
import { createTestApp } from './utils/test-app.js';
import { teardownTestApp } from './utils/teardown.js';

describe('Auth (e2e)', () => {
  let app: INestApplication;
  let dataSource: DataSource;

  const user = {
    login: 'test_user',
    firstName: 'Ali',
    lastName: 'Valiyev',
    gender: 'male',
    birthDate: '2005-01-31',
    phoneNumber: '+998901234567',
    password: 'secret123',
  };

  beforeAll(async () => {
    ({ app, dataSource } = await createTestApp());
  });

  afterAll(async () => {
    await teardownTestApp(app, dataSource);
  });

  it('POST /api/v1/users/sign-up — yangi foydalanuvchi', async () => {
    const res = await request(app.getHttpServer()).post('/api/v1/users/sign-up').send(user).expect(201);
    expect(typeof res.body.accessToken).toBe('string');
  });

  it('POST /api/v1/users/sign-up — band login', async () => {
    await request(app.getHttpServer()).post('/api/v1/users/sign-up').send(user).expect(400);
  });

  it('POST /api/v1/users/sign-up — noto\'g\'ri ma\'lumot', async () => {
    await request(app.getHttpServer())
      .post('/api/v1/users/sign-up')
      .send({ ...user, login: 'x', password: '1' })
      .expect(400);
  });

  it('POST /api/v1/users/sign-in — to\'g\'ri parol', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/v1/users/sign-in')
      .send({ login: user.login, password: user.password })
      .expect(201);
    expect(typeof res.body.accessToken).toBe('string');
  });

  it('POST /api/v1/users/sign-in — noto\'g\'ri parol', async () => {
    await request(app.getHttpServer())
      .post('/api/v1/users/sign-in')
      .send({ login: user.login, password: 'wrong-password' })
      .expect(401);
  });

  it('GET /api/v1/me — tokensiz', async () => {
    await request(app.getHttpServer()).get('/api/v1/me').expect(401);
  });

  it('GET /api/v1/dictionaries/get-all — ochiq endpoint', async () => {
    const res = await request(app.getHttpServer()).get('/api/v1/dictionaries/get-all').expect(200);
    expect(Array.isArray(res.body)).toBe(true);
  });
});
