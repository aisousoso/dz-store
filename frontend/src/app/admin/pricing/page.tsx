'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { AdminShell } from '@/components/admin-shell';
import { api } from '@/lib/api';
import { FolderTree, Package, ArrowLeft } from 'lucide-react';

type Category = { id: string; name: string; slug: string; isActive: boolean; productCount?: number };

export default function AdminPricingPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    (async () => {
      try {
        const rows = await api<Category[]>('/admin/categories');
        setCategories(Array.isArray(rows) ? rows : []);
      } catch (e: any) {
        setError(e.message || 'تعذر تحميل الفئات.');
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  return (
    <AdminShell>
      <div className="mb-6">
        <h1 className="text-2xl md:text-3xl font-extrabold text-slate-900">التسعير والفئات</h1>
        <p className="text-sm text-slate-600 mt-1">تعديل تكلفة/سعر/مخزون المنتجات يتم من صفحة المنتجات. هنا ترى الفئات المعتمدة في المتجر.</p>
      </div>

      {error && <div className="card p-4 mb-4 bg-red-50 border-red-200 text-red-700 text-sm">{error}</div>}

      <div className="grid lg:grid-cols-2 gap-6">
        <div className="card p-5">
          <div className="flex items-center justify-between gap-3 mb-4">
            <div className="flex items-center gap-2">
              <FolderTree className="size-5 text-teal-700" />
              <h2 className="font-bold text-slate-900">الفئات المعتمدة</h2>
            </div>
            <Link href="/admin/categories" className="text-sm font-semibold text-teal-700 hover:underline inline-flex items-center gap-1">
              إدارة الفئات <ArrowLeft className="size-4" />
            </Link>
          </div>

          {loading ? (
            <div className="text-sm text-slate-500">جارٍ تحميل الفئات...</div>
          ) : categories.length === 0 ? (
            <div className="text-sm text-slate-500">لا توجد فئات بعد. أنشئ فئات من صفحة التصنيفات.</div>
          ) : (
            <div className="space-y-2">
              {categories.map((c) => (
                <div key={c.id} className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 p-3">
                  <div>
                    <div className="font-medium text-slate-900">{c.name}</div>
                    <div className="text-xs text-slate-500 mt-0.5" dir="ltr">{c.slug}</div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs px-2 py-1 rounded-full bg-slate-100 text-slate-600">{c.productCount ?? 0} منتج</span>
                    <span className={`text-xs px-2 py-1 rounded-full ${c.isActive ? 'bg-green-100 text-green-700' : 'bg-slate-100 text-slate-500'}`}>{c.isActive ? 'مفعلة' : 'معطلة'}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card p-5">
          <div className="flex items-center gap-2 mb-4">
            <Package className="size-5 text-teal-700" />
            <h2 className="font-bold text-slate-900">كيف تعدّل الأسعار؟</h2>
          </div>
          <div className="space-y-3 text-sm text-slate-700 leading-7">
            <p>1. افتح <Link href="/admin/products" className="text-teal-700 font-semibold hover:underline">صفحة المنتجات</Link>.</p>
            <p>2. عدّل <strong>التكلفة</strong> و<strong>سعر البيع</strong> و<strong>المخزون</strong> للمنتج.</p>
            <p>3. اختر الفئة المناسبة ثم اضغط <strong>حفظ</strong>.</p>
            <p>4. لن يظهر المنتج للزبائن إلا إذا كان <strong>منشوراً</strong> ومخزونه متاحاً.</p>
          </div>
          <Link href="/admin/products" className="btn btn-primary mt-5 w-full sm:w-auto">فتح صفحة المنتجات</Link>
        </div>
      </div>
    </AdminShell>
  );
}
