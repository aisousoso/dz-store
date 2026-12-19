import { BadRequestException, Injectable } from '@nestjs/common';
import axios, { AxiosInstance } from 'axios';
import { PrismaService } from '../prisma/prisma.service.js';
import { AuditService } from '../audit/audit.service.js';

export type SupplierProduct = {
  supplierProductId: string;
  name: string;
  description?: string;
  costPrice: number;
  stockQuantity: number;
  images?: string[];
  supplierUrl?: string;
  supplierSku?: string;
  categoryName?: string;
  raw?: any;
};

/**
 * Sawa9ly integration (OFFICIAL API ONLY).
 *
 * IMPORTANT:
 * - Do NOT assume Sawa9ly API endpoints/contract before verification with Sawa9ly.
 * - Do NOT scrape or automate the website in unauthorized ways.
 * - This adapter is a configurable placeholder that becomes active only when
 *   official API credentials/endpoints are confirmed and provided via env.
 */
@Injectable()
export class SupplierService {
  private client: AxiosInstance | null = null;

  constructor(private prisma: PrismaService, private audit: AuditService) {}

  private isConfigured() {
    return !!(process.env.SAWA9LY_API_BASE_URL && process.env.SAWA9LY_API_KEY);
  }

  isEnabled() {
    return process.env.SAWA9LY_ENABLED === 'true' && this.isConfigured();
  }

  private getClient() {
    if (!this.isConfigured()) {
      throw new BadRequestException(
        'تكامل Sawa9ly غير مُعد. يجب ضبط بيانات API الرسمية (SAWA9LY_API_BASE_URL/KEY) بعد التحقق من توفرها من Sawa9ly. لا يتم استخدام أي scraping.',
      );
    }
    if (!this.client) {
      this.client = axios.create({
        baseURL: process.env.SAWA9LY_API_BASE_URL,
        timeout: 20000,
        headers: {
          Authorization: `Bearer ${process.env.SAWA9LY_API_KEY}`,
          'Content-Type': 'application/json',
          'X-Store-Client': 'dz-store',
        },
      });
    }
    return this.client;
  }

  /**
   * NOTE: Endpoint/shape MUST be confirmed with Sawa9ly before production use.
   * Expected (to confirm): GET /products
   */
  async fetchProducts(): Promise<SupplierProduct[]> {
    if (!this.isEnabled()) {
      throw new BadRequestException(
        'مزامنة Sawa9ly متوقفة (SAWA9LY_ENABLED=false) أو بيانات API غير مكتملة. لن يتم جلب أي بيانات غير حقيقية.',
      );
    }
    const client = this.getClient();
    const res = await client.get('/products');
    const payload = res.data;
    const list = Array.isArray(payload) ? payload : payload?.data || [];
    return list.map(this.normalizeProduct);
  }

  /**
   * NOTE: Endpoint/shape MUST be confirmed with Sawa9ly before production use.
   * Expected (to confirm): GET /products/:id
   */
  async fetchProductById(supplierProductId: string): Promise<SupplierProduct | null> {
    if (!this.isEnabled()) throw new BadRequestException('Sawa9ly API not enabled/configured.');
    const client = this.getClient();
    const res = await client.get(`/products/${encodeURIComponent(supplierProductId)}`);
    const p = res.data?.data || res.data;
    return p ? this.normalizeProduct(p) : null;
  }

  /**
   * NOTE: Official endpoint/contract must be confirmed with Sawa9ly.
   * Sends an order ONLY after admin approval (enforced in Orders flow).
   * Expected (to confirm): POST /orders
   */
  async createSupplierOrder(order: any) {
    if (!this.isEnabled()) {
      throw new BadRequestException(
        'لا يمكن إرسال الطلب للمورد: تكامل Sawa9ly API غير مُفعل/غير مُعد. العملية تتطلب API رسمية موثقة من المورد.',
      );
    }
    const client = this.getClient();
    const body = {
      externalOrderId: order.orderNumber,
      customer: {
        name: order.customerName,
        phone: order.customerPhone,
        phone2: order.customerPhone2,
        wilaya: order.wilaya,
        commune: order.commune,
        address: order.address,
        notes: order.notes,
      },
      items: order.items.map((i: any) => ({
        supplierProductId: i.supplierProductId,
        quantity: i.quantity,
      })),
      cod: {
        amount: Number(order.total),
        currency: order.currency || 'DZD',
      },
      meta: { source: 'dz-store' },
    };

    const res = await client.post('/orders', body);
    const data = res.data?.data || res.data || {};
    return {
      supplierOrderId: data.id?.toString?.() || data.orderId?.toString?.() || null,
      status: data.status || 'submitted',
      raw: data,
    };
  }

  /**
   * NOTE: Endpoint/shape MUST be confirmed with Sawa9ly before production use.
   * Expected (to confirm): GET /orders/:id
   */
  async getSupplierOrderStatus(supplierOrderId: string) {
    if (!this.isEnabled()) throw new BadRequestException('Sawa9ly API not enabled/configured.');
    const client = this.getClient();
    const res = await client.get(`/orders/${encodeURIComponent(supplierOrderId)}`);
    const data = res.data?.data || res.data || {};
    return { status: data.status || null, raw: data };
  }

  private normalizeProduct = (p: any): SupplierProduct => {
    // Defensive normalization because real Sawa9ly schema is unknown until verified.
    const id = p.id ?? p.productId ?? p.supplierProductId ?? p.sku;
    return {
      supplierProductId: String(id),
      name: p.name ?? p.title ?? 'منتج بدون اسم',
      description: p.description ?? p.desc ?? undefined,
      costPrice: Number(p.price ?? p.costPrice ?? p.wholesalePrice ?? 0),
      stockQuantity: Number(p.stock ?? p.stockQuantity ?? p.quantity ?? 0),
      images: Array.isArray(p.images) ? p.images : p.image ? [p.image] : [],
      supplierUrl: p.url ?? p.productUrl ?? undefined,
      supplierSku: p.sku ? String(p.sku) : undefined,
      categoryName: p.category?.name ?? p.categoryName ?? undefined,
      raw: p,
    };
  };

  async getIntegrationStatus() {
    return {
      configured: this.isConfigured(),
      enabled: this.isEnabled(),
      mode: 'OFFICIAL_API_ONLY',
      baseUrlSet: !!process.env.SAWA9LY_API_BASE_URL,
      apiKeySet: !!process.env.SAWA9LY_API_KEY,
      note:
        'لم يتم افتراض وجود API لـ Sawa9ly. يلزم تأكيد الوثائق الرسمية ونقاط النهاية قبل التفعيل. ممنوع scraping أو أي محاكاة غير مصرّح بها.',
    };
  }
}
