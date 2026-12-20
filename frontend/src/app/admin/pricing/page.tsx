'use client';
import { AdminShell } from '@/components/admin-shell';
import { DEMO_MODE } from '@/lib/api';
import { CATEGORIES } from '@/lib/dz';

export default function AdminPricingPage() {
  return (
    <AdminShell>
      <div className="mb-6">
        <h1 className="text-2xl font-extrabold">محرك التسعير</h1>
        <p className="text-sm text-slate-600 mt-1">تسعير المنتجات الفعلي يتم من صفحة المنتجات أو عبر مزامنة المورد الرسمية.</p>
      </div>

      {!DEMO_MODE ? (
        <div className="card p-6 space-y-4">
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900 leading-7">
            تم تعطيل محرك التسعير التجريبي في وضع الإنتاج. عدّل تكلفة المنتج وسعر البيع والمخزون من صفحة <strong>المنتجات</strong> ليتم حفظها في قاعدة البيانات.
          </div>
          <div>
            <div className="font-medium mb-3">الفئات المعتمدة</div>
            <div className="flex flex-wrap gap-2">
              {CATEGORIES.map((c) => (
                <span key={c.id} className="badge bg-slate-100 text-slate-700">{c.icon} {c.nameAr}</span>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className="card p-6 text-sm text-slate-700">الوضع التجريبي مفعّل. استخدم صفحة المنتجات/الإعدادات حسب الحاجة.</div>
      )}
    </AdminShell>
  );
}
