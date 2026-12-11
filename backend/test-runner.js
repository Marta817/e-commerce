import 'dotenv/config';
import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import helmet from 'helmet';
import request from 'supertest';
import { AppModule } from './dist/app.module.js';

async function createApp() {
  const app = await NestFactory.create(AppModule, { logger: false });
  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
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
  return app;
}

async function runTests() {
  console.log('=== FASE 1: Jalankan server NestJS (Instance #1) ===');
  let app = await createApp();
  let server = app.getHttpServer();

  // Login dulu untuk memperoleh JWT accessToken
  const loginRes = await request(server).post('/auth/login').send({
    email: 'marta@storeku.com',
    password: 'rahasia123',
  });
  if (loginRes.status !== 200 || !loginRes.body.accessToken) {
    throw new Error('Login akun default gagal. Jalankan npm run prisma:seed dulu.');
  }
  const authHeader = `Bearer ${loginRes.body.accessToken}`;
  console.log('Login JWT berhasil, token siap digunakan.');

  console.log('\n1. GET /orders (Ambil semua pesanan dari PostgreSQL)');
  const res1 = await request(server)
    .get('/orders')
    .set('Authorization', authHeader);
  console.log(`Status: ${res1.status}, Total Pesanan: ${res1.body.length}`);
  if (res1.status !== 200) throw new Error('GET /orders gagal');

  console.log('\n2. GET /products (Ambil katalog produk publik dari PostgreSQL)');
  const resProd = await request(server).get('/products');
  console.log(`Status: ${resProd.status}, Total Produk: ${resProd.body.length}`);
  if (resProd.status !== 200) throw new Error('GET /products gagal');

  console.log('\n3. POST /orders (Buat pesanan baru ke PostgreSQL)');
  const newOrderPayload = {
    customerName: 'Marta Safitri',
    productName: 'Jaket Leather',
    price: 349000,
    quantity: 1,
    address: 'Jl. Sudirman No. 12, Surabaya',
    notes: 'Ukuran M, tolong bungkus kado',
    image:
      'https://images.unsplash.com/photo-1551028719-00167b16eac5?q=80&w=600&auto=format&fit=crop',
  };
  const resCreate = await request(server)
    .post('/orders')
    .set('Authorization', authHeader)
    .send(newOrderPayload);
  console.log(`Status: ${resCreate.status}, ID Baru: #${resCreate.body.id}`);
  if (resCreate.status !== 201) throw new Error('POST /orders gagal');
  const createdId = resCreate.body.id;

  console.log('\n4. POST /orders (Uji 409 Conflict pesanan duplikat)');
  const resConflict = await request(server)
    .post('/orders')
    .set('Authorization', authHeader)
    .send(newOrderPayload);
  console.log(`Status: ${resConflict.status}, Pesan: ${resConflict.body.message}`);
  if (resConflict.status !== 409) throw new Error('409 Conflict gagal');

  console.log('\n5. POST /orders (Uji 400 Bad Request validasi DTO)');
  const resBad = await request(server)
    .post('/orders')
    .set('Authorization', authHeader)
    .send({
      customerName: '',
      productName: 'Kaos',
      price: 100,
      quantity: 0,
      address: 'Jl.',
    });
  console.log(`Status: ${resBad.status}, Jumlah Error Validasi: ${resBad.body.message.length}`);
  if (resBad.status !== 400) throw new Error('400 Bad Request gagal');

  console.log(`\n6. PATCH /orders/${createdId} (Ubah alamat & catatan di PostgreSQL)`);
  const resPatch = await request(server)
    .patch(`/orders/${createdId}`)
    .set('Authorization', authHeader)
    .send({
      address: 'Jl. Gatot Subroto No. 88, Jakarta Selatan (Alamat Baru)',
      notes: 'Ukuran diganti L',
    });
  console.log(`Status: ${resPatch.status}, Alamat Baru: ${resPatch.body.address}`);
  if (resPatch.status !== 200) throw new Error('PATCH /orders/:id gagal');

  console.log('\n=== FASE 2: Matikan & Restart Server NestJS (Instance #2) ===');
  await app.close();
  app = await createApp();
  server = app.getHttpServer();

  console.log(`\n7. GET /orders/${createdId} setelah restart (Cek data permanen)`);
  const resAfterRestart = await request(server)
    .get(`/orders/${createdId}`)
    .set('Authorization', authHeader);
  console.log(`Status: ${resAfterRestart.status}`);
  if (
    resAfterRestart.status !== 200 ||
    resAfterRestart.body.address !==
      'Jl. Gatot Subroto No. 88, Jakarta Selatan (Alamat Baru)'
  ) {
    throw new Error('Data tidak tersimpan permanen setelah restart!');
  }

  console.log(`\n8. DELETE /orders/${createdId} (Hapus data uji dari PostgreSQL)`);
  const resDelete = await request(server)
    .delete(`/orders/${createdId}`)
    .set('Authorization', authHeader);
  console.log(`Status: ${resDelete.status}, Pesan: ${resDelete.body.message}`);
  if (resDelete.status !== 200) throw new Error('DELETE /orders/:id gagal');

  console.log(`\n9. GET /orders/${createdId} setelah dihapus (Uji 404 NotFoundException)`);
  const resNotFound = await request(server)
    .get(`/orders/${createdId}`)
    .set('Authorization', authHeader);
  console.log(`Status: ${resNotFound.status}, Pesan: ${resNotFound.body.message}`);
  if (resNotFound.status !== 404) throw new Error('404 Not Found gagal');

  console.log('\n10. GET /orders/stats (Query Lanjutan: count & aggregate)');
  const resStats = await request(server)
    .get('/orders/stats')
    .set('Authorization', authHeader);
  console.log(`Status: ${resStats.status}, Total Orders: ${resStats.body.totalOrders}`);
  if (resStats.status !== 200) throw new Error('GET /orders/stats gagal');

  console.log('\n11. GET /orders/filter?status=Diproses (Query Lanjutan: where)');
  const resFilter = await request(server)
    .get('/orders/filter?status=Diproses')
    .set('Authorization', authHeader);
  console.log(`Status: ${resFilter.status}, Jumlah Diproses: ${resFilter.body.length}`);
  if (resFilter.status !== 200) throw new Error('GET /orders/filter gagal');

  await app.close();
  console.log('\n--- SEMUA UJI CRUD PRISMA + JWT + PERSISTENSI RESTART BERHASIL 100% ---');
  process.exit(0);
}

runTests().catch((err) => {
  console.error('PENGUJIAN GAGAL:', err);
  process.exit(1);
});
