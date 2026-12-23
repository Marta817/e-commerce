# Nama: Marta Safitri
# NIM: 103122400047
# Kelas: SE - 08 - 02

# Tugas Pekan 14 - Deployment Aplikasi Web Full-Stack (Storeku)

Link Repository GitHub: https://github.com/Marta817/e-commerce
URL Frontend (Production): [Diisi setelah deploy Vercel/Netlify]
URL Backend (Production): [Diisi setelah deploy Render/Railway]
Health Check Backend: [Diisi URL Backend]/health

---

## 1. Audit Konfigurasi (Sebelum vs Sesudah)

Sebelum deploy ke production, saya mengecek seluruh kode di folder `e-commerce/` dan `backend/` untuk mencari nilai yang masih hard-coded. Hasilnya ada beberapa bagian yang harus dipindahkan ke environment variable:

### a. URL Backend di Frontend (`http://localhost:3000`)
Sebelumnya URL `http://localhost:3000` ditulis langsung di 4 file frontend (`App.jsx`, `LoginForm.jsx`, `OrderManagement.jsx`, dan `AiOrderAssistant.jsx`).

Sebelum (`e-commerce/src/components/LoginForm.jsx`):
```js
const API_AUTH_URL = "http://localhost:3000/auth";
```

Sesudah (`e-commerce/src/config/api.js` dan `LoginForm.jsx`):
```js
// e-commerce/src/config/api.js
export const API_BASE_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:3000"
).replace(/\/+$/, "");

// e-commerce/src/components/LoginForm.jsx
import { API_BASE_URL } from "../config/api";
const API_AUTH_URL = `${API_BASE_URL}/auth`;
```

### b. Fallback JWT Secret yang Masih Hard-Coded
Sebelumnya di `backend/src/auth/auth.module.ts` dan `jwt-auth.guard.ts` masih ada fallback string secret `'storeku_jwt_secret_key_2026'` kalau `JWT_SECRET` belum diatur, serta `expiresIn: '1d'` ditulis langsung.

Sebelum (`backend/src/auth/auth.module.ts` & `jwt-auth.guard.ts`):
```ts
secret: process.env.JWT_SECRET || 'storeku_jwt_secret_key_2026',
signOptions: { expiresIn: '1d' },
```

Sesudah (`backend/src/config/env.ts`, `auth.module.ts`, & `jwt-auth.guard.ts`):
```ts
// backend/src/config/env.ts
export function getRequiredEnv(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(`Environment variable "${name}" wajib diisi sebelum server dijalankan.`);
  }
  return value;
}

export function getJwtSecret(): string {
  return getRequiredEnv('JWT_SECRET');
}
```

### c. CORS dan Port Host di `backend/src/main.ts`
Sebelumnya CORS masih memakai `origin: true` (terbuka ke semua domain) dan server belum di-bind ke `0.0.0.0`.

Sebelum (`backend/src/main.ts`):
```ts
app.enableCors({
  origin: true,
  methods: 'GET,HEAD,PUT,PATCH,POST,DELETE,OPTIONS',
  allowedHeaders: 'Content-Type, Accept, Authorization',
  credentials: true,
});
const port = process.env.PORT ?? 3000;
await app.listen(port);
```

Sesudah (`backend/src/main.ts`):
```ts
const allowedOrigins = getCorsOrigins(); // baca dari env CORS_ORIGINS
app.enableCors({
  origin: (origin, callback) => {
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
const port = getServerPort();
await app.listen(port, '0.0.0.0');
```

### d. Connection String Database & API Key AI
- `DATABASE_URL` sekarang divalidasi lewat `getRequiredEnv('DATABASE_URL')` di `backend/src/prisma/prisma.service.ts` supaya server langsung berhenti dengan pesan jelas kalau lupa diisi di dashboard hosting.
- `GEMINI_API_KEY` dan `GEMINI_MODEL` sudah berada di `backend/.env` (dibaca di `backend/src/ai/ai.service.ts`) dan file `.env` masuk `.gitignore`.

### Risiko Jika Nilai Rahasia Tertinggal di Repository Publik
Kalau `JWT_SECRET` (atau fallback string-nya) tertinggal di repo publik, siapa pun yang melihat kode GitHub bisa membuat dan menandatangani token JWT palsu sendiri lalu masuk sebagai user mana saja tanpa tahu passwordnya. Kalau `DATABASE_URL` ikut ter-push, orang asing bisa langsung mengakses, mengubah, atau menghapus data di database production. Kalau `GEMINI_API_KEY` ikut ter-push, orang lain bisa memakai kuota API key saya sampai habis atau diblokir oleh Google. Sedangkan kalau `http://localhost:3000` tidak diganti ke `VITE_API_URL`, frontend di domain publik akan gagal total karena browser pengguna akan mencari server di laptop mereka sendiri.

---

## 2. Database Production dan Perbedaan Migrasi

Untuk production saya menggunakan database PostgreSQL terkelola (Neon / Render Managed PostgreSQL) yang sudah dilengkapi koneksi SSL dan otomatis aktif 24 jam tanpa perlu mengurus server database manual.

Perbedaan perlakuan migrasi di lokal dibanding production:
- Saat pengembangan lokal, saya memakai `npx prisma migrate dev`. Perintah ini membuat file migrasi baru dari perubahan `schema.prisma`, mengecek shadow database, dan bisa menawarkan reset database jika ada bentrok riwayat migrasi.
- Di lingkungan production, saya memakai `npx prisma migrate deploy` (dipasang di script `start:render` pada `backend/package.json`). Perintah ini hanya menjalankan file migrasi SQL yang sudah ada di folder `prisma/migrations/` secara berurutan tanpa pernah membuat file baru dan tanpa pernah me-reset atau menghapus data pengguna yang sudah tersimpan.

---

## 3. Konfigurasi CORS Lintas Origin

Karena frontend di-host di domain publik (Vercel) dan backend di domain berbeda (Render), browser menganggapnya lintas origin (*cross-origin*). Supaya request `GET`, `POST`, `PATCH`, `DELETE` yang membawa header `Authorization: Bearer` tetap berhasil tanpa CORS error, saya mengatur 3 hal di `backend/src/main.ts`:
1. Whitelist `origin` yang dibaca dari environment variable `CORS_ORIGINS` (diisi URL domain frontend production, bukan wildcard sembarangan).
2. Mengizinkan header `Authorization` pada `allowedHeaders: 'Content-Type, Accept, Authorization'` agar preflight `OPTIONS` tidak memblokir token JWT.
3. Mengizinkan method `GET,HEAD,PUT,PATCH,POST,DELETE,OPTIONS` serta `credentials: true`.

---

## 4. Kendala Saat Deploy & Analisis Akar Masalah

[Akan diisi sesuai kendala nyata yang ditemui saat proses deploy live ke Neon + Render + Vercel]

---

## 5. Screenshot Bukti Deployment Production

Semua screenshot disimpan di folder `docs/pekan14/screenshots/`:

### 1. Aplikasi Frontend Berjalan di Domain Publik (HTTPS)
![01 - Frontend Production](screenshots/01-frontend-production.png)

### 2. Endpoint Backend Aktif di Domain Publik (`/health` & `/products`)
![02 - Backend Production](screenshots/02-backend-production.png)

### 3. Fitur Asisten AI Berjalan di Production (Human-in-the-Loop)
![03 - Fitur AI Production](screenshots/03-ai-production.png)

### 4. Bukti Komunikasi Lintas Origin Tanpa CORS Error (Tab Network Browser)
![04 - CORS Network Tab](screenshots/04-cors-network.png)

