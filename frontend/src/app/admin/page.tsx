'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { AdminShell } from '@/components/admin-shell';
import { api, formatDzd, DEMO_MODE } from '@/lib/api';
import { loadDemoOrders } from '@/lib/demo-store';
import { DEMO_PRODUCTS } from '@/lib/demo-data';
import { Package, ShoppingCart, Clock, TrendingUp, AlertTriangle, ArrowLeft } from 'lucide-react';

export default function AdminDashboard() {
  const [summary, setSummary] = useState<any>(null);
  const [health, setHealth] = useState<any>(null);
  const [error, setError] = useState('');
  const [localStats, setLocalStats] = useState<any>(null);

  useEffect(() => {
    (async () => {
      if (DEMO_MODE) {
        const orders = loadDemoOrders();
        const pending = orders.filter((o) => o.status === 'PENDING_REVIEW' || o.status === 'CONFIRMED').length;
        const revenue = orders.filter((o) => o.status !== 'CANCELLED' && o.status !== 'RETURNED').reduce((s,o)=>s+o.total,0);
        setLocalStats({ ordersCount: orders.length, pendingCount: pending, productsCount: DEMO_PRODUCTS.length, revenue });
      }

      try {
        const [s, h] = await Promise.all([api('/admin/reports/summary'), api('/health')]);
        setSummary(s);
        setHealth(h);
      } catch (e: any) {
        setError(DEMO_MODE ? '' : e.message);
      }
    })();
  }, []);

  const stats = summary || localStats;

  return (
    <AdminShell>
      <div className="mb-6 flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-extrabold">لوحة التحكم</h1>
          <p className="text-slate-600 text-sm">نظرة سريعة على المتجر والطلبات.</p>
        </div>
        <div className="flex gap-2">
          {DEMO_MODE && <Link href="/admin/pricing" className="btn btn-primary">محرك التسعير التجريبي</Link>}
          <Link href="/admin/orders" className="btn btn-outline">الطلبات</Link>
        </div>
      </div>
      {error && <div className="card p-4 mb-4 bg-red-50 border-red-200 text-red-700 text-sm">{error}</div>}
      {DEMO_MODE && ( 
        <div className="card p-4 mb-4 border-blue-200 bg-blue-50 text-blue-900 text-sm">
          <span className="font-bold">وضع تجريبي:</span> الواجهة تعمل ببيانات محلية (localStorage) حتى يتم ربط الـ API الخلفي. يمكنك تجربة الطلبات، التتبع، ومحرك التسعير الآن.
        </div>
      )}

      {health && !health.supplier?.enabled && (
        <div className="card p-4 mb-4 border-amber-200 bg-amber-50 text-amber-900 text-sm flex gap-3">
          <AlertTriangle className="size-5 flex-shrink-0 mt-0.5" />
          <div>
            <div className="font-bold">تكامل المورد غير مفعّل</div>
            <div className="mt-1">للمزامنة التلقائية يلزم إعداد API المورد الرسمي (بدون scraping). الوضع الحالي: OFFICIAL_API_ONLY.</div>
          </div>
        </div>
      )}

      <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
        {[
          { label: 'إجمالي الطلبات', value: stats?.ordersCount ?? '-', icon: ShoppingCart },
          { label: 'طلبات بانتظار التأكيد', value: stats?.pendingCount ?? '-', icon: Clock },
          { label: 'المنتجات', value: stats?.productsCount ?? (DEMO_MODE ? DEMO_PRODUCTS.length : '-'), icon: Package },
          { label: 'الإيراد (محلي/تقديري)', value: stats?.revenue != null ? formatDzd(stats.revenue) : (summary ? formatDzd(summary.estimatedProfit) : '-'), icon: TrendingUp },
        ].map((c) => (
          <div key={c.label} className="card p-5">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm text-slate-600">{c.label}</span>
              <c.icon className="size-5 text-teal-700" />
            </div>
            <div className="text-2xl font-extrabold">{c.value}</div>
          </div>
        ))}
      </div>

      <div className="grid lg:grid-cols-2 gap-4">
        <div className="card p-5">
          <h2 className="font-bold mb-3">حالة النظام</h2>
          <div className="space-y-2 text-sm">
            <Row label="واجهة المتجر" value="تعمل" ok={true} />
            <Row label="وضع البيانات" value={DEMO_MODE ? 'تجريبي محلي' : 'API'} ok={true} />
            <Row label="قاعدة البيانات" value={health?.db === 'up' ? 'متصلة' : DEMO_MODE ? 'غير متصلة (وضع تجريبي)' : 'غير متاحة'} ok={health?.db === 'up' || DEMO_MODE} />
            <Row label="تكامل المورد" value={health?.supplier?.enabled ? 'مفعّل' : 'غير مفعّل'} ok={!!health?.supplier?.enabled} />
          </div>
        </div>
        <div className="card p-5">
          <h2 className="font-bold mb-3">خطوات الإطلاق التالية</h2>
          <ul className="space-y-2 text-sm text-slate-700 list-disc pr-5 leading-7">
            <li>ربط Backend (NestJS + PostgreSQL) وتفعيل API الطلبات/المنتجات.</li>
            <li>إعداد قواعد التسعير حسب الفئة والهامش.</li>
            <li>ربط شركة شحن (Yalidine/ZR Express) لإصدار البوليصة.</li>
            <li>تفعيل تأكيد الطلبات عبر WhatsApp.</li>
            <li>إضافة API المورد للمزامنة الآمنة (بدون scraping).</li>
          </ul>
          <Link href="/products" className="inline-flex items-center gap-1 text-teal-700 font-semibold text-sm mt-3 hover:underline">عرض واجهة المتجر <ArrowLeft className="size-4"/></Link>
        </div>
      </div>
    </AdminShell>
  );
}

function Row({ label, value, ok }: { label: string; value: string; ok: boolean }) {
  return (
    <div className="flex justify-between border-b border-slate-100 pb-2 gap-3">
      <span className="text-slate-600">{label}</span>
      <span className={'font-medium ' + (ok ? 'text-green-700' : 'text-amber-700')}>{value}</span>
    </div>
  );
}
