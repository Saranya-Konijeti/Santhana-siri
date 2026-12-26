import { NestFactory } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import { randomBytes } from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'same-origin' },
    }),
  );
  app.use(cookieParser());
  app.use((request: Request, response: Response, next: NextFunction) => {
    const cookies = (request as unknown as { cookies?: Record<string, string> })
      .cookies;
    if (
      ['POST', 'PUT', 'PATCH', 'DELETE'].includes(request.method) &&
      cookies?.refreshToken &&
      request.path !== '/auth/login'
    ) {
      const csrfToken = cookies.csrfToken;
      const headerToken = request.header('x-csrf-token');
      if (!csrfToken || !headerToken || csrfToken !== headerToken) {
        response
          .status(403)
          .json({ statusCode: 403, message: 'CSRF validation failed' });
        return;
      }
    }
    if (request.path === '/auth/login' && request.method === 'POST') {
      response.setHeader('X-Request-Id', randomBytes(16).toString('hex'));
    }
    next();
  });
  app.enableCors({
    origin: process.env.WEB_ORIGIN ?? 'http://localhost:3000',
    credentials: true,
  });

  const swaggerConfig = new DocumentBuilder()
    .setTitle('Santhana Lakshmi API')
    .setDescription('Digital Counselling and Couple Care Management System API')
    .setVersion('1.0')
    .build();
  SwaggerModule.setup(
    'docs',
    app,
    SwaggerModule.createDocument(app, swaggerConfig),
  );

  const config = app.get(ConfigService);
  await app.listen(config.get<number>('API_PORT') ?? 3001);
}
void bootstrap();
