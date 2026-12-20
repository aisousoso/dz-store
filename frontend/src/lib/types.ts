export type Category = {
  id: string;
  slug: string;
  nameAr: string;
  nameFr: string;
  icon?: string;
};

export type Product = {
  id: string;
  name: string;
  nameFr?: string;
  slug: string;
  description?: string;
  categoryId: string;
  categoryName?: string;
  costPrice: number;
  salePrice: number;
  compareAtPrice?: number;
  stockQuantity: number;
  sku?: string;
  images: { url: string }[];
  featured?: boolean;
  tags?: string[];
};

export type OrderStatus =
  | 'PENDING_REVIEW'
  | 'CONFIRMED'
  | 'PACKED'
  | 'SHIPPED'
  | 'DELIVERED'
  | 'CANCELLED'
  | 'RETURNED';

export type Order = {
  id: string;
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  customerPhone2?: string;
  wilaya: string;
  commune: string;
  address: string;
  notes?: string;
  status: OrderStatus;
  subtotal: number;
  shippingFee: number;
  total: number;
  createdAt: string;
  items: { productId: string; productName: string; quantity: number; unitPrice: number; lineTotal: number }[];
  statusHistory: { id: string; toStatus: OrderStatus; note?: string; createdAt: string }[];
};

export type PricingRule = {
  id: string;
  name: string;
  priority: number;
  isActive: boolean;
  scope: 'global' | 'category' | 'price_range';
  categoryId?: string;
  minCost?: number;
  maxCost?: number;
  marginType: 'percent' | 'fixed';
  marginValue: number;
  minMarginDzd?: number;
  roundingTo?: number;
};
