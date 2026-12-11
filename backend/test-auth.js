import 'dotenv/config';
import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import helmet from 'helmet';
import request from 'supertest';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from './dist/generated/prisma/client.js';
import { AppModule } from './dist/app.module.js';

async function runAuthSecurityTests() {
  const app = await NestFactory.create(AppModule, { logger: false });
  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    }),
  );
  app.enableCors({
    origin: true,
    allowedHeaders: 'Content-Type, Accept, Authorization',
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

  await app.init();
  const server = app.getHttpServer();

  const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
  const prisma = new PrismaClient({ adapter });

  const testEmail = `uji.jwt.${Date.now()}@storeku.com`;
  const plainPassword = 'password123';

  try {
    console.log('=== 1. POST /auth/register (Daftar akun baru + hash bcrypt) ===');
    const resReg = await request(server).post('/auth/register').send({
      name: 'Mahasiswa Uji',
      email: testEmail,
      password: plainPassword,
      phone: '0812-0000-1111',
      address: 'Jl. Kampus No. 1, Bandung',
    });
    console.log(`Status: ${resReg.status}`);
    console.log('Response:', JSON.stringify(resReg.body, null, 2));
    if (resReg.status !== 201) throw new Error('Registrasi gagal');

    // Pastikan password di PostgreSQL ter-hash bcrypt, bukan plaintext
    const dbUser = await prisma.user.findUnique({ where: { email: testEmail } });
    if (
      !dbUser ||
      dbUser.passwordHash === plainPassword ||
      !dbUser.passwordHash.startsWith('$2')
    ) {
      throw new Error('Password di DB tidak ter-hash dengan bcrypt!');
    }
    console.log(`Hash di PostgreSQL (users.passwordHash): ${dbUser.passwordHash}`);

    console.log('\n=== 2. POST /auth/login (Terbitkan JWT accessToken) ===');
    const resLogin = await request(server).post('/auth/login').send({
      email: testEmail,
      password: plainPassword,
    });
    console.log(`Status: ${resLogin.status}`);
    console.log('accessToken:', resLogin.body.accessToken?.slice(0, 45) + '...');
    if (resLogin.status !== 200 || !resLogin.body.accessToken) {
      throw new Error('Login gagal atau tidak mengembalikan accessToken');
    }
    const token = resLogin.body.accessToken;

    console.log('\n=== 3. GET /orders TANPA TOKEN (Harus ditolak 401 Unauthorized) ===');
    const resNoToken = await request(server).get('/orders');
    console.log(`Status: ${resNoToken.status}`);
    console.log('Response:', JSON.stringify(resNoToken.body, null, 2));
    if (resNoToken.status !== 401) {
      throw new Error('Endpoint privat seharusnya menolak request tanpa token (401)');
    }

    console.log('\n=== 4. GET /orders DENGAN TOKEN PALSU (Harus ditolak 401 Unauthorized) ===');
    const resBadToken = await request(server)
      .get('/orders')
      .set('Authorization', 'Bearer token.palsu.tidakvalid');
    console.log(`Status: ${resBadToken.status}`);
    console.log('Response:', JSON.stringify(resBadToken.body, null, 2));
    if (resBadToken.status !== 401) {
      throw new Error('Token tidak valid seharusnya ditolak (401)');
    }

    console.log('\n=== 5. GET /orders DENGAN BEARER TOKEN VALID (Harus 200 OK) ===');
    const resWithToken = await request(server)
      .get('/orders')
      .set('Authorization', `Bearer ${token}`);
    console.log(`Status: ${resWithToken.status}, Total Pesanan: ${resWithToken.body.length}`);
    if (resWithToken.status !== 200) {
      throw new Error('Akses endpoint privat dengan token valid gagal');
    }

    console.log('\n=== 6. GET /auth/profile DENGAN BEARER TOKEN VALID (Harus 200 OK) ===');
    const resProfile = await request(server)
      .get('/auth/profile')
      .set('Authorization', `Bearer ${token}`);
    console.log(`Status: ${resProfile.status}`);
    console.log('Profile:', JSON.stringify(resProfile.body, null, 2));
    if (resProfile.status !== 200 || resProfile.body.passwordHash) {
      throw new Error('Profile gagal atau membocorkan passwordHash');
    }

    console.log('\n=== 7. Cek Security Headers dari Helmet ===');
    const secHeaders = {
      'x-content-type-options': resWithToken.headers['x-content-type-options'],
      'x-frame-options': resWithToken.headers['x-frame-options'],
      'referrer-policy': resWithToken.headers['referrer-policy'],
      'content-security-policy': resWithToken.headers['content-security-policy'],
    };
    console.log('Security Headers:', JSON.stringify(secHeaders, null, 2));
    if (secHeaders['x-content-type-options'] !== 'nosniff') {
      throw new Error('Helmet security headers tidak aktif');
    }

    console.log('\n=== 8. Uji Rate Limiting Login (Percobaan ke-6 harus 429 Too Many Requests) ===');
    // Percobaan ke-1 sudah dipakai saat login berhasil di langkah 2, jadi jalankan 5x lagi (total 6x dalam 1 menit)
    let lastStatus = 0;
    let lastBody = null;
    for (let i = 2; i <= 6; i++) {
      const attempt = await request(server).post('/auth/login').send({
        email: testEmail,
        password: 'passwordsalah',
      });
      lastStatus = attempt.status;
      lastBody = attempt.body;
      console.log(`Percobaan login #${i}: Status ${attempt.status}`);
    }
    console.log('Response Percobaan #6:', JSON.stringify(lastBody, null, 2));
    if (lastStatus !== 429) {
      throw new Error(`Rate limit gagal! Diharapkan 429, dapat ${lastStatus}`);
    }

    console.log('\n--- SEMUA UJI JWT AUTH + BCRYPT + GUARD 401 + HELMET + RATE LIMIT 429 BERHASIL 100% ---');
  } finally {
    // Hapus akun sementara supaya tabel users tetap bersih (tetap ada akun Marta Safitri)
    await prisma.user.deleteMany({ where: { email: testEmail } });
    await prisma.$disconnect();
    await app.close();
  }
}

runAuthSecurityTests().catch((err) => {
  console.error('PENGUJIAN AUTH GAGAL:', err);
  process.exit(1);
});

