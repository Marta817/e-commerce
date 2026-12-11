# Nama: Marta Safitri
# NIM: 103122400047
# Kelas: SE - 08 - 02

# Tugas Pekan 11 - JWT Auth & Keamanan Dasar (Storeku)

Link Repository GitHub: https://github.com/Marta817/e-commerce

Pada tugas pekan 11 ini saya melanjutkan aplikasi e-commerce Storeku (NestJS, React, PostgreSQL dengan Prisma) yang sudah dibuat di pekan 9 dan pekan 10. Di pekan ini saya menambahkan fitur autentikasi JWT (register, login, proteksi endpoint privat) dan penerapan keamanan dasar pada backend maupun frontend.

## Penjelasan Singkat Kode

### 1. Penanganan JWT Auth
Untuk autentikasi pengguna, saya menambahkan model `User` di `backend/prisma/schema.prisma` yang memetakan ke tabel `users` di database PostgreSQL `storeku_db_ppweb_teori`. Di tabel ini kolom password saya simpan sebagai `passwordHash`, bukan password asli.

Logika registrasi dan login saya buat di `backend/src/auth/auth.service.ts` dan endpoint-nya di `backend/src/auth/auth.controller.ts`. Saat user mendaftar lewat `POST /auth/register`, password akan di-hash dulu menggunakan `bcrypt.hash(password, 10)` sebelum masuk ke database. Lalu saat user login lewat `POST /auth/login`, password yang dimasukkan akan dicek menggunakan `bcrypt.compare()`. Jika email dan password sesuai, server membuat JWT memakai `jwtService.signAsync()` dengan payload `sub` (id user), `email`, dan `name`, kemudian mengembalikannya dalam response sebagai `accessToken`.

Untuk membatasi akses ke endpoint privat seperti `/orders`, `/orders/stats`, `/orders/filter`, `/auth/profile`, dan ubah/hapus produk, saya membuat guard di `backend/src/auth/guards/jwt-auth.guard.ts` lalu memasangnya dengan `@UseGuards(JwtAuthGuard)`. Guard ini mengambil token dari header `Authorization: Bearer <token>` dan mengeceknya lewat `jwtService.verifyAsync()`. Kalau header tidak ada atau tokennya salah/kedaluwarsa, guard langsung menolak request dengan response `401 Unauthorized`.

Di sisi frontend React (`e-commerce/src/components/LoginForm.jsx`, `App.jsx`, dan `OrderManagement.jsx`), saya menghubungkan form Daftar dan Masuk ke endpoint `/auth/register` dan `/auth/login`. Setelah login berhasil, `accessToken` disimpan di `localStorage` dan selalu dikirim pada header `Authorization: Bearer <token>` setiap kali aplikasi mengakses data pesanan di `/orders`.

### 2. Penanganan Keamanan Dasar
Ada tiga pengamanan dasar yang saya pasang di backend:
1. Hashing password dengan `bcrypt` di `backend/src/auth/auth.service.ts` dan `backend/prisma/seed.ts`, sehingga isi kolom `passwordHash` di tabel `users` berbentuk hash (`$2b$10$...`) dan tidak ikut dikembalikan pada response API.
2. Security headers dengan `helmet` di `backend/src/main.ts` (`app.use(helmet(...))`), sehingga setiap response dari server otomatis membawa header keamanan seperti `Content-Security-Policy`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, dan `Referrer-Policy`.
3. Rate limiting dengan `@nestjs/throttler` yang saya daftarkan di `backend/src/app.module.ts` dan dipasang di endpoint `POST /auth/login` pada `backend/src/auth/auth.controller.ts` dengan batas 5 percobaan dalam 60 detik. Kalau ada yang mencoba login terus-menerus sampai percobaan ke-6 dalam satu menit, server otomatis menolak dengan status `429 Too Many Requests` untuk mencegah brute-force password.

### 3. Mitigasi Ancaman (SQL Injection, XSS, dan CSRF)
Untuk mencegah SQL Injection, seluruh query ke PostgreSQL di aplikasi ini menggunakan Prisma ORM yang sudah otomatis memakai parameterized query, jadi input dari user tidak pernah disambung langsung ke query SQL mentah. Selain itu, di `backend/src/main.ts` sudah aktif `ValidationPipe` (`whitelist: true` dan `forbidNonWhitelisted: true`) untuk memvalidasi input DTO sebelum diproses.

Untuk mencegah XSS, tampilan frontend dibangun memakai React yang secara default melakukan auto-escaping pada teks yang ditampilkan di JSX (tidak menggunakan `dangerouslySetInnerHTML`), dan dibantu header `Content-Security-Policy` serta `X-Content-Type-Options: nosniff` dari `helmet`. Sedangkan untuk risiko CSRF, proses autentikasi ke endpoint privat memakai token pada header `Authorization: Bearer` (bukan cookie sesi otomatis), sehingga request dari situs lain tidak otomatis membawa token login pengguna.

## Cara Menjalankan

Backend:
```bash
cd backend
npm install
npx prisma migrate dev
npx prisma generate
npx prisma db seed
npm run dev
```

Frontend (buka terminal baru):
```bash
cd e-commerce
npm install
npm run dev
```

Akun awal yang sudah di-seed untuk login: `marta@storeku.com` / `rahasia123`.

## Screenshot Hasil Run

### 1. Response Login berisi `accessToken` (`POST /auth/login`)
![01 - Login AccessToken](screenshots/01-login-access-token.png)

### 2. Header `Authorization: Bearer` pada Tab Network Browser (`GET /orders`)
![02 - Network Authorization Bearer](screenshots/02-network-bearer-token.png)

### 3. Response `401 Unauthorized` saat Mengakses Endpoint Privat Tanpa Token
![03 - Unauthorized 401](screenshots/03-unauthorized-401.png)

### 4. Isi Tabel `users` di PostgreSQL (Password Ter-hash `bcrypt`)
![04 - Database Users Bcrypt](screenshots/04-users-bcrypt-hash.png)

### 5. Security Headers (`helmet`) Aktif di Tab Network Browser
![05 - Helmet Security Headers](screenshots/05-helmet-security-headers.png)

### 6. Rate Limiting Login Aktif (`429 Too Many Requests`)
![06 - Rate Limit 429](screenshots/06-rate-limit-429.png)
