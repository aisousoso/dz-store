'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { AdminShell } from '@/components/admin-shell';
import { api, formatDzd } from '@/lib/api';
import { FolderTree, Package, ArrowLeft, Percent, Coins, CheckCircle2 } from 'lucide-react';

type Category = { id: string; name: string; slug: string; isActive: boolean; productCount?: number };
type MarginType = 'FIXED' | 'PERCENT';

const MARGIN_KEY = 'pricing.defaultMargin';

export default function AdminPricingPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [productCount, setProductCount] = useState<number | null>(null);
  const [savedMargin, setSavedMargin] = useState<{ type: MarginType; value: number } | null>(null);
  const [marginType, setMarginType] = useState<MarginType>('PERCENT');
  const [marginValue, setMarginValue] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    (async () => {
      try {
        const [rows, products] = await Promise.all([
          api<Category[]>('/admin/categories'),
          api<{ total?: number }>('/admin/products?limit=1'),
        ]);
        setCategories(Array.isArray(rows) ? rows : []);
        setProductCount(Number(products?.total || 0));
        try {
          const settings = await api<Array<{ key: string; value: any }>>('/admin/settings');
          const row = (settings || []).find((s) => s.key === MARGIN_KEY);
          if (row?.value && typeof row.value === 'object') {
            const type: MarginType = row.value.type === 'FIXED' ? 'FIXED' : 'PERCENT';
            const value = Number(row.value.value || 0);
            setSavedMargin({ type, value });
            setMarginType(type);
            setMarginValue(String(value));
          }
        } catch { /* settings are ADMIN-only; STAFF can still apply margins */ }
      } catch (e: any) {
        setError(e.message || 'تعذر تحميل الإعدادات.');
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const applyMargin = async () => {
    const value = Number(marginValue);
    if (!marginValue.trim() || !Number.isFinite(value) || value < 0) {
      setError('أدخل قيمة هامش صحيحة.');
      return;
    }
    if (marginType === 'PERCENT' && value > 200) {
      setError('النسبة المئوية يجب أن تكون بين 0 و 200.');
      return;
    }
    const label = marginType === 'FIXED' ? `${formatDzd(value)} على التكلفة` : `${value}% من التكلفة`;
    const countText = productCount != null ? ` على ${productCount} منتجاً` : ' على كل المنتجات';
    if (!window.confirm(`سيتم تحديث سعر البيع لهامش ثابت (${label})${countText}. هل تريد المتابعة؟`)) return;

    setBusy(true); setError(''); setNotice('');
    try {
      const res = await api<{ count: number; marginType: MarginType; marginValue: number }>('/admin/products/apply-margin', {
        method: 'POST',
        body: JSON.stringify({ marginType, marginValue: value }),
      });
      setSavedMargin({ type: res.marginType, value: res.marginValue });
      setNotice(`تم تطبيق الهامش الثابت على ${res.count} منتجاً وحفظه كإعداد افتراضي.`);
    } catch (e: any) {
      setError(e.message || 'تعذر تطبيق الهامش.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <AdminShell>
      <div className="mb-6">
        <h1 className="text-2xl md:text-3xl font-extrabold text-slate-900">التسعير والفئات</h1>
        <p className="text-sm text-slate-600 mt-1">حدّد هامش ربح ثابتاً يُطبّق على جميع المنتجات دفعة واحدة، أو عدّل منتجاً محدّداً من صفحة المنتجات.</p>
      </div>

      {error && <div className="card p-4 mb-4 bg-red-50 border-red-200 text-red-700 text-sm">{error}</div>}
      {notice && <div className="card p-4 mb-4 bg-green-50 border-green-200 text-green-800 text-sm flex items-center gap-2"><CheckCircle2 className="size-5" />{notice}</div>}

      <div className="card p-5 mb-6">
        <div className="flex items-center justify-between gap-3 mb-4 flex-wrap">
          <div className="flex items-center gap-2">
            <Percent className="size-5 text-teal-700" />
            <h2 className="font-bold text-slate-900">هامش ربح ثابت لكل المنتجات</h2>
          </div>
          {savedMargin && (
            <span className="text-xs px-3 py-1 rounded-full bg-teal-50 text-teal-800 font-medium">
              الهامش المحفوظ: {savedMargin.type === 'FIXED' ? formatDzd(savedMargin.value) : `${savedMargin.value}%`}
            </span>
          )}
        </div>

        <p className="text-sm text-slate-600 mb-4 leading-7">
          يُحسب سعر البيع من <strong>سعر التكلفة</strong> لكل منتج: بالمبلغ الثابت = التكلفة + المبلغ، وبالنسبة = التكلفة × (1 + النسبة ÷ 100). لا يتغيّر شيء إلا بعد الضغط على الزر وتأكيدك.
        </p>

        <div className="grid sm:grid-cols-3 gap-3 items-end">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">نوع الهامش</label>
            <select className="input" value={marginType} onChange={(e) => setMarginType(e.target.value as MarginType)}>
              <option value="PERCENT">نسبة مئوية (%)</option>
              <option value="FIXED">مبلغ ثابت (دج)</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              {marginType === 'FIXED' ? 'المبلغ المضاف (دج)' : 'النسبة المئوية (%)'}
            </label>
            <input
              className="input"
              type="number"
              min="0"
              max={marginType === 'PERCENT' ? '200' : '1000000'}
              step="any"
              dir="ltr"
              placeholder={marginType === 'FIXED' ? 'مثال: 500' : 'مثال: 30'}
              value={marginValue}
              onChange={(e) => setMarginValue(e.target.value)}
            />
          </div>
          <div>
            <button className="btn btn-primary w-full" disabled={busy || loading} onClick={applyMargin}>
              {busy ? 'جارٍ التطبيق...' : productCount != null ? `تطبيق على ${productCount} منتجاً` : 'تطبيق على كل المنتجات'}
            </button>
          </div>
        </div>
        <p className="text-xs text-slate-500 mt-3">
          مثال: منتج تكلفته 1.000 دج → في حال 30% يصبح 1.300 دج، وفي حال مبلغ ثابت 500 دج يصبح 1.500 دج.
        </p>
      </div>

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
            <h2 className="font-bold text-slate-900">تعديل منتج محدّد</h2>
          </div>
          <div className="space-y-3 text-sm text-slate-700 leading-7">
            <p>1. افتح <Link href="/admin/products" className="text-teal-700 font-semibold hover:underline">صفحة المنتجات</Link>.</p>
            <p>2. عدّل <strong>التكلفة</strong> و<strong>سعر البيع</strong> و<strong>المخزون</strong> للمنتج.</p>
            <p>3. اختر الفئة المناسبة ثم اضغط <strong>حفظ</strong>.</p>
            <p>4. لن يظهر المنتج للزبائن إلا إذا كان <strong>منشوراً</strong> ومخزونه متاحاً.</p>
          </div>
          <Link href="/admin/products" className="btn btn-primary mt-5 w-full sm:w-auto inline-flex items-center gap-2"><Coins className="size-4" />فتح صفحة المنتجات</Link>
        </div>
      </div>
    </AdminShell>
  );
}
