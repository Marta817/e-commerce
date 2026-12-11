import 'dotenv/config';
import bcrypt from 'bcrypt';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client.js';

const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL,
});

const prisma = new PrismaClient({ adapter });

async function main() {
  // Seed katalog produk awal Storeku (tidak duplikat kalau sudah ada)
  const initialProducts = [
    {
      name: 'Kaos Oversize',
      price: 129000,
      category: 'Pakaian',
      stock: 25,
      description:
        'Kaos oversize berbahan katun combed premium 24s yang nyaman dan sejuk.',
      isAvailable: true,
      image:
        'https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?q=80&w=600&auto=format&fit=crop',
    },
    {
      name: 'Jaket Leather',
      price: 349000,
      category: 'Outerwear',
      stock: 12,
      description:
        'Jaket kulit sintetis elegan dengan furing satin tebal dan resleting kuat.',
      isAvailable: true,
      image:
        'https://images.unsplash.com/photo-1551028719-00167b16eac5?q=80&w=600&auto=format&fit=crop',
    },
    {
      name: 'Sneakers Sporty',
      price: 499000,
      category: 'Sepatu',
      stock: 18,
      description:
        'Sneakers sol empuk dengan sirkulasi udara baik untuk aktivitas harian.',
      isAvailable: true,
      image:
        'https://images.unsplash.com/photo-1542291026-7eec264c27ff?q=80&w=600&auto=format&fit=crop',
    },
    {
      name: 'Backpack Casual',
      price: 219000,
      category: 'Tas',
      stock: 30,
      description:
        'Tas ransel berkapasitas 20L dengan slot laptop 15 inci dan bahan tahan cipratan air.',
      isAvailable: true,
      image:
        'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?q=80&w=600&auto=format&fit=crop',
    },
    {
      name: 'Jam Tangan Analog',
      price: 299000,
      category: 'Aksesori',
      stock: 15,
      description:
        'Jam tangan quartz elegan berbahan stainless steel dengan water resistant 3 ATM.',
      isAvailable: true,
      image:
        'https://images.unsplash.com/photo-1523275335684-37898b6baf30?q=80&w=600&auto=format&fit=crop',
    },
    {
      name: 'Kacamata Retro',
      price: 159000,
      category: 'Aksesori',
      stock: 40,
      description: 'Kacamata gaya retro frame ringan dengan perlindungan UV400.',
      isAvailable: true,
      image:
        'https://images.unsplash.com/photo-1572635196237-14b3f281503f?q=80&w=600&auto=format&fit=crop',
    },
    {
      name: 'Sandal Casual Slip-on',
      price: 189000,
      category: 'Sepatu',
      stock: 22,
      description: 'Sandal slip-on ringan dan fleksibel dengan sol anti-slip.',
      isAvailable: true,
      image:
        'https://images.unsplash.com/photo-1556905055-8f358a7a47b2?q=80&w=600&auto=format&fit=crop',
    },
    {
      name: 'Celana Jeans Slim Fit',
      price: 279000,
      category: 'Pakaian',
      stock: 20,
      description:
        'Celana denim stretch slim fit warna medium blue yang trendi dan fleksibel.',
      isAvailable: true,
      image:
        'https://images.unsplash.com/photo-1624378439575-d8705ad7ae80?q=80&w=600&auto=format&fit=crop',
    },
    {
      name: 'Sneakers White Urban',
      price: 449000,
      category: 'Sepatu',
      stock: 14,
      description:
        'Sepatu sneakers putih minimalis bahan kulit vegan dengan siluet bersih.',
      isAvailable: true,
      image:
        'https://images.unsplash.com/photo-1595950653106-6c9ebd614d3a?q=80&w=600&auto=format&fit=crop',
    },
    {
      name: 'Tas Shoulder Modern',
      price: 239000,
      category: 'Tas',
      stock: 16,
      description:
        'Tas bahu simpel berdesain modern dengan kompartemen fungsional.',
      isAvailable: true,
      image:
        'https://images.unsplash.com/photo-1590874103328-eac38a683ce7?q=80&w=600&auto=format&fit=crop',
    },
  ];

  for (const product of initialProducts) {
    await prisma.product.upsert({
      where: { name: product.name },
      update: {},
      create: product,
    });
  }

  // Seed data pesanan awal kalau tabel orders masih kosong
  const existingOrders = await prisma.order.count();
  if (existingOrders === 0) {
    await prisma.order.createMany({
      data: [
        {
          customerName: 'Marta Safitri',
          productName: 'Kaos Oversize',
          price: 129000,
          quantity: 1,
          totalPrice: 129000,
          address: 'Jl. Merdeka No. 45, Jakarta Selatan',
          notes: 'Ukuran L, warna hitam',
          status: 'Diproses',
          image:
            'https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?q=80&w=600&auto=format&fit=crop',
        },
        {
          customerName: 'Marta Safitri',
          productName: 'Sneakers Sporty',
          price: 499000,
          quantity: 1,
          totalPrice: 499000,
          address: 'Jl. Merdeka No. 45, Jakarta Selatan',
          notes: 'Ukuran 42, packaging rapi',
          status: 'Dikirim',
          image:
            'https://images.unsplash.com/photo-1542291026-7eec264c27ff?q=80&w=600&auto=format&fit=crop',
        },
      ],
    });
  }

  // Seed akun default untuk demo login JWT (password di-hash dengan bcrypt, bukan plaintext)
  const defaultPasswordHash = await bcrypt.hash('rahasia123', 10);
  await prisma.user.upsert({
    where: { email: 'marta@storeku.com' },
    update: {},
    create: {
      name: 'Marta Safitri',
      email: 'marta@storeku.com',
      passwordHash: defaultPasswordHash,
      phone: '0812-3456-7890',
      address: 'Jl. Merdeka No. 45, Jakarta Selatan',
    },
  });

  const totalProducts = await prisma.product.count();
  const totalOrders = await prisma.order.count();
  const totalUsers = await prisma.user.count();
  console.log(
    `Seed selesai! Total produk: ${totalProducts}, total pesanan: ${totalOrders}, total user: ${totalUsers}`,
  );
}

main()
  .catch((err) => {
    console.error('Gagal menjalankan seed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
