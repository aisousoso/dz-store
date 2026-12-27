'use client';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { api, formatDzd, DEMO_MODE } from '@/lib/api';
import { useCart } from '@/store/cart';
import { ShoppingBag, Search, SlidersHorizontal } from 'lucide-react';
import { searchProducts } from '@/lib/demo-data';

const ICONS: Record<string, string> = {
  beauty: '✨',
  'حقيبة-الظهر-والموضة': '🎒',
  home: '🏠',
  kitchen: '🍳',
  'التخييم-و-التنزه': '🏕️',
};

// Fallback mirrors the live category order (التخييم و التنزه last).
const FALLBACK_CATEGORIES: { id: string; slug: string; name: string; icon?: string }[] = [
  { id: 'beauty', slug: 'beauty', name: 'العناية و الجمال', icon: '✨' },
  { id: 'fashion', slug: 'حقيبة-الظهر-والموضة', name: 'حقيبة الظهر والموضة', icon: '🎒' },
  { id: 'home', slug: 'home', name: 'ديكور منزلي', icon: '🏠' },
  { id: 'kitchen', slug: 'kitchen', name: 'مطبخ', icon: '🍳' },
  { id: 'camping', slug: 'التخييم-و-التنزه', name: 'التخييم و التنزه', icon: '🏕️' },
];

type Product = {
  id: string; name: string; slug: string; description?: string; salePrice: number | string; stockQuantity: number;
  images?: { url: string }[]; image?: string; categoryId?: string; compareAtPrice?: number;
};

