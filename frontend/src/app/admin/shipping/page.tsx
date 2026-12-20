'use client';
import { useMemo, useState } from 'react';
import { AdminShell } from '@/components/admin-shell';
import { WILAYAS } from '@/lib/dz';

export default function AdminShippingPage() {
  const defaults = useMemo(() => WILAYAS.map((w) => ({ name: w.name, code: w.code, fee: w.shipping })), []);
  const [q, setQ] = useState('');
  const rows = defaults.filter((w) => !q.trim() || `${w.code} ${w.name}`.includes(q.trim()));

  return (
    <AdminShell>
      <div className="mb-6">
        <h1 className="text-2xl font-extrabold">أسعار التوصيل</h1>
        <p className="text-sm text-slate-600 mt-1">الأسعار الافتراضية الحالية حسب الولاية. ربط الحفظ بقاعدة البيانات يتطلب endpoint خاص بالشحن في الـ backend.</p>
      </div>

      <div className="card mb-4 border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
        هذه الصفحة للعرض فقط حالياً حتى لا يتم حفظ إعدادات وهمية. Endpoint الشحن غير مضاف في الـ backend بعد.
      </div>

      <div className="card mb-4 p-4">
        <input className="input md:max-w-xs" placeholder="ابحث عن ولاية..." value={q} onChange={(e) => setQ(e.target.value)} />
      </div>

      <div className="card overflow-auto">
        <table className="min-w-[520px] w-full text-sm">
          <thead className="bg-slate-50 text-slate-600">
            <tr>
              <th className="p-3 text-right">الولاية</th>
              <th className="p-3 text-right">الرمز</th>
              <th className="p-3 text-right">سعر التوصيل (دج)</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((w) => (
              <tr key={w.code} className="border-t border-slate-100">
                <td className="p-3">{w.name}</td>
                <td className="p-3" dir="ltr">{w.code}</td>
                <td className="p-3 font-medium">{w.fee}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </AdminShell>
  );
}
