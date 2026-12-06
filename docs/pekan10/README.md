# Nama: Marta Safitri
# NIM: 103122400047
# Kelas: SE - 08 - 02

# Tugas Pekan 10 - Integrasi PostgreSQL & Prisma ORM (Storeku)

Aplikasi ini adalah lanjutan dari web e-commerce **Storeku** yang sebelumnya dibuat dari Pekan 2 sampai Pekan 9. Di pekan 9 kemarin penyimpanan data di backend NestJS masih pakai array di memori, jadi kalau server dimatikan datanya ke-reset lagi. Di pekan 10 ini backend-nya dihubungkan ke database PostgreSQL pakai Prisma ORM supaya datanya tersimpan permanen.

## Yang Dikerjakan di Pekan 10

1. **Setup PostgreSQL lokal**
   Membuat database baru di PostgreSQL 18 lewat pgAdmin 4 dengan nama `storeku_db_ppweb_teori`, lalu mengatur `DATABASE_URL` di file `backend/.env` (contoh formatnya ada di `backend/.env.example`).

2. **Membuat model di `schema.prisma`**
   File `backend/prisma/schema.prisma` diisi 2 model sesuai kebutuhan aplikasi Storeku:
   - Model `Order` (tabel `orders`) sebagai model utama untuk menyimpan data pesanan pembeli (`id`, `customerName`, `productName`, `price`, `quantity`, `totalPrice`, `address`, `notes`, `status`, `image`, `createdAt`, `updatedAt`).
   - Model `Product` (tabel `products`) untuk data katalog produk (`id`, `name`, `price`, `category`, `stock`, `description`, `isAvailable`, `image`, `createdAt`, `updatedAt`).

3. **Migrasi awal & data awal (seed)**
   Menjalankan `npx prisma migrate dev --name init` supaya tabel `orders`, `products`, dan `_prisma_migrations` kebentuk di database `storeku_db_ppweb_teori`. Setelah itu menjalankan `npx prisma db seed` untuk mengisi 10 data produk katalog dan 2 data pesanan awal.

4. **Membuat `PrismaService` tanpa mengubah controller**
   Membuat `PrismaService` dan `PrismaModule` di folder `backend/src/prisma/`, lalu di-inject ke `OrdersService` dan `ProductsService` menggantikan array dari Pekan 9. File `orders.controller.ts` dan `products.controller.ts` tidak diubah sama sekali.

5. **Tes CRUD permanen**
   Mengecek endpoint `POST`, `GET`, `PATCH`, dan `DELETE` pada `/orders` lewat Prisma Client, lalu mematikan dan menyalakan ulang server backend untuk memastikan data yang baru ditambah dan diubah tetap ada di PostgreSQL.

6. **Endpoint tambahan (opsional)**
   Menambahkan controller `backend/src/orders/orders-query.controller.ts` supaya controller lama tetap tidak berubah, dengan 2 endpoint query tambahan:
   - `GET /orders/stats`: menampilkan ringkasan jumlah pesanan, jumlah per status, dan total belanja pakai `count` dan `aggregate`.
   - `GET /orders/filter?status=Diproses`: menyaring pesanan berdasarkan status atau kata kunci pakai `where`.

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

Tes CRUD + restart server otomatis:
```bash
cd backend
npm run build
npm run test:api
```

## Dokumentasi Screenshot Pekan 10

Semua screenshot Pekan 10 disimpan di folder `docs/pekan10/screenshots/`:

### 1. Database `storeku_db_ppweb_teori` di pgAdmin 4
![01 - Database PostgreSQL](screenshots/01-database-postgresql.png)

### 2. Model di `schema.prisma`
![02 - Schema Prisma](screenshots/02-schema-prisma.png)

### 3. Hasil migrasi dan tabel terbentuk di pgAdmin 4
![03 - Migrasi dan Tabel](screenshots/03-migrasi-dan-tabel.png)

### 4. Kode `PrismaService` dan `OrdersService`
![04 - PrismaService](screenshots/04-prisma-service.png)

### 5. Hasil tes CRUD permanen setelah server di-restart
![05a - CRUD Permanen Bagian 1](screenshots/05a-crud-permanen-1.png)
![05b - CRUD Permanen Bagian 2](screenshots/05b-crud-permanen-2.png)

### 6. Hasil tes endpoint query lanjutan (`/orders/stats` & `/orders/filter`)
![06 - Query Lanjutan](screenshots/06-query-lanjutan.png)

### 7. Tampilan Desktop
![07 - Tampilan Desktop](screenshots/07-tampilan-desktop.png)

### 8. Tampilan Mobile
![08 - Tampilan Mobile](screenshots/08-tampilan-mobile.png)
