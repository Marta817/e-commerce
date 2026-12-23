import 'dotenv/config';
import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import helmet from 'helmet';
import { AppModule } from './app.module.js';
import { getCorsOrigins, getServerPort } from './config/env.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Pasang security headers HTTP (XSS, MIME sniffing, clickjacking) menggunakan Helmet
  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    }),
  );

  // Whitelist CORS dari environment variable CORS_ORIGINS (dipisahkan koma)
  const allowedOrigins = getCorsOrigins();
  app.enableCors({
    origin: (
      origin: string | undefined,
      callback: (err: Error | null, allow?: boolean) => void,
    ) => {
      // Request tanpa header Origin (misalnya REST Client / curl / health check) tetap diizinkan
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error(`Origin ${origin} tidak diizinkan oleh kebijakan CORS`));
      }
    },
    methods: 'GET,HEAD,PUT,PATCH,POST,DELETE,OPTIONS',
    allowedHeaders: 'Content-Type, Accept, Authorization',
    credentials: true,
  });

  // Mengaktifkan ValidationPipe secara global untuk validasi DTO
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: {
        enableImplicitConversion: true,
      },
    }),
  );

  const port = getServerPort();
  // Bind ke 0.0.0.0 supaya bisa diakses di lingkungan container/cloud (Render/Railway)
  await app.listen(port, '0.0.0.0');
  console.log(`Backend NestJS berjalan di port ${port} (CORS origins: ${allowedOrigins.join(', ')})`);
}

await bootstrap();