export default function ProductsClient() {
  const sp = useSearchParams();
  const initialCategory = sp.get('category') || '';
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState(FALLBACK_CATEGORIES);
  const [q, setQ] = useState(sp.get('q') || '');
  const [category, setCategory] = useState(initialCategory);
  const [sort, setSort] = useState('featured');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(1);
  const add = useCart((s) => s.add);

  const load = useCallback(async (nextPage = 1) => {
    setLoading(true);
    setError('');
    try {
      if (DEMO_MODE) {
        let list = searchProducts(q).map((p) => ({ ...p, images: [{ url: p.image }], salePrice: p.salePrice }));
        if (category) list = list.filter((p) => p.categoryId === category);
        setProducts(list as any);
        setTotal(list.length); setPages(1); setPage(1);
      } else {
        const params = new URLSearchParams();
        if (q) params.set('q', q);
        if (category) params.set('category', category);
        params.set('page', String(nextPage));
        params.set('limit', '24');
        const data = await api<{ items: Product[]; total?: number; pages?: number; page?: number }>(`/products?${params.toString()}`);
        let list = data.items || [];
        if (category) list = list.filter((p: any) => p.categoryId === category || p.category?.slug === category);
        setProducts(list);
        setTotal(Number(data.total || list.length));
        setPages(Number(data.pages || 1));
        setPage(Number(data.page || nextPage));
      }
    } catch {
      setProducts([]);
      setError('تعذر الاتصال بالخادم حالياً. لا يتم عرض منتجات تجريبية في المتجر.');
    } finally {
      setLoading(false);
    }
  }, [q, category]);

  // Keep latest load without re-fetching on every keystroke in the search box.
  const loadRef = useRef(load);
  useEffect(() => { loadRef.current = load; }, [load]);
  useEffect(() => { void loadRef.current(1); }, [category]);

  useEffect(() => {
    if (DEMO_MODE) return;
    api<Array<{ id: string; slug: string; name: string }>>('/categories')
      .then((rows) => {
        if (Array.isArray(rows) && rows.length > 0) {
          setCategories(rows.map((c) => ({ ...c, icon: ICONS[c.slug] || '📦' })));
        }
      })
      .catch(() => { /* keep fallback */ });
  }, []);

  const filtered = useMemo(() => {
    const list = [...products];
    if (sort === 'price-asc') list.sort((a, b) => Number(a.salePrice) - Number(b.salePrice));
    if (sort === 'price-desc') list.sort((a, b) => Number(b.salePrice) - Number(a.salePrice));
    if (sort === 'name') list.sort((a, b) => a.name.localeCompare(b.name, 'ar'));
    return list;
  }, [products, sort]);

  return (
    <div className="container-app py-10">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-6">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-900">المنتجات</h1>
          <p className="text-slate-600 mt-1">تسوّق بسهولة مع الدفع عند الاستلام والتوصيل لكل الولايات.</p>
        </div>
        <form className="flex gap-2 w-full lg:w-[420px]" onSubmit={(e) => { e.preventDefault(); void load(1); }}>
          <div className="relative flex-1">
            <Search className="size-4 absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input className="input pr-9" placeholder="ابحث عن منتج..." value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          <button className="btn btn-primary" type="submit">بحث</button>
        </form>
      </div>

      <div className="card p-4 mb-6">
        <div className="flex flex-col md:flex-row md:items-center gap-3 justify-between">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-sm text-slate-500 inline-flex items-center gap-1"><SlidersHorizontal className="size-4" />الفئة:</span>
            <button onClick={() => setCategory('')} className={`px-3 py-1.5 rounded-full text-sm border ${category === '' ? 'bg-teal-700 text-white border-teal-700' : 'bg-white border-slate-200 hover:bg-slate-50'}`}>الكل</button>
            {categories.map((c) => (
              <button key={c.id} onClick={() => setCategory(c.slug)} className={`px-3 py-1.5 rounded-full text-sm border ${category === c.slug ? 'bg-teal-700 text-white border-teal-700' : 'bg-white border-slate-200 hover:bg-slate-50'}`}>
                {c.name}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2">
            <label className="text-sm text-slate-500">ترتيب:</label>
            <select className="input py-2 w-auto" value={sort} onChange={(e) => setSort(e.target.value)}>
              <option value="featured">الأكثر ملاءمة</option>
              <option value="price-asc">السعر: من الأقل للأعلى</option>
              <option value="price-desc">السعر: من الأعلى للأقل</option>
              <option value="name">الاسم</option>
            </select>
          </div>
        </div>
      </div>

      {error && <div className="card p-4 mb-6 border-amber-200 bg-amber-50 text-amber-900 text-sm">{error}</div>}
      {loading ? (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {Array.from({ length: 8 }).map((_, i) => (<div key={i} className="card overflow-hidden"><div className="aspect-square bg-slate-100 animate-pulse" /><div className="p-3 space-y-2"><div className="h-4 bg-slate-100 rounded animate-pulse" /><div className="h-4 bg-slate-100 rounded w-2/3 animate-pulse" /></div></div>))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="card p-10 text-center">
          <ShoppingBag className="size-10 text-slate-300 mx-auto mb-3" />
          <div className="font-bold mb-1">لا توجد منتجات مطابقة</div>
          <p className="text-sm text-slate-600">جرّب تغيير كلمة البحث أو الفئة.</p>
        </div>
      ) : (
        <>
          <div className="flex items-center justify-between gap-3 mb-4 text-sm text-slate-600">
            <span>{total > 0 ? `عرض ${(page - 1) * 24 + 1}–${Math.min((page - 1) * 24 + filtered.length, total)} من ${total} منتج` : `عرض ${filtered.length} منتج`}</span>
            {pages > 1 && <span>صفحة {page} / {pages}</span>}
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {filtered.map((p: any) => {
              const img = p.images?.[0]?.url || p.image;
              const stock = Number(p.stockQuantity ?? 0);
              return (
                <div key={p.id} className="card overflow-hidden flex flex-col group">
                  <Link href={`/products/${p.slug}`} className="aspect-square bg-slate-100 block overflow-hidden">
                    {img ? (
                      <img src={img} alt={p.name} className="w-full h-full object-cover group-hover:scale-[1.02] transition" loading="lazy" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-slate-400"><ShoppingBag className="size-10" /></div>
                    )}
                  </Link>
                  <div className="p-3 flex-1 flex flex-col">
                    <Link href={`/products/${p.slug}`} className="font-bold text-sm line-clamp-2 hover:text-teal-700 mb-2 min-h-[2.5rem]">{p.name}</Link>
                    <div className="mt-auto">
                      <div className="flex items-center gap-2 mb-2">
                        <div className="text-teal-800 font-extrabold">{formatDzd(p.salePrice)}</div>
                        {p.compareAtPrice && <div className="text-xs text-slate-400 line-through">{formatDzd(p.compareAtPrice)}</div>}
                      </div>
                      <div className="text-xs mb-2">{stock > 0 ? <span className="text-green-700">متوفر</span> : <span className="text-red-600">غير متوفر</span>}</div>
                      <button
                        className="btn btn-primary w-full text-sm py-2"
                        disabled={stock <= 0}
                        onClick={() => add({ productId: p.id, name: p.name, slug: p.slug, price: Number(p.salePrice), image: img, stockQuantity: stock })}
                      >
                        {stock <= 0 ? 'غير متوفر' : 'أضف إلى السلة'}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
          {pages > 1 && (
            <div className="mt-8 flex flex-wrap items-center justify-center gap-2">
              <button className="btn btn-outline px-4" disabled={page <= 1 || loading} onClick={() => { void load(page - 1); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>السابق</button>
              {Array.from({ length: pages }, (_, i) => i + 1)
                .filter((n) => n === 1 || n === pages || Math.abs(n - page) <= 1)
                .reduce<(number | string)[]>((acc, n, idx, arr) => {
                  if (idx > 0 && n - (arr[idx - 1] as number) > 1) acc.push('...');
                  acc.push(n);
                  return acc;
                }, [])
                .map((n, idx) => typeof n === 'string' ? (
                  <span key={`dots-${idx}`} className="px-2 text-slate-400">…</span>
                ) : (
                  <button
                    key={n}
                    className={`min-w-10 h-10 rounded-xl border text-sm font-medium ${n === page ? 'bg-teal-700 text-white border-teal-700' : 'bg-white border-slate-200 hover:bg-slate-50'}`}
                    disabled={loading}
                    onClick={() => { void load(n); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
                  >
                    {n}
                  </button>
                ))}
              <button className="btn btn-outline px-4" disabled={page >= pages || loading} onClick={() => { void load(page + 1); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>التالي</button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
