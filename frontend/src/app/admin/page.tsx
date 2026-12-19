'use client';
import { useEffect, useState } from 'react';
import { AdminShell } from '@/components/admin-shell';
import { api, formatDzd } from '@/lib/api';
import { Package, ShoppingCart, Clock, TrendingUp, AlertTriangle } from 'lucide-react';

export default function AdminDashboard() {
  const [summary, setSummary] = useState<any>(null);
  const [health, setHealth] = useState<any>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    (async () => {
      try {
        const [s, h] = await Promise.all([api('/admin/reports/summary'), api('/health')]);
        setSummary(s);
        setHealth(h);
      } catch (e: any) {
        setError(e.message);
      }
    })();
  }, []);

  return (
    <AdminShell>
      <div className="mb-6">
        <h1 className="text-2xl font-extrabold">لوحة التحكم</h1>
        <p className="text-slate-600 text-sm">نظرة عامة على المتجر والطلبات والمورد.</p>
      </div>
      {error && <div className="card p-4 mb-4 bg-red-50 border-red-200 text-red-700 text-sm">{error}</div>}

      {health && !health.supplier?.enabled && (
        <div className="card p-4 mb-4 border-amber-200 bg-amber-50 text-amber-900 text-sm flex gap-3">
          <AlertTriangle className="size-5 flex-shrink-0 mt-0.5" />
          <div>
            <div className="font-bold">تكامل Sawa9ly غير مفعّل (آمن)</div>
            <div className="mt-1">لن يتم استيراد منتجات أو إرسال طلبات للمورد حتى ضبط API الرسمية والتحقق منها. الوضع الحالي: OFFICIAL_API_ONLY.</div>
          </div>
        </div>
      )}

      <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
        {[
          { label: 'إجمالي الطلبات', value: summary?.ordersCount ?? '-', icon: ShoppingCart },
          { label: 'بانتظار المراجعة', value: summary?.pendingCount ?? '-', icon: Clock },
          { label: 'المنتجات', value: summary?.productsCount ?? '-', icon: Package },
          { label: 'ربح تقديري', value: summary ? formatDzd(summary.estimatedProfit) : '-', icon: TrendingUp },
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
            <Row label="قاعدة البيانات" value={health?.db === 'up' ? 'متصلة' : 'غير متصلة'} ok={health?.db === 'up'} />
            <Row label="Sawa9ly مُهيأ" value={health?.supplier?.configured ? 'نعم' : 'لا'} ok={!!health?.supplier?.configured} />
            <Row label="Sawa9ly مُفعل" value={health?.supplier?.enabled ? 'نعم' : 'لا (مقصود)'} ok={!!health?.supplier?.enabled} />
            <Row label="وضع التكامل" value={health?.supplier?.mode || '-'} ok={health?.supplier?.mode === 'OFFICIAL_API_ONLY'} />
          </div>
        </div>
        <div className="card p-5">
          <h2 className="font-bold mb-3">الطلبات حسب الحالة</h2>
          <div className="space-y-2 text-sm">
            {(summary?.byStatus || []).length === 0 && <div className="text-slate-500">لا توجد بيانات بعد.</div>}
            {(summary?.byStatus || []).map((s: any) => (
              <div key={s.status} className="flex justify-between border-b border-slate-100 pb-2">
                <span>{s.status}</span>
                <span className="font-semibold">{s.count}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </AdminShell>
  );
}

function Row({ label, value, ok }: { label: string; value: string; ok: boolean }) {
  return (
    <div className="flex justify-between border-b border-slate-100 pb-2">
      <span className="text-slate-600">{label}</span>
      <span className={'font-medium ' + (ok ? 'text-green-700' : 'text-amber-700')}>{value}</span>
    </div>
  );
}
