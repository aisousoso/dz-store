'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { AdminShell } from '@/components/admin-shell';
import { api, formatDzd } from '@/lib/api';
import {
  Package, ShoppingCart, Clock, TrendingUp, ArrowLeft, Plus, FolderTree,
  Truck, Share2, Bot, CheckCircle2, AlertCircle, RefreshCw, Eye, Globe
} from 'lucide-react';

type Summary = {
  ordersCount: number;
  pendingCount: number;
  deliveredCount: number;
  productsCount: number;
  revenue: number;
  estimatedProfit: number;
};

type Order = {
  id: string;
  orderNumber: string;
  customerName: string;
  total: number | string;
  status: string;
  createdAt: string;
};

const STATUS_LABELS: Record<string, string> = {
  PENDING_REVIEW: 'قيد المراجعة',
  APPROVED: 'مؤكد',
  REJECTED: 'مرفوض',
  SHIPPED: 'تم الشحن',
  DELIVERED: 'تم التسليم',
  CANCELLED: 'ملغي',
  FAILED: 'فشل',
};

const STATUS_STYLES: Record<string, string> = {
  PENDING_REVIEW: 'bg-amber-100 text-amber-800',
  APPROVED: 'bg-blue-100 text-blue-800',
  REJECTED: 'bg-red-100 text-red-700',
  SHIPPED: 'bg-indigo-100 text-indigo-800',
  DELIVERED: 'bg-green-100 text-green-800',
  CANCELLED: 'bg-slate-100 text-slate-700',
  FAILED: 'bg-red-100 text-red-700',
};

