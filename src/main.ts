import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import helmet from 'helmet';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    rawBody: true,
  });

  const config = app.get(ConfigService);
  const prefix = config.get<string>('apiPrefix') ?? 'api/v1';
  app.setGlobalPrefix(prefix);

  app.use(helmet());
  const defaultCorsOrigins = [
    'https://lrp-revenue-intelligence-frontend.vercel.app',
    'https://frontend-blush-chi-53.vercel.app',
    'https://lrp-revenue-web.onrender.com',
    'http://localhost:5173',
    'http://localhost:5174',
  ];
  const corsOrigins = new Set([
    ...defaultCorsOrigins,
    ...(process.env.CORS_ORIGINS ?? '')
      .split(',')
      .map((origin) => origin.trim())
      .filter(Boolean),
  ]);
  app.enableCors({
    origin: (
      origin: string | undefined,
      callback: (err: Error | null, allow?: boolean) => void,
    ) => {
      // No Origin = same-origin / server-to-server / some mobile webviews
      if (!origin) {
        callback(null, true);
        return;
      }
      const allowed =
        corsOrigins.has(origin) ||
        /^https:\/\/([a-z0-9-]+\.)?vercel\.app$/i.test(origin) ||
        /^https:\/\/([a-z0-9-]+\.)?onrender\.com$/i.test(origin);
      callback(null, allowed);
    },
    credentials: true,
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: { enableImplicitConversion: true },
    }),
  );

  const swaggerConfig = new DocumentBuilder()
    .setTitle('LRP Revenue Intelligence API')
    .setDescription(
      'Authenticated revenue intelligence API: dashboards, geographic analytics, NL queries, forecasts/anomalies, and WhatsApp.',
    )
    .setVersion('1.0.0')
    .addBearerAuth()
    .addTag('auth')
    .addTag('users')
    .addTag('dashboard')
    .addTag('analytics')
    .addTag('whatsapp')
    .addTag('health')
    .build();

  const document = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup('docs', app, document);

  const port = config.get<number>('port') ?? 3000;
  await app.listen(port);
}

void bootstrap();