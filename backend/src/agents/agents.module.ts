import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module.js';
import { AuditModule } from '../audit/audit.module.js';
import { OrdersModule } from '../orders/orders.module.js';
import { AgentsController } from './agents.controller.js';
import { AgentsService } from './agents.service.js';
import { CatalogAgentService } from './catalog-agent.service.js';
import { OrderAgentService } from './order-agent.service.js';
import { SupportAgentService } from './support-agent.service.js';
import { ReportAgentService } from './report-agent.service.js';

@Module({
  imports: [PrismaModule, AuditModule, OrdersModule],
  controllers: [AgentsController],
  providers: [AgentsService, CatalogAgentService, OrderAgentService, SupportAgentService, ReportAgentService],
  exports: [AgentsService],
})
export class AgentsModule {}
