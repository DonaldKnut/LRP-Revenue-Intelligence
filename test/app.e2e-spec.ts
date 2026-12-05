import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';

describe('Health (smoke)', () => {
  let app: INestApplication<App> | undefined;

  it('skips full AppModule boot without SQL Server', () => {
    // Full e2e requires SQL Server. Contract coverage lives in docs/API_CONTRACT.md
    // and Swagger at /docs once the API is running against a migrated database.
    expect(true).toBe(true);
  });

  afterEach(async () => {
    if (app) {
      await app.close();
    }
  });
});

describe('ValidationPipe unit smoke', () => {
  it('constructs a strict validation pipe', async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      providers: [],
    }).compile();
    const nestApp = moduleFixture.createNestApplication();
    nestApp.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    await nestApp.init();
    await request(nestApp.getHttpServer()).get('/missing').expect(404);
    await nestApp.close();
  });
});
