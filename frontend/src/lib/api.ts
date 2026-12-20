export function formatDzd(value: number | string) {
  const n = Number(value || 0);
  return new Intl.NumberFormat('ar-DZ').format(n) + ' دج';
}

export const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api';
// Demo data must be explicitly opted into; production defaults to real API only.
export const DEMO_MODE = process.env.NEXT_PUBLIC_DEMO_MODE === 'true';

export async function api<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
    cache: 'no-store',
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = (data && (data.message || data.error)) || 'حدث خطأ';
    throw new Error(Array.isArray(msg) ? msg.join(', ') : msg);
  }
  return data as T;
}

export type MarginType = 'percent' | 'fixed';
export type PricingRuleInput = {
  scope: 'global' | 'category' | 'price_range';
  categoryId?: string;
  minCost?: number;
  maxCost?: number;
  marginType: MarginType;
  marginValue: number;
  minMarginDzd?: number;
  roundingTo?: number;
};

export function computeSalePrice(cost: number, rule: PricingRuleInput): number {
  let margin = rule.marginType === 'percent' ? cost * (rule.marginValue / 100) : rule.marginValue;
  if (rule.minMarginDzd != null) margin = Math.max(margin, rule.minMarginDzd);
  let sale = cost + margin;
  sale = Math.max(sale, cost + 1);
  const roundTo = rule.roundingTo ?? 50;
  return Math.ceil(sale / roundTo) * roundTo;
}