export default function AdminDashboard() {
  const [summary, setSummary] = useState<Summary | null>(null);
  const [health, setHealth] = useState<any>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const [s, h, o] = await Promise.all([
        api<Summary>('/admin/reports/summary'),
        api<any>('/health').catch(() => null),
        api<{ items: Order[] }>('/admin/orders?limit=6').catch(() => ({ items: [] })),
      ]);
      setSummary(s);
      setHealth(h);
      setOrders(Array.isArray(o?.items) ? o.items : []);
    } catch (e: any) {
      setError(e.message || 'تعذر تحميل بيانات لوحة التحكم.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { void load(); }, []);

  const stats = [
    { label: 'إجمالي الطلبات', value: summary?.ordersCount ?? '—', icon: ShoppingCart, color: 'bg-teal-50 text-teal-700', href: '/admin/orders' },
    { label: 'بانتظار المراجعة', value: summary?.pendingCount ?? '—', icon: Clock, color: 'bg-amber-50 text-amber-700', href: '/admin/orders' },
    { label: 'المنتجات', value: summary?.productsCount ?? '—', icon: Package, color: 'bg-blue-50 text-blue-700', href: '/admin/products' },
    { label: 'الإيراد (غير الملغي)', value: summary ? formatDzd(summary.revenue) : '—', icon: TrendingUp, color: 'bg-emerald-50 text-emerald-700', href: '/admin/orders' },
  ];

  const quickLinks = [
    { href: '/admin/orders', label: 'الطلبات', desc: 'مراجعة وتأكيد الطلبات', icon: ShoppingCart },
    { href: '/admin/products', label: 'المنتجات', desc: 'الأسعار، المخزون، الصور', icon: Package },
    { href: '/admin/categories', label: 'التصنيفات', desc: 'تنظيم فئات المنتجات', icon: FolderTree },
    { href: '/admin/shipping', label: 'أسعار التوصيل', desc: 'أسعار الولايات', icon: Truck },
    { href: '/admin/marketing', label: 'التسويق', desc: 'روابط ونصوص ترويجية', icon: Share2 },
    { href: '/admin/landing', label: 'صفحة هبوط', desc: 'إنشاء صفحة هبوط عبر Google Sites', icon: Globe },
    { href: '/admin/agents', label: 'وكلاء المتجر', desc: 'الأتمتة والتقارير', icon: Bot },
  ];

  return (
    <AdminShell>
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-extrabold text-slate-900">لوحة التحكم</h1>
          <p className="text-slate-600 text-sm mt-1">نظرة سريعة على المتجر والطلبات والمنتجات.</p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <button className="btn btn-outline gap-2" onClick={() => void load()} disabled={loading}>
            <RefreshCw className={`size-4 ${loading ? 'animate-spin' : ''}`} /> تحديث
          </button>
          <Link href="/admin/products" className="btn btn-primary gap-2"><Plus className="size-4" /> إدارة المنتجات</Link>
        </div>
      </div>

      {error && <div className="card p-4 mb-4 bg-red-50 border-red-200 text-red-700 text-sm">{error}</div>}

      <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
        {stats.map((c) => (
          <Link key={c.label} href={c.href} className="card p-5 hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm text-slate-600">{c.label}</span>
              <div className={`size-10 rounded-xl flex items-center justify-center ${c.color}`}>
                <c.icon className="size-5" />
              </div>
            </div>
            <div className="text-2xl font-extrabold text-slate-900">{c.value}</div>
          </Link>
        ))}
      </div>

      <div className="grid xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2 space-y-6">
          <div className="card overflow-hidden">
            <div className="p-4 border-b border-slate-200 flex items-center justify-between gap-3">
              <div>
                <h2 className="font-bold text-slate-900">آخر الطلبات</h2>
                <p className="text-xs text-slate-500 mt-0.5">أحدث الطلبات الواردة إلى المتجر</p>
              </div>
              <Link href="/admin/orders" className="text-sm font-semibold text-teal-700 hover:underline inline-flex items-center gap-1">
                عرض الكل <ArrowLeft className="size-4" />
              </Link>
            </div>
            <div className="overflow-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 text-slate-600">
                  <tr>
                    <th className="text-right p-3">الطلب</th>
                    <th className="text-right p-3">الزبون</th>
                    <th className="text-right p-3">الإجمالي</th>
                    <th className="text-right p-3">الحالة</th>
                    <th className="text-right p-3">التاريخ</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map((o) => (
                    <tr key={o.id} className="border-t border-slate-100 hover:bg-slate-50">
                      <td className="p-3 font-medium">
                        <Link href="/admin/orders" className="hover:text-teal-700">{o.orderNumber}</Link>
                      </td>
                      <td className="p-3 text-slate-700">{o.customerName}</td>
                      <td className="p-3">{formatDzd(o.total)}</td>
                      <td className="p-3">
                        <span className={`inline-flex px-2.5 py-1 rounded-full text-xs font-semibold ${STATUS_STYLES[o.status] || 'bg-slate-100 text-slate-700'}`}>
                          {STATUS_LABELS[o.status] || o.status}
                        </span>
                      </td>
                      <td className="p-3 text-slate-500 text-xs whitespace-nowrap">{new Date(o.createdAt).toLocaleString('ar-DZ')}</td>
                    </tr>
                  ))}
                  {!loading && orders.length === 0 && (
                    <tr><td className="p-8 text-center text-slate-500" colSpan={5}>لا توجد طلبات بعد.</td></tr>
                  )}
                  {loading && orders.length === 0 && (
                    <tr><td className="p-8 text-center text-slate-500" colSpan={5}>جارٍ التحميل...</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div className="card p-5">
            <h2 className="font-bold text-slate-900 mb-4">الوصول السريع</h2>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {quickLinks.map((item) => (
                <Link key={item.href} href={item.href} className="flex items-start gap-3 rounded-xl border border-slate-200 p-4 hover:border-teal-200 hover:bg-teal-50/40 transition-colors">
                  <div className="size-10 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
                    <item.icon className="size-5" />
                  </div>
                  <div>
                    <div className="font-semibold text-slate-900 text-sm">{item.label}</div>
                    <div className="text-xs text-slate-500 mt-1 leading-5">{item.desc}</div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <div className="card p-5">
            <h2 className="font-bold text-slate-900 mb-4">حالة النظام</h2>
            <div className="space-y-3 text-sm">
              <StatusRow label="واجهة المتجر" value="تعمل" ok={true} />
              <StatusRow label="قاعدة البيانات" value={health?.db === 'up' ? 'متصلة' : 'غير متصلة'} ok={health?.db === 'up'} />
              <StatusRow label="API الخادم" value={health?.status === 'ok' ? 'متاح' : 'غير متاح'} ok={health?.status === 'ok'} />
            </div>
            <div className="mt-4 pt-4 border-t border-slate-100">
              <Link href="/" target="_blank" className="inline-flex items-center gap-2 text-sm font-semibold text-teal-700 hover:underline">
                <Eye className="size-4" /> فتح واجهة المتجر
              </Link>
            </div>
          </div>

          <div className="card p-5">
            <h2 className="font-bold text-slate-900 mb-3">ملخص سريع</h2>
            <div className="space-y-3 text-sm">
              <div className="flex justify-between gap-3 border-b border-slate-100 pb-2">
                <span className="text-slate-600">طلبات مُسلّمة</span>
                <span className="font-semibold">{summary?.deliveredCount ?? '—'}</span>
              </div>
              <div className="flex justify-between gap-3 border-b border-slate-100 pb-2">
                <span className="text-slate-600">الإيراد</span>
                <span className="font-semibold">{summary ? formatDzd(summary.revenue) : '—'}</span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-slate-600">الربح التقديري</span>
                <span className="font-semibold text-green-700">{summary ? formatDzd(summary.estimatedProfit) : '—'}</span>
              </div>
            </div>
          </div>

          <div className="card p-5 bg-slate-900 text-white">
            <h2 className="font-bold mb-2">نصيحة تشغيل</h2>
            <p className="text-sm text-slate-300 leading-7">
              راجع الطلبات المعلقة أولاً، ثم تأكد من أسعار ومخزون المنتجات المنشورة وصور ووصف كل منتج قبل الترويج.
            </p>
            <Link href="/admin/orders" className="btn bg-white text-slate-900 hover:bg-slate-100 mt-4 w-full">
              مراجعة الطلبات
            </Link>
          </div>
        </div>
      </div>
    </AdminShell>
  );
}

function StatusRow({ label, value, ok }: { label: string; value: string; ok: boolean }) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-3 last:border-0 last:pb-0">
      <span className="text-slate-600">{label}</span>
      <span className={`inline-flex items-center gap-1.5 font-medium ${ok ? 'text-green-700' : 'text-amber-700'}`}>
        {ok ? <CheckCircle2 className="size-4" /> : <AlertCircle className="size-4" />}
        {value}
      </span>
    </div>
  );
}
