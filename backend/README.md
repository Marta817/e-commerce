# Backend Storeku (NestJS + Prisma + PostgreSQL + JWT Auth)

Backend aplikasi e-commerce Storeku menggunakan NestJS, PostgreSQL dengan Prisma ORM, autentikasi JWT (`@nestjs/jwt` + `bcrypt`), serta keamanan dasar (`helmet` dan `@nestjs/throttler`).

## Daftar Endpoint

1. **Auth (`/auth`)**
   - `POST /auth/register` - Daftar akun baru (password di-hash dengan `bcrypt`)
   - `POST /auth/login` - Login dan terbitkan JWT `accessToken` (rate limit maks 5x / menit -> 429)
   - `GET /auth/profile` - *(Privat - wajib Bearer token)* Ambil profil user yang sedang login

2. **Orders (`/orders` - Privat, wajib `Authorization: Bearer <token>`)**
   - `GET /orders` - Ambil semua pesanan
   - `GET /orders/:id` - Ambil detail pesanan berdasarkan ID
   - `POST /orders` - Buat pesanan baru (validasi DTO & cek pesanan duplikat)
   - `PATCH /orders/:id` - Ubah alamat atau catatan pesanan
   - `DELETE /orders/:id` - Batalkan pesanan
   - `GET /orders/stats` - Statistik jumlah pesanan dan total belanja (`count` & `aggregate`)
   - `GET /orders/filter?status=...&keyword=...` - Filter pesanan berdasarkan status/kata kunci (`where`)

3. **Products (`/products`)**
   - `GET /products`, `GET /products/:id` - Publik (katalog toko)
   - `POST`, `PATCH`, `DELETE /products` - Privat (wajib Bearer token)

4. **AI Assistant (`/ai` - Privat, wajib `Authorization: Bearer <token>`)**
   - `POST /ai/parse-order` - Mengubah teks pesanan bebas menjadi draf JSON terstruktur via Gemini API (dilindungi `JwtAuthGuard`, `ThrottlerGuard`, DTO validasi, dan `normalize()`)

## Cara Menjalankan

1. Install package:
   ```bash
   npm install
   ```
2. Salin `.env.example` menjadi `.env`, lalu sesuaikan `DATABASE_URL` dan `JWT_SECRET`.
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

Pengujian otomatis:
- `npm run test:auth` - Uji register bcrypt, login JWT, 401 guard, security headers Helmet, dan 429 rate limit
- `npm run test:api` - Uji CRUD pesanan permanen + restart server + query lanjutan
