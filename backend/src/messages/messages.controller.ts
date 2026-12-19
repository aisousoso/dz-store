import { Body, Controller, Get, Post, Query, UseGuards } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { JwtAuthGuard, Roles, RolesGuard, CurrentUser } from '../common/index.js';

@Controller('admin/messages')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN', 'STAFF')
export class MessagesController {
  constructor(private prisma: PrismaService) {}

  @Get()
  list(@Query('orderId') orderId?: string) {
    return this.prisma.message.findMany({
      where: orderId ? { orderId } : {},
      orderBy: { createdAt: 'desc' },
      take: 200,
      include: { author: { select: { id: true, name: true } }, order: { select: { id: true, orderNumber: true } } },
    });
  }

  @Post()
  async create(@Body() body: any, @CurrentUser() user: any) {
    return this.prisma.message.create({
      data: {
        orderId: body.orderId || null,
        direction: body.direction || 'INTERNAL',
        channel: body.channel || 'NOTE',
        to: body.to || null,
        subject: body.subject || null,
        body: body.body,
        status: body.channel === 'NOTE' || body.channel === 'SYSTEM' ? 'SENT' : 'PENDING',
        authorId: user.id,
        meta: body.meta ?? undefined,
      },
    });
  }
}
