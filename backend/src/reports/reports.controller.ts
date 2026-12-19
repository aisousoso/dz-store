import { Controller, Get, UseGuards } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { JwtAuthGuard, Roles, RolesGuard } from '../common/index.js';

@Controller('admin/reports')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN', 'STAFF')
export class ReportsController {
  constructor(private prisma: PrismaService) {}

  @Get('summary')
  async summary() {
    const [ordersCount, revenueAgg, deliveredAgg, pendingCount, productsCount, publishedCount] = await Promise.all([
      this.prisma.order.count(),
      this.prisma.order.aggregate({ _sum: { total: true, subtotal: true, shippingFee: true } }),
      this.prisma.order.aggregate({ where: { status: 'DELIVERED' }, _sum: { total: true } }),
      this.prisma.order.count({ where: { status: 'PENDING_REVIEW' } }),
      this.prisma.product.count(),
      this.prisma.product.count({ where: { isPublished: true, isActive: true } }),
    ]);

    // Profit estimate: sum(sale - cost) for delivered order items
    const deliveredItems = await this.prisma.orderItem.findMany({
      where: { order: { status: { in: ['DELIVERED', 'SHIPPED', 'SUPPLIER_CONFIRMED', 'SENT_TO_SUPPLIER'] } } },
      select: { quantity: true, unitCostPrice: true, unitSalePrice: true },
    });
    let estimatedProfit = 0;
    for (const it of deliveredItems) {
      estimatedProfit += (Number(it.unitSalePrice) - Number(it.unitCostPrice)) * it.quantity;
    }

    const byStatus = await this.prisma.order.groupBy({ by: ['status'], _count: { _all: true } });

    return {
      ordersCount,
      pendingCount,
      productsCount,
      publishedCount,
      revenue: {
        total: revenueAgg._sum.total ?? 0,
        subtotal: revenueAgg._sum.subtotal ?? 0,
        shipping: revenueAgg._sum.shippingFee ?? 0,
        deliveredTotal: deliveredAgg._sum.total ?? 0,
      },
      estimatedProfit,
      currency: 'DZD',
      byStatus: byStatus.map((s) => ({ status: s.status, count: s._count._all })),
      note: 'الأرباح تقديرية وتعتمد على أسعار التكلفة/البيع المسجلة وقت الطلب.',
    };
  }
}
