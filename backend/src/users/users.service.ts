import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class UsersService {
  constructor(private prisma: PrismaService) {}

  findByEmail(email: string) {
    return this.prisma.user.findUnique({ where: { email } });
  }

  findById(id: string) {
    return this.prisma.user.findUnique({ where: { id } });
  }

  create(data: any) {
    return this.prisma.user.create({ data });
  }

  list() {
    return this.prisma.user.findMany({
      orderBy: { createdAt: 'desc' },
      select: { id: true, name: true, email: true, phone: true, role: true, isActive: true, createdAt: true },
    });
  }

  async setRole(id: string, role: 'ADMIN' | 'STAFF' | 'CUSTOMER') {
    const u = await this.findById(id);
    if (!u) throw new NotFoundException('User not found');
    return this.prisma.user.update({ where: { id }, data: { role }, select: { id: true, name: true, email: true, role: true } });
  }
}
