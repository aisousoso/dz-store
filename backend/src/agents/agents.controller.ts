import { Body, Controller, Get, Post, Put, UseGuards } from '@nestjs/common';
import { AgentsService } from './agents.service.js';
import { JwtAuthGuard, Roles, RolesGuard } from '../common/index.js';

@Controller('admin/agents')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN')
export class AgentsController {
  constructor(private agents: AgentsService) {}

  @Get()
  status() {
    return this.agents.getStatus();
  }

  @Get('runs')
  runs() {
    return this.agents.getRuns();
  }

  @Get('rules')
  rules() {
    return this.agents.getRules();
  }

  @Put('rules')
  saveRules(@Body() body: any) {
    return this.agents.saveRules(body);
  }

  @Post('run')
  run() {
    return this.agents.runAll('manual');
  }
}
