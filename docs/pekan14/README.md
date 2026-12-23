# Nama: Marta Safitri
# NIM: 103122400047
# Kelas: SE - 08 - 02

# Tugas Pekan 14 - Deployment Aplikasi Web Full-Stack (Storeku)

Link GitHub: https://github.com/Marta817/e-commerce  
URL Frontend: https://storeku-frontend.vercel.app  
URL Backend: https://storeku-backend.vercel.app  
Health Check Backend: https://storeku-backend.vercel.app/health  

Di tugas pekan 14 ini saya men-deploy aplikasi e-commerce Storeku yang sudah dikerjakan sejak pekan 11 (JWT Auth + keamanan dasar) dan pekan 13 (fitur Asisten Pesan Cepat pakai Gemini AI). Frontend (`e-commerce/`) dan backend (`backend/`) saya deploy terpisah sebagai dua project di Vercel supaya masing-masing punya domain sendiri, sedangkan database PostgreSQL-nya pakai **Prisma Postgres**.

## 1. Audit Konfigurasi (Sebelum vs Sesudah)

Sebelum deploy, saya cek ulang semua kode frontend dan backend buat cari nilai yang masih ditulis langsung (hard-coded), lalu saya pindah ke environment variable:

- **URL Backend di Frontend**: sebelumnya `http://localhost:3000` masih ditulis langsung di `App.jsx`, `LoginForm.jsx`, `OrderManagement.jsx`, dan `AiOrderAssistant.jsx`.

Sebelum (`e-commerce/src/components/LoginForm.jsx`):
```js
const API_AUTH_URL = "http://localhost:3000/auth";
```

Sesudah (`e-commerce/src/config/api.js` dan `LoginForm.jsx`):
```js
export const API_BASE_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:3000"
).replace(/\/+$/, "");

// dipakai di LoginForm.jsx
const API_AUTH_URL = `${API_BASE_URL}/auth`;
```

- **Fallback JWT Secret**: sebelumnya di `backend/src/auth/auth.module.ts` dan `jwt-auth.guard.ts` masih ada fallback string secret langsung di kode.

Sebelum:
```ts
secret: process.env.JWT_SECRET || 'storeku_jwt_secret_key_2026',
signOptions: { expiresIn: '1d' },
```

Sesudah (`backend/src/config/env.ts` lalu dipanggil di `auth.module.ts` dan `jwt-auth.guard.ts`):
```ts
export function getRequiredEnv(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`Environment variable "${name}" wajib diisi.`);
  return value;
}
```

- **CORS dan Port**: sebelumnya di `backend/src/main.ts` CORS masih pakai `origin: true` (bebas dari domain mana saja) dan port ditulis langsung. Sekarang origin dibaca dari env `CORS_ORIGINS` dan port dibaca lewat `getServerPort()`.

Sebelum:
```ts
app.enableCors({ origin: true, credentials: true });
```

Sesudah:
```ts
const allowedOrigins = getCorsOrigins();
app.enableCors({
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.includes(origin)) callback(null, true);
    else callback(new Error(`Origin ${origin} tidak diizinkan oleh kebijakan CORS`));
  },
  methods: 'GET,HEAD,PUT,PATCH,POST,DELETE,OPTIONS',
  allowedHeaders: 'Content-Type, Accept, Authorization',
  credentials: true,
});
```

- **Database URL dan Gemini API Key**: `DATABASE_URL` sekarang wajib lewat `getRequiredEnv('DATABASE_URL')` di `prisma.service.ts`, sedangkan `GEMINI_API_KEY` dan `GEMINI_MODEL` tetap diambil dari `process.env` di `ai.service.ts`. File `backend/.env` sudah masuk `.gitignore` jadi nggak pernah naik ke GitHub, semua nilainya saya isi langsung di menu Environment Variables Vercel.

Kalau nilai-nilai rahasia tadi sampai ketinggalan di repo publik, bahayanya lumayan serius. Kalau `JWT_SECRET` bocor, siapa aja yang lihat GitHub saya bisa bikin token JWT palsu sendiri lalu masuk ke akun user lain. Kalau `DATABASE_URL` ikut ke-push, orang asing bisa langsung buka atau hapus isi tabel `users`, `orders`, dan `products` di database production. Kalau `GEMINI_API_KEY` bocor, kuota API AI saya bisa dipakai orang lain sampai habis atau diblokir Google. Sementara kalau `localhost:3000` nggak dipindah ke `VITE_API_URL`, web yang sudah online pasti error terus karena browser pengunjung malah nyari server di laptop mereka sendiri.

## 2. Database Production dan Perbedaan Migrasi

Untuk database production saya memakai **Prisma Postgres** (managed PostgreSQL di region Asia Pacific Singapore dengan koneksi SSL `?sslmode=require`). Awalnya sempat mau pakai Supabase tapi akun saya sudah mentok limit 2 project gratis, jadi akhirnya pindah ke Prisma Postgres yang gratis tanpa kartu kredit dan langsung cocok sama Prisma 7.

