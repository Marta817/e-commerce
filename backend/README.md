# Backend Storeku (NestJS + Prisma + PostgreSQL)

Backend aplikasi e-commerce Storeku menggunakan NestJS dengan database PostgreSQL dan Prisma ORM.

## Daftar Endpoint

1. **Orders (`/orders`)**
   - `GET /orders` - Ambil semua pesanan
   - `GET /orders/:id` - Ambil detail pesanan berdasarkan ID
   - `POST /orders` - Buat pesanan baru (validasi DTO & cek pesanan duplikat)
   - `PATCH /orders/:id` - Ubah alamat atau catatan pesanan
   - `DELETE /orders/:id` - Batalkan pesanan
   - `GET /orders/stats` - Statistik jumlah pesanan dan total belanja (`count` & `aggregate`)
   - `GET /orders/filter?status=...&keyword=...` - Filter pesanan berdasarkan status/kata kunci (`where`)

2. **Products (`/products`)**
   - CRUD katalog produk Storeku (`GET`, `POST`, `PATCH`, `DELETE`)

## Cara Menjalankan

1. Install package:
   ```bash
   npm install
   ```
2. Salin `.env.example` menjadi `.env`, lalu sesuaikan `DATABASE_URL` PostgreSQL lokal.
3. Jalankan migrasi, generate client, dan seed data awal:
   ```bash
   npx prisma migrate dev
   npx prisma generate
   npx prisma db seed
   ```
4. Jalankan server:
   ```bash
   npm run dev
   ```

Server berjalan di `http://localhost:3000`. File pengujian REST Client ada di `api.http`.
