/**
 * Deterministic rules for the store agents.
 *
 * These agents deliberately do NOT use an LLM and do NOT contact Sawa9ly.
 * Every action is reproducible, auditable and constrained by numeric limits.
 */
export type AgentRules = {
  enabled: boolean;
  intervalMinutes: number;
  pricing: {
    autoApply: boolean;
    minProfitDzd: number;
    maxChangePercent: number;
  };
  orders: {
    autoApprove: boolean;
    minReviewMinutes: number;
    minAddressLength: number;
    maxOrdersPerPhone24h: number;
    maxTotalDzd: number;
    maxItems: number;
  };
  support: {
    enabled: boolean;
    maxRepliesPerRun: number;
  };
  reports: {
    enabled: boolean;
    lowStockThreshold: number;
  };
};

export const DEFAULT_AGENT_RULES: AgentRules = {
  enabled: true,
  intervalMinutes: 15,
  pricing: {
    autoApply: true,
    minProfitDzd: 100,
    maxChangePercent: 30,
  },
  orders: {
    autoApprove: true,
    minReviewMinutes: 2,
    minAddressLength: 10,
    maxOrdersPerPhone24h: 5,
    maxTotalDzd: 500000,
    maxItems: 10,
  },
  support: {
    enabled: true,
    maxRepliesPerRun: 20,
  },
  reports: {
    enabled: true,
    lowStockThreshold: 5,
  },
};

export function normalizeAgentRules(input: any): AgentRules {
  const source = input && typeof input === 'object' ? input : {};
  const num = (value: any, fallback: number, min: number, max: number) => {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? Math.min(max, Math.max(min, parsed)) : fallback;
  };
  return {
    enabled: source.enabled === undefined ? DEFAULT_AGENT_RULES.enabled : !!source.enabled,
    intervalMinutes: num(source.intervalMinutes, DEFAULT_AGENT_RULES.intervalMinutes, 1, 1440),
    pricing: {
      autoApply:
        source.pricing?.autoApply === undefined
          ? DEFAULT_AGENT_RULES.pricing.autoApply
          : !!source.pricing.autoApply,
      minProfitDzd: num(source.pricing?.minProfitDzd, DEFAULT_AGENT_RULES.pricing.minProfitDzd, 0, 1000000),
      maxChangePercent: num(source.pricing?.maxChangePercent, DEFAULT_AGENT_RULES.pricing.maxChangePercent, 1, 100),
    },
    orders: {
      autoApprove:
        source.orders?.autoApprove === undefined
          ? DEFAULT_AGENT_RULES.orders.autoApprove
          : !!source.orders.autoApprove,
      minReviewMinutes: num(source.orders?.minReviewMinutes, DEFAULT_AGENT_RULES.orders.minReviewMinutes, 0, 1440),
      minAddressLength: num(source.orders?.minAddressLength, DEFAULT_AGENT_RULES.orders.minAddressLength, 1, 500),
      maxOrdersPerPhone24h: num(
        source.orders?.maxOrdersPerPhone24h,
        DEFAULT_AGENT_RULES.orders.maxOrdersPerPhone24h,
        1,
        100,
      ),
      maxTotalDzd: num(source.orders?.maxTotalDzd, DEFAULT_AGENT_RULES.orders.maxTotalDzd, 1000, 10000000),
      maxItems: num(source.orders?.maxItems, DEFAULT_AGENT_RULES.orders.maxItems, 1, 100),
    },
    support: {
      enabled: source.support?.enabled === undefined ? DEFAULT_AGENT_RULES.support.enabled : !!source.support.enabled,
      maxRepliesPerRun: num(source.support?.maxRepliesPerRun, DEFAULT_AGENT_RULES.support.maxRepliesPerRun, 1, 200),
    },
    reports: {
      enabled: source.reports?.enabled === undefined ? DEFAULT_AGENT_RULES.reports.enabled : !!source.reports.enabled,
      lowStockThreshold: num(source.reports?.lowStockThreshold, DEFAULT_AGENT_RULES.reports.lowStockThreshold, 0, 1000),
    },
  };
}
