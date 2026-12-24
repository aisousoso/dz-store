'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { api, formatDzd, DEMO_MODE } from '@/lib/api';
import { useCart } from '@/store/cart';
import { ShoppingBag, Check, Truck, ShieldCheck, PhoneCall, ArrowRight, Image as ImageIcon } from 'lucide-react';
import { getProductBySlug, DEMO_PRODUCTS } from '@/lib/demo-data';
import { CATEGORIES } from '@/lib/dz';

export default function ProductDetailClient({ slug }: { slug: string }) {
  const router = useRouter();
  const [product, setProduct] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [added, setAdded] = useState(false);
  const [qty, setQty] = useState(1);
  const [selectedImage, setSelectedImage] = useState(0);
  const add = useCart((s) => s.add);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError('');
      try {
        if (DEMO_MODE) {
          const p = getProductBySlug(slug);
          if (!p) throw new Error('not found');
          if (!cancelled) setProduct({ ...p, images: [{ url: p.image }], salePrice: p.salePrice });
          return;
        }
        // Next.js may already pass a percent-encoded slug; fetch encodes non-ASCII once,
        // so avoid encodeURIComponent() here to prevent double-encoding (%25D8...).
        const data = await api('/products/' + slug);
        if (!cancelled) setProduct(data);
      } catch (e: any) {
        if (!cancelled) setError(e?.message || 'تعذر تحميل المنتج من الخادم.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [slug]);

  useEffect(() => { setSelectedImage(0); }, [product?.id]);

  const related = useMemo(() => {
    if (!DEMO_MODE || !product) return [];
    return DEMO_PRODUCTS.filter((p) => p.categoryId === product.categoryId && p.slug !== product.slug).slice(0, 4);
  }, [product]);

  if (loading) return <div className="container-app py-10 text-slate-500">جاري تحميل المنتج...</div>;
  if (!product) {
    return (
      <div className="container-app py-10">
        <div className="card p-6 text-red-700 bg-red-50 border-red-200">تعذر تحميل المنتج. {error ? '(' + error + ')' : ''}</div>
      </div>
    );
  }

  const images: string[] = (product.images?.map((im: any) => im?.url).filter(Boolean) || []);
  if (images.length === 0 && product.image) images.push(product.image);
  const mainImage = images[selectedImage] || images[0] || '';
  const stock = Number(product.stockQuantity ?? 0);
  const category = CATEGORIES.find((c) => c.id === product.categoryId);

  const addToCart = () => {
    add({ productId: product.id, name: product.name, slug: product.slug, price: Number(product.salePrice), image: images[0] || '', stockQuantity: stock }, qty);
    setAdded(true);
    setTimeout(() => setAdded(false), 1500);
  };

  const orderNow = () => {
    addToCart();
    router.push('/checkout');
  };

  return (
    <div className="container-app py-10">
      <div className="text-sm text-slate-500 mb-4 flex items-center gap-2">
        <Link href="/products" className="hover:text-teal-700">المنتجات</Link>
        <span>/</span>
        {category && <><Link href={'/products?category=' + category.slug} className="hover:text-teal-700">{category.nameAr}</Link><span>/</span></>}
        <span className="text-slate-700 line-clamp-1">{product.name}</span>
      </div>

      {error && <div className="card p-3 mb-4 border-amber-200 bg-amber-50 text-amber-900 text-sm">{error}</div>}

      <div className="grid md:grid-cols-2 gap-8">
        <div>
          <div className="card overflow-hidden bg-slate-100 aspect-square">
            {mainImage ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={mainImage} alt={product.name} className="w-full h-full object-contain bg-white" />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-slate-400"><ShoppingBag className="size-16" /></div>
            )}
          </div>

          {images.length > 1 && (
            <div className="mt-3 grid grid-cols-5 sm:grid-cols-6 gap-2">
              {images.map((url, idx) => (
                <button
                  key={`${url}-${idx}`}
                  type="button"
                  onClick={() => setSelectedImage(idx)}
                  className={`aspect-square rounded-xl overflow-hidden border-2 bg-white ${idx === selectedImage ? 'border-teal-600 ring-2 ring-teal-100' : 'border-slate-200 hover:border-slate-300'}`}
                  aria-label={`صورة ${idx + 1}`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={url} alt={`${product.name} ${idx + 1}`} className="w-full h-full object-cover" loading="lazy" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div>
          {category && <span className="inline-flex mb-3 text-xs font-semibold px-2.5 py-1 rounded-full bg-slate-100 text-slate-700">{category.icon} {category.nameAr}</span>}
          <h1 className="text-2xl md:text-3xl font-extrabold mb-3 text-slate-900">{product.name}</h1>
          <div className="flex items-center gap-3 mb-4">
            <div className="text-2xl font-extrabold text-teal-800">{formatDzd(product.salePrice)}</div>
            {product.compareAtPrice && <div className="text-sm text-slate-400 line-through">{formatDzd(product.compareAtPrice)}</div>}
          </div>
          <div className="text-sm mb-4">
            {stock > 0 ? <span className="text-green-700 font-medium">متوفر ({stock} قطعة)</span> : <span className="text-red-700 font-medium">غير متوفر حالياً</span>}
          </div>

          <div className="card p-4 mb-5">
            <div className="font-bold mb-2">وصف المنتج</div>
            {product.description ? (
              <p className="text-slate-700 leading-8 whitespace-pre-line text-sm">{product.description}</p>
            ) : (
              <p className="text-slate-500 text-sm">لا يوجد وصف مفصل لهذا المنتج حالياً.</p>
            )}
          </div>

          {product.specs && (
            <div className="mb-5 grid grid-cols-2 gap-2">
              {Object.entries(product.specs).map(([k, v]) => (
                <div key={k} className="bg-slate-50 border border-slate-100 rounded-lg px-3 py-2 text-sm">
                  <div className="text-slate-500 text-xs">{k}</div>
                  <div className="font-medium text-slate-800">{String(v)}</div>
                </div>
              ))}
            </div>
          )}

          <div className="flex items-center gap-3 mb-4">
            <label className="text-sm text-slate-600">الكمية:</label>
            <div className="flex items-center border border-slate-200 rounded-xl overflow-hidden bg-white">
              <button className="px-3 py-2 hover:bg-slate-50" onClick={() => setQty((q) => Math.max(1, q - 1))}>-</button>
              <span className="px-4 py-2 min-w-10 text-center font-semibold">{qty}</span>
              <button className="px-3 py-2 hover:bg-slate-50" onClick={() => setQty((q) => Math.min(stock || 99, q + 1))}>+</button>
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <button className="btn btn-primary gap-2 min-w-44" disabled={stock <= 0} onClick={addToCart}>
              {added ? <><Check className="size-4" /> تمت الإضافة</> : 'أضف إلى السلة'}
            </button>
            <button className="btn btn-outline" disabled={stock <= 0} onClick={orderNow}>اطلب الآن</button>
          </div>

          <div className="mt-6 grid sm:grid-cols-3 gap-3 text-sm">
            <div className="rounded-xl bg-emerald-50 border border-emerald-100 p-3 text-emerald-900"><Truck className="size-4 mb-1"/>توصيل لـ 58 ولاية</div>
            <div className="rounded-xl bg-amber-50 border border-amber-100 p-3 text-amber-900"><ShieldCheck className="size-4 mb-1"/>الدفع عند الاستلام</div>
            <div className="rounded-xl bg-sky-50 border border-sky-100 p-3 text-sky-900"><PhoneCall className="size-4 mb-1"/>تأكيد قبل الشحن</div>
          </div>
        </div>
      </div>

      {images.length > 0 && (
        <section className="mt-10">
          <h2 className="text-xl font-extrabold mb-4 flex items-center gap-2"><ImageIcon className="size-5 text-teal-700" /> صور المنتج</h2>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {images.map((url, idx) => (
              <button key={`gallery-${url}-${idx}`} type="button" onClick={() => { setSelectedImage(idx); window.scrollTo({ top: 0, behavior: 'smooth' }); }} className="card overflow-hidden bg-white">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={url} alt={`${product.name} - صورة ${idx + 1}`} className="w-full aspect-square object-contain bg-white" loading="lazy" />
              </button>
            ))}
          </div>
        </section>
      )}

      {related.length > 0 && (
        <section className="mt-14">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-extrabold">منتجات مشابهة</h2>
            <Link href={'/products' + (category ? '?category=' + category.slug : '')} className="text-teal-700 text-sm font-semibold inline-flex items-center gap-1">عرض المزيد <ArrowRight className="size-4"/></Link>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {related.map((p) => (
              <Link key={p.id} href={'/products/' + p.slug} className="card overflow-hidden hover:shadow-md transition">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.image} alt={p.name} className="aspect-square object-cover bg-slate-100" loading="lazy" />
                <div className="p-3">
                  <div className="font-bold text-sm line-clamp-2 min-h-[2.5rem]">{p.name}</div>
                  <div className="text-teal-800 font-extrabold mt-2">{formatDzd(p.salePrice)}</div>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
