'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { api, formatDzd } from '@/lib/api';
import { useCart } from '@/store/cart';
import { ShoppingBag, Search } from 'lucide-react';

type Product = {
  id: string; name: string; slug: string; description?: string; salePrice: string | number; stockQuantity: number;
  images: { url: string }[];
};

export default function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [q, setQ] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const add = useCart((s) => s.add);

  const load = async (query?: string) => {
    setLoading(true);
    setError('');
    try {
      const data = await api<{ items: Product[] }>(`/products${query ? `?q=${encodeURIComponent(query)}` : ''}`);
      setProducts(data.items || []);
    } catch (e: any) {
      setError(e.message || 'تعذر تحميل المنتجات');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  return (
    <div className="container-app py-10">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-900">المنتجات</h1>
          <p className="text-slate-600 mt-1">اختر منتجاتك وأكمل الطلب بسهولة.</p>
        </div>
        <form className="flex gap-2 w-full md:w-96" onSubmit={(e) => { e.preventDefault(); load(q); }}>
          <div className="relative flex-1">
            <Search className="size-4 absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input className="input pr-9" placeholder="ابحث عن منتج..." value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          <button className="btn btn-primary" type="submit">بحث</button>
        </form>
      </div>

      {error && <div className="card p-4 mb-6 border-red-200 bg-red-50 text-red-700 text-sm">{error}</div>}
      {loading ? (
        <div className="text-slate-500">جارِ تحميل المنتجات...</div>
      ) : products.length === 0 ? (
        <div className="card p-10 text-center">
          <ShoppingBag className="size-10 text-slate-300 mx-auto mb-3" />
          <div className="font-bold mb-1">لا توجد منتجات منشورة حالياً</div>
          <p className="text-sm text-slate-600">سيظهر هنا المنتجات بعد استيرادها من المورد ومراجعتها ونشرها من لوحة الإدارة.</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {products.map((p) => (
            <div key={p.id} className="card overflow-hidden flex flex-col">
              <Link href={`/products/${p.slug}`} className="aspect-square bg-slate-100 block">
                {p.images?.[0]?.url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={p.images[0].url} alt={p.name} className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-slate-400"><ShoppingBag className="size-10" /></div>
                )}
              </Link>
              <div className="p-3 flex-1 flex flex-col">
                <Link href={`/products/${p.slug}`} className="font-bold text-sm line-clamp-2 hover:text-teal-700 mb-2">{p.name}</Link>
                <div className="mt-auto">
                  <div className="text-teal-800 font-extrabold mb-2">{formatDzd(p.salePrice)}</div>
                  <button
                    className="btn btn-primary w-full text-sm py-2"
                    disabled={p.stockQuantity <= 0}
                    onClick={() => add({ productId: p.id, name: p.name, slug: p.slug, price: Number(p.salePrice), image: p.images?.[0]?.url, stockQuantity: p.stockQuantity })}
                  >
                    {p.stockQuantity <= 0 ? 'غير متوفر' : 'أضف للسلة'}
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
