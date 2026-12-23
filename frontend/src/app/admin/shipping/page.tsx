'use client';
import { useState } from 'react';
import { AdminShell } from '@/components/admin-shell';
import { WILAYAS } from '@/lib/dz';

export default function AdminShippingPage() {
  const [q, setQ] = useState('');
  const rows = WILAYAS.filter((w) => !q.trim() || `${w.code} ${w.name}`.includes(q.trim()));

  return (
    <AdminShell>
      <div className="mb-6">
        <h1 className="text-2xl font-extrabold">أسعار التوصيل الفعلية</h1>
        <p className="text-sm text-slate-600 mt-1">
          الأسعار المعتمدة من جدول شحن سوقلي (sawa9ly.app/shipping): توصيل للمنزل أو استلام من مكتب التوصيل، مع مدة التوصيل المتوقعة. تُطبّق في الخادم عند إنشاء الطلب.
        </p>
      </div>

      <div className="card mb-4 border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
        الولايات 50 (برج باجي مختار)، 54 (عين قزام)، 56 (جانت) غير مُسعّرة في الملف المرفق؛ يُعرض لها السعر التقديري السابق للمنزل فقط، ويُؤكد السعر الفعلي هاتفياً. هذه الصفحة للعرض، والتعديل يحتاج endpoint حفظ في الـ backend.
      </div>

      <div className="card mb-4 p-4">
        <input className="input md:max-w-xs" placeholder="ابحث عن ولاية..." value={q} onChange={(e) => setQ(e.target.value)} />
      </div>

      <div className="card overflow-auto">
        <table className="min-w-[640px] w-full text-sm">
          <thead className="bg-slate-50 text-slate-600">
            <tr>
              <th className="p-3 text-right">الولاية</th>
              <th className="p-3 text-right">الرمز</th>
              <th className="p-3 text-right">توصيل للمنزل (دج)</th>
              <th className="p-3 text-right">مكتب التوصيل (دج)</th>
              <th className="p-3 text-right">المدة المتوقعة</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((w) => (
              <tr key={w.code} className="border-t border-slate-100">
                <td className="p-3 font-medium">{w.name}</td>
                <td className="p-3" dir="ltr">{w.code}</td>
                <td className="p-3 font-medium">{w.shipping}</td>
                <td className="p-3">{w.officeShipping == null ? 'غير متوفر' : w.officeShipping}</td>
                <td className="p-3 text-slate-600">{w.eta || '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </AdminShell>
  );
}
