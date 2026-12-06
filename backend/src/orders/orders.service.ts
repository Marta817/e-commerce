import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateOrderDto } from './dto/create-order.dto.js';
import { UpdateOrderDto } from './dto/update-order.dto.js';

@Injectable()
export class OrdersService {
  // Inject PrismaService menggantikan penyimpanan array di memori
  constructor(private readonly prisma: PrismaService) {}

  // CREATE: Simpan pesanan baru ke PostgreSQL
  async create(createOrderDto: CreateOrderDto) {
    // Cek pesanan duplikat (pembeli & produk sama yang statusnya masih Diproses)
    const duplicate = await this.prisma.order.findFirst({
      where: {
        customerName: {
          equals: createOrderDto.customerName,
          mode: 'insensitive',
        },
        productName: {
          equals: createOrderDto.productName,
          mode: 'insensitive',
        },
        status: 'Diproses',
      },
    });

    if (duplicate) {
      throw new ConflictException(
        `Pesanan "${createOrderDto.productName}" untuk ${createOrderDto.customerName} sedang diproses. Mohon tunggu sebelum membuat pesanan baru.`,
      );
    }

    const qty = createOrderDto.quantity;
    const totalPrice = createOrderDto.price * qty;

    return this.prisma.order.create({
      data: {
        customerName: createOrderDto.customerName,
        productName: createOrderDto.productName,
        price: createOrderDto.price,
        quantity: qty,
        totalPrice,
        address: createOrderDto.address,
        notes: createOrderDto.notes || 'Tidak ada catatan tambahan',
        status: createOrderDto.status || 'Diproses',
        image:
          createOrderDto.image ||
          'https://images.unsplash.com/photo-1523275335684-37898b6baf30?q=80&w=600&auto=format&fit=crop',
      },
    });
  }

  // READ ALL: Ambil seluruh pesanan dari database (urutan terbaru di atas)
  async findAll() {
    return this.prisma.order.findMany({
      orderBy: { createdAt: 'desc' },
    });
  }

  // READ ONE: Ambil satu pesanan berdasarkan ID
  async findOne(id: number) {
    const order = await this.prisma.order.findUnique({
      where: { id },
    });

    if (!order) {
      throw new NotFoundException(`Pesanan dengan ID #${id} tidak ditemukan`);
    }

    return order;
  }

  // UPDATE: Perbarui alamat, catatan, atau detail pesanan di database
  async update(id: number, updateOrderDto: UpdateOrderDto) {
    const currentOrder = await this.findOne(id);

    const newQty = updateOrderDto.quantity ?? currentOrder.quantity;
    const newPrice = updateOrderDto.price ?? currentOrder.price;

    return this.prisma.order.update({
      where: { id },
      data: {
        ...updateOrderDto,
        quantity: newQty,
        price: newPrice,
        totalPrice: newPrice * newQty,
      },
    });
  }

  // DELETE: Batalkan dan hapus pesanan dari database
  async remove(id: number) {
    const existingOrder = await this.findOne(id);

    const deletedOrder = await this.prisma.order.delete({
      where: { id: existingOrder.id },
    });

    return {
      message: `Pesanan #${id} (${deletedOrder.productName}) berhasil dibatalkan`,
      deletedOrder,
    };
  }

  // QUERY LANJUTAN 1 (Poin 6): Statistik sederhana pesanan pakai count & aggregate
  async getStats() {
    const [totalOrders, diproses, dikirim, selesai, dibatalkan, summary] =
      await Promise.all([
        this.prisma.order.count(),
        this.prisma.order.count({ where: { status: 'Diproses' } }),
        this.prisma.order.count({ where: { status: 'Dikirim' } }),
        this.prisma.order.count({ where: { status: 'Selesai' } }),
        this.prisma.order.count({ where: { status: 'Dibatalkan' } }),
        this.prisma.order.aggregate({
          _sum: {
            totalPrice: true,
            quantity: true,
          },
        }),
      ]);

    return {
      totalOrders,
      totalItems: summary._sum.quantity ?? 0,
      totalSpending: summary._sum.totalPrice ?? 0,
      byStatus: {
        Diproses: diproses,
        Dikirim: dikirim,
        Selesai: selesai,
        Dibatalkan: dibatalkan,
      },
    };
  }

  // QUERY LANJUTAN 2 (Poin 6): Filter pesanan berdasarkan status & kata kunci pakai where
  async filterOrders(status?: string, keyword?: string) {
    return this.prisma.order.findMany({
      where: {
        ...(status && status !== 'Semua' ? { status } : {}),
        ...(keyword
          ? {
              OR: [
                { productName: { contains: keyword, mode: 'insensitive' } },
                { customerName: { contains: keyword, mode: 'insensitive' } },
              ],
            }
          : {}),
      },
      orderBy: { createdAt: 'desc' },
    });
  }
}