Bedanya migrasi di lokal sama di production:
- Di lokal saya pakai `npx prisma migrate dev`, karena masih sering ubah-ubah `schema.prisma` dan butuh bikin file migrasi baru secara otomatis (kadang juga bisa reset database kalau riwayat migrasinya bentrok).
- Di production saya pakai `npx prisma migrate deploy` (saya taruh di Build Command Vercel: `npx prisma generate && npx prisma migrate deploy && npx prisma db seed && npm run build`). Perintah ini cuma menjalankan file SQL yang sudah ada di folder `prisma/migrations/` secara berurutan tanpa pernah bikin file baru dan tanpa pernah nge-reset data user yang sudah masuk. Script seed-nya juga sudah saya buat aman pakai `upsert`, jadi nggak bikin data dobel pas redeploy.

## 3. Konfigurasi CORS Lintas Origin

Karena frontend ada di `https://storeku-frontend.vercel.app` dan backend di `https://storeku-backend.vercel.app`, browser menganggapnya beda origin. Supaya request dari React (termasuk yang bawa header `Authorization: Bearer`) tetap jalan tanpa error CORS, di dashboard Vercel `storeku-backend` saya isi `CORS_ORIGINS=https://storeku-frontend.vercel.app,http://localhost:5173`. Lalu di `backend/src/main.ts`, `app.enableCors()` saya set untuk ngecek origin yang masuk terhadap daftar itu, mengizinkan header `Content-Type, Accept, Authorization`, method `GET` sampai `OPTIONS`, dan `credentials: true`. Di screenshot tab Network no. 4 kelihatan request ke `https://storeku-backend.vercel.app/orders` langsung dapat `200 OK` dengan header `Access-Control-Allow-Origin: https://storeku-frontend.vercel.app`.

## 4. Kendala Saat Deploy

Pas deploy sendiri ke Vercel, ada dua kendala yang beneran saya temui padahal di laptop jalan normal:

1. **Build gagal di `helmet` (Kategori: Build)**  
   Waktu pertama import folder `backend`, Vercel sempat salah baca presetnya jadi `Vite` (karena ada package `vite` bawaan `vitest` di `devDependencies`), jadi harus saya ubah manual ke `NestJS`. Setelah diganti, migrasi Prisma Postgres dan seed langsung berhasil, tapi di langkah akhir build TypeScript Vercel muncul error `TS2349: This expression is not callable` di baris `helmet(...)` pada `src/main.ts`. Setelah saya cek, file tipe `.d.cts` milik `helmet` v9 dibaca sebagai objek namespace oleh TypeScript di server build Vercel. Akhirnya saya buatkan fungsi kecil `resolveHelmet()` bertipe eksplisit di `backend/src/main.ts` (sekalian rapikan import `bcrypt` jadi `import * as bcrypt`) dan build pun langsung lolos.

2. **Backend kena `500 FUNCTION_INVOCATION_FAILED` (Kategori: Karakteristik Platform)**  
   Begitu status deploy sudah `Ready`, pas saya buka `/health` ternyata muncul error 500. Saya cek di menu Runtime Logs Vercel dan nemu pesan `ERR_REQUIRE_ESM: require() of ES Module @nestjs/common/index.js from @nestjs/throttler/dist/throttler.decorator.js not supported`. Rupanya semua package `@nestjs/*` versi 12 sudah pakai format ESM, cuma `@nestjs/throttler` v6 yang masih CommonJS dan manggil `require('@nestjs/common')`. Di laptop saya pakai Node.js v24 jadi lolos-los saja, tapi runtime serverless Vercel (`/opt/rust/nodejs.js`) menolak `require()` ke modul ESM. Solusinya, saya ganti `@nestjs/throttler` dengan guard rate limiting pure-ESM sendiri di `backend/src/common/guards/rate-limit.guard.ts` dengan aturan batas yang sama (login maks 5x/menit -> 429, AI maks 15x/menit). Sebelum push ulang saya tes dulu pakai `node --no-experimental-require-module` dan `npm run test:auth`, lalu setelah deploy ulang semua fitur langsung jalan normal.

## 5. Screenshot Bukti Deployment

### 1. Frontend Storeku Aktif di Domain Publik (`storeku-frontend.vercel.app`)
![01 - Frontend Production](screenshots/01-frontend-production.png)

### 2. Backend Health Check Aktif di Domain Publik (`storeku-backend.vercel.app/health`)
![02 - Backend Production](screenshots/02-backend-production.png)

### 3. Fitur Asisten Pesan Cepat (AI) Berjalan di Production
![03 - Fitur AI Production](screenshots/03-ai-production.png)

### 4. Bukti Komunikasi Lintas Origin Tanpa CORS Error (Tab Network)
![04 - CORS Network Tab](screenshots/04-cors-network.jpg)
