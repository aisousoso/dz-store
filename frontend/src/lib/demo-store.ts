export type DemoOrder = {
  id: string;
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  customerPhone2?: string;
  wilaya: string;
  commune: string;
  address: string;
  notes?: string;
  status: 'PENDING_REVIEW' | 'CONFIRMED' | 'PACKED' | 'SHIPPED' | 'DELIVERED' | 'CANCELLED' | 'RETURNED';
  subtotal: number;
  shippingFee: number;
  total: number;
  createdAt: string;
  items: { productId: string; productName: string; quantity: number; unitPrice: number; lineTotal: number }[];
  statusHistory: { id: string; toStatus: string; note?: string; createdAt: string }[];
};

const KEY = 'dz-demo-orders';
const SETTINGS_KEY = 'dz-demo-settings';

export function loadDemoOrders(): DemoOrder[] {
  if (typeof window === 'undefined') return [];
  try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch { return []; }
}
export function saveDemoOrders(orders: DemoOrder[]) {
  if (typeof window === 'undefined') return;
  localStorage.setItem(KEY, JSON.stringify(orders));
}
export function createDemoOrder(input: Omit<DemoOrder, 'id' | 'orderNumber' | 'createdAt' | 'status' | 'statusHistory'>): DemoOrder {
  const orders = loadDemoOrders();
  const now = new Date().toISOString();
  const order: DemoOrder = {
    ...input,
    id: 'local-' + Math.random().toString(36).slice(2, 10),
    orderNumber: 'DZ-' + Date.now().toString().slice(-8),
    createdAt: now,
    status: 'PENDING_REVIEW',
    statusHistory: [{ id: 'h1', toStatus: 'PENDING_REVIEW', note: 'تم استلام الطلب (وضع تجريبي)', createdAt: now }],
  };
  orders.unshift(order);
  saveDemoOrders(orders);
  return order;
}
export function findDemoOrder(orderNumber: string, phone: string) {
  const n = orderNumber.trim().toLowerCase();
  const p = phone.replace(/[\s-]/g, '');
  return loadDemoOrders().find((o) => o.orderNumber.toLowerCase() === n && o.customerPhone.replace(/[\s-]/g, '') === p) || null;
}

export type DemoSettings = {
  storeName: string;
  whatsapp: string;
  defaultMarginPercent: number;
  marginByCategory: Record<string, number>;
};
export const DEFAULT_SETTINGS: DemoSettings = {
  storeName: 'DZ Store',
  whatsapp: '',
  defaultMarginPercent: 35,
  marginByCategory: { beauty: 40, fashion: 35, home: 35, electronics: 15, summer: 30 },
};
export function loadSettings(): DemoSettings {
  if (typeof window === 'undefined') return DEFAULT_SETTINGS;
  try { return { ...DEFAULT_SETTINGS, ...JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}') }; } catch { return DEFAULT_SETTINGS; }
}
export function saveSettings(s: DemoSettings) {
  if (typeof window === 'undefined') return;
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(s));
}
