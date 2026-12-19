'use client';

import { useEffect, useState } from 'react';
import { api, formatDzd } from '@/lib/api';
import { useCart } from '@/store/cart';
import { ShoppingBag, Check } from 'lucide-react';

export default function ProductDetailClient({ slug }: { slug: string }) {
  const [product, setProduct] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [added, setAdded] = useState(false);
  const add = useCart((s) => s.add);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await api('/products/' + encodeURIComponent(slug));
        if (!cancelled) setProduct(data);
      } catch (e: any) {
        if (!cancelled) setError(e.message || 'تعذر تحميل المنتج');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [slug]);

  if (loading) return <div className="container-app py-10 text-slate-500">جارِ التحميل...</div>;
  if (error || !product) {
    return (
      <div className="container-app py-10">
        <div className="card p-6 text-red-700 bg-red-50 border-red-200">تعذر تحميل المنتج. {error ? '(' + error + ')' : ''}</div>
      </div>
    );
  }

  return (
    <div className="container-app py-10 grid md:grid-cols-2 gap-8">
      <div className="card overflow-hidden bg-slate-100 aspect-square">
        {product.images?.[0]?.url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={product.images[0].url} alt={product.name} className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-slate-400"><ShoppingBag className="size-16" /></div>
        )}
      </div>
      <div>
        <h1 className="text-2xl md:text-3xl font-extrabold mb-3">{product.name}</h1>
        <div className="text-2xl font-extrabold text-teal-800 mb-4">{formatDzd(product.salePrice)}</div>
        <div className="text-sm text-slate-600 mb-4">
          {product.stockQuantity > 0 ? <span className="text-green-700 font-medium">متوفر ({product.stockQuantity})</span> : <span className="text-red-700 font-medium">غير متوفر</span>}
        </div>
        {product.description && <p className="text-slate-700 leading-8 mb-6 whitespace-pre-line">{product.description}</p>}
        <button
          className="btn btn-primary gap-2 min-w-44"
          disabled={product.stockQuantity <= 0}
          onClick={() => {
            add({ productId: product.id, name: product.name, slug: product.slug, price: Number(product.salePrice), image: product.images?.[0]?.url, stockQuantity: product.stockQuantity });
            setAdded(true);
            setTimeout(() => setAdded(false), 1500);
          }}
        >
          {added ? <><Check className="size-4" /> تمت الإضافة</> : 'أضف إلى السلة'}
        </button>
        <div className="mt-6 p-4 rounded-xl bg-amber-50 border border-amber-200 text-sm text-amber-900 leading-7">
          الدفع عند الاستلام. يتم مراجعة الطلب من الإدارة والتأكد من البيانات قبل إرساله للمورد.
        </div>
      </div>
    </div>
  );
}
