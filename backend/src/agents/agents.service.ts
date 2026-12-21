import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { AuditService } from '../audit/audit.service.js';
import { CatalogAgentService } from './catalog-agent.service.js';
import { OrderAgentService } from './order-agent.service.js';
import { SupportAgentService } from './support-agent.service.js';
import { ReportAgentService } from './report-agent.service.js';
import { AgentRules, DEFAULT_AGENT_RULES, normalizeAgentRules } from './agents.rules.js';

type Trigger = 'manual' | 'scheduler';

@Injectable()
export class AgentsService implements OnModuleInit, OnModuleDestroy {
  private timer: NodeJS.Timeout | null = null;
  private running = false;

  constructor(
    private prisma: PrismaService,
    private audit: AuditService,
    private catalog: CatalogAgentService,
    private orders: OrderAgentService,
    private support: SupportAgentService,
    private reports: ReportAgentService,
  ) {}

  async onModuleInit() {
    if (process.env.AGENTS_AUTORUN === 'false') return;
    let rules = DEFAULT_AGENT_RULES;
    try {
      rules = await this.getRules();
    } catch {
      // Use defaults when DB is not ready; queries will work on later runs.
    }
    this.startTimer(rules);
  }

  onModuleDestroy() {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
  }

  private startTimer(rules: AgentRules) {
    if (this.timer) clearInterval(this.timer);
    const minutes = Math.min(1440, Math.max(1, Number(rules.intervalMinutes) || 15));
    this.timer = setInterval(() => {
      void this.runAll('scheduler');
    }, minutes * 60_000);
    this.timer.unref?.();
  }

  async getRules(): Promise<AgentRules> {
    const row = await this.prisma.setting.findUnique({ where: { key: 'agents.rules' } });
    return normalizeAgentRules(row?.value);
  }

  async saveRules(input: any): Promise<AgentRules> {
    const rules = normalizeAgentRules(input);
    await this.prisma.setting.upsert({
      where: { key: 'agents.rules' },
      create: { key: 'agents.rules', value: rules as any },
      update: { value: rules as any },
    });
    await this.audit.log({
      action: 'AGENT_RULES_UPDATED',
      entityType: 'Agent',
      after: rules,
    });
    if (process.env.AGENTS_AUTORUN !== 'false') this.startTimer(rules);
    return rules;
  }

  async getStatus() {
    const [rules, lastRunRow, lastAudit] = await Promise.all([
      this.getRules(),
      this.prisma.setting.findUnique({ where: { key: 'agents.lastRun' } }),
      this.prisma.auditLog.findFirst({
        where: { action: { in: ['AGENTS_RUN', 'AGENTS_RUN_SKIPPED'] } },
        orderBy: { createdAt: 'desc' },
      }),
    ]);
    const autorun = process.env.AGENTS_AUTORUN !== 'false';
    return {
      enabled: rules.enabled && autorun,
      autorun,
      running: this.running,
      intervalMinutes: rules.intervalMinutes,
      llmEnabled: false,
      supplierDispatchAllowed: false,
      note:
        'وكلاء حتميون بالقواعد فقط: لا مفتاح ذكاء اصطناعي، لا scraping، لا إرسال للمورد، ولا بيانات تجريبية. ' +
        'الموافقة على الإرسال للمورد تظل إجراءً إدارياً منفصلاً.',
      roles: [
        {
          key: 'pricing',
          label: 'التسعير والكتالوج',
          enabled: rules.enabled && rules.pricing.autoApply,
          duty: 'يصحّح سعر البيع فقط عند خرق هامش الربح أو انحراف حاد، ويسجّل كل تعديل في سجل العمليات.',
        },
        {
          key: 'orders',
          label: 'فرز الطلبات',
          enabled: rules.enabled && rules.orders.autoApprove,
          duty: 'يتحقق من العنوان والهاتف والمبلغ والتكرار، ثم يوافق آلياً أو يضع علامة مراجعة. لا يرسل للمورد.',
        },
        {
          key: 'support',
          label: 'دعم العملاء',
          enabled: rules.enabled && rules.support.enabled,
          duty: 'يجهّز ردوداً عربية من بيانات الطلبات الحقيقية فقط، ويتركها في قائمة الردود بانتظار قناة إرسال رسمية.',
        },
        {
          key: 'reports',
          label: 'التقارير والتدقيق',
          enabled: rules.enabled && rules.reports.enabled,
          duty: 'ينتج تقرير تشغيل يومي من قاعدة البيانات ويحفظه مع تنبيهات المخزون والطلبات المعلّقة.',
        },
        {
          key: 'supplier',
          label: 'مزامنة المورد',
          enabled: false,
          duty: 'معطّل حتى تتوفر واجهة API رسمية ومفاتيح معتمدة من Sawa9ly؛ لا scraping ولا إرسال تلقائي، وأي إرسال يبقى إجراءً إدارياً منفصلاً.',
        },
      ],
      rules,
      lastRun: lastRunRow?.value ?? null,
      lastAuditAt: lastAudit?.createdAt ?? null,
    };
  }

  async getRuns() {
    return this.prisma.auditLog.findMany({
      where: { action: { startsWith: 'AGENT' } },
      orderBy: { createdAt: 'desc' },
      take: 100,
      select: { id: true, action: true, entityType: true, entityId: true, after: true, createdAt: true },
    });
  }

  async runAll(trigger: Trigger = 'manual') {
    if (this.running) {
      return { ok: false, skipped: true, reason: 'دورة سابقة لا تزال قيد التنفيذ', trigger };
    }
    this.running = true;
    const startedAt = new Date().toISOString();
    try {
      const rules = await this.getRules();
      if (!rules.enabled) {
        const result = { ok: false, skipped: true, reason: 'الوكلاء معطّلون في القواعد', trigger, startedAt };
        await this.audit.log({ action: 'AGENTS_RUN_SKIPPED', entityType: 'Agent', after: result });
        return result;
      }

      const jobs: Array<{ name: string; run: () => Promise<any> }> = [
        { name: 'pricing', run: () => this.catalog.run(rules) },
        { name: 'orders', run: () => this.orders.run(rules) },
        { name: 'support', run: () => this.support.run(rules) },
        { name: 'reports', run: () => this.reports.run(rules) },
      ];
      const results: any[] = [];
      for (const job of jobs) {
        try {
          results.push({ name: job.name, ...(await job.run()) });
        } catch (e: any) {
          const error = e?.message || String(e);
          results.push({ name: job.name, error });
          await this.audit.log({
            actorId: null,
            action: 'AGENT_RUN_ERROR',
            entityType: 'Agent',
            entityId: job.name,
            after: { error },
          });
        }
      }

      const result = { ok: true, skipped: false, trigger, startedAt, finishedAt: new Date().toISOString(), results };
      await this.prisma.setting.upsert({
        where: { key: 'agents.lastRun' },
        create: { key: 'agents.lastRun', value: result as any },
        update: { value: result as any },
      });
      await this.audit.log({ action: 'AGENTS_RUN', entityType: 'Agent', after: { trigger, results } });
      return result;
    } finally {
      this.running = false;
    }
  }
}
