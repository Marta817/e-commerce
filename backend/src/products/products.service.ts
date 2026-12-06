import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateProductDto } from './dto/create-product.dto.js';
import { UpdateProductDto } from './dto/update-product.dto.js';

@Injectable()
export class ProductsService {
  // Inject PrismaService menggantikan array in-memory produk
  constructor(private readonly prisma: PrismaService) {}

  // CREATE: Tambah produk baru ke database
  async create(createProductDto: CreateProductDto) {
    const existing = await this.prisma.product.findFirst({
      where: {
        name: {
          equals: createProductDto.name.trim(),
          mode: 'insensitive',
        },
      },
    });

    if (existing) {
      throw new ConflictException(
        `Produk dengan nama "${createProductDto.name}" sudah terdaftar`,
      );
    }

    return this.prisma.product.create({
      data: {
        name: createProductDto.name.trim(),
        price: createProductDto.price,
        category: createProductDto.category,
        stock: createProductDto.stock,
        description:
          createProductDto.description ??
          'Produk pilihan Storeku dengan kualitas terbaik dan cocok untuk kebutuhan sehari-hari.',
        isAvailable:
          createProductDto.isAvailable ?? createProductDto.stock > 0,
        image:
          createProductDto.image ||
          'https://images.unsplash.com/photo-1523275335684-37898b6baf30?q=80&w=600&auto=format&fit=crop',
      },
    });
  }

  // READ ALL: Ambil seluruh produk dari database
  async findAll() {
    return this.prisma.product.findMany({
      orderBy: { id: 'asc' },
    });
  }

  // READ ONE: Ambil satu produk berdasarkan ID
  async findOne(id: number) {
    const product = await this.prisma.product.findUnique({
      where: { id },
    });

    if (!product) {
      throw new NotFoundException(`Produk dengan ID #${id} tidak ditemukan`);
    }

    return product;
  }

  // UPDATE: Perbarui data produk di database
  async update(id: number, updateProductDto: UpdateProductDto) {
    const currentProduct = await this.findOne(id);

    // Cek konflik nama jika nama diubah
    if (
      updateProductDto.name &&
      updateProductDto.name.trim().toLowerCase() !==
        currentProduct.name.trim().toLowerCase()
    ) {
      const conflict = await this.prisma.product.findFirst({
        where: {
          id: { not: id },
          name: {
            equals: updateProductDto.name.trim(),
            mode: 'insensitive',
          },
        },
      });

      if (conflict) {
        throw new ConflictException(
          `Produk dengan nama "${updateProductDto.name}" sudah digunakan oleh produk lain`,
        );
      }
    }

    const isAvailable =
      updateProductDto.isAvailable !== undefined
        ? updateProductDto.isAvailable
        : updateProductDto.stock !== undefined
          ? updateProductDto.stock > 0
          : currentProduct.isAvailable;

    return this.prisma.product.update({
      where: { id },
      data: {
        ...updateProductDto,
        name: updateProductDto.name?.trim(),
        isAvailable,
      },
    });
  }

  // DELETE: Hapus produk berdasarkan ID
  async remove(id: number) {
    await this.findOne(id);

    const deletedProduct = await this.prisma.product.delete({
      where: { id },
    });

    return {
      message: `Produk "${deletedProduct.name}" berhasil dihapus`,
      deletedProduct,
    };
  }
}
