import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from './../src/app.module';

describe('AppController (e2e)', () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  it('/ (GET)', () => {
    return request(app.getHttpServer())
      .get('/')
      .expect(200)
      .expect('Santhana Lakshmi API');
  });

  it.each([
    '/auth/me',
    '/organisation/phcs',
    '/couples/mine',
    '/couples/synthetic-couple/history',
    '/couples/synthetic-couple/case-sheet/clinical',
    '/case-sheet/review-queue',
    '/couples/synthetic-couple/care',
    '/care/notifications',
    '/couples/synthetic-couple/documents',
    '/documents/synthetic-report/download-url',
    '/patient/portal',
    '/analytics/dashboard',
  ])('rejects unauthenticated access to %s', (path) => {
    return request(app.getHttpServer()).get(path).expect(401);
  });

  it('rejects signed-document access without a token', () => {
    return request(app.getHttpServer())
      .get('/documents/synthetic-report/file')
      .expect(404);
  });

  afterEach(async () => {
    await app.close();
  });
});
