'use client';
import Link from 'next/link';
import { useCart } from '@/store/cart';
import { formatDzd } from '@/lib/api';
import { Trash2, Minus, Plus, ShoppingCart } from 'lucide-react';

export default function CartPage() {
  const { items, remove, setQty, total } = useCart();
  const mounted = typeof window !== 'undefined';
  if (!mounted) return null;

  return (
    <div className="container-app py-10">
      <h1 className="text-3xl font-extrabold mb-6">سلة المشتريات</h1>
      {items.length === 0 ? (
        <div className="card p-10 text-center">
          <ShoppingCart className="size-10 text-slate-300 mx-auto mb-3" />
          <p className="text-slate-600 mb-4">السلة فارغة</p>
          <Link href="/products" className="btn btn-primary">تصفح المنتجات</Link>
        </div>
      ) : (
        <div className="grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-3">
            {items.map((item) => (
              <div key={item.productId} className="card p-4 flex gap-4 items-center">
                <div className="size-20 rounded-xl bg-slate-100 overflow-hidden flex-shrink-0">
                  {item.image ? <img src={item.image} alt={item.name} className="w-full h-full object-cover" /> : null}
                </div>
                <div className="flex-1 min-w-0">
                  <Link href={`/products/${item.slug}`} className="font-bold hover:text-teal-700 line-clamp-1">{item.name}</Link>
                  <div className="text-teal-800 font-semibold mt-1">{formatDzd(item.price)}</div>
                </div>
                <div className="flex items-center gap-2">
                  <button className="btn btn-outline px-2 py-2" onClick={() => setQty(item.productId, item.quantity - 1)}><Minus className="size-4"/></button>
                  <span className="w-8 text-center font-semibold">{item.quantity}</span>
                  <button className="btn btn-outline px-2 py-2" onClick={() => setQty(item.productId, item.quantity + 1)}><Plus className="size-4"/></button>
                </div>
                <button className="text-red-600 p-2 hover:bg-red-50 rounded-lg" onClick={() => remove(item.productId)}><Trash2 className="size-4"/></button>
              </div>
            ))}
          </div>
          <div className="card p-5 h-fit">
            <div className="font-bold text-lg mb-4">ملخص الطلب</div>
            <div className="flex justify-between py-2 border-b border-slate-100 text-sm">
              <span className="text-slate-600">المجموع الفرعي</span>
              <span className="font-semibold">{formatDzd(total())}</span>
            </div>
            <div className="flex justify-between py-2 text-sm mb-4">
              <span className="text-slate-600">التوصيل</span>
              <span className="text-slate-500">يُحدد عند التأكيد</span>
            </div>
            <div className="flex justify-between py-3 border-t border-slate-200 font-extrabold mb-4">
              <span>الإجمالي</span>
              <span className="text-teal-800">{formatDzd(total())}</span>
            </div>
            <Link href="/checkout" className="btn btn-primary w-full">إتمام الطلب</Link>
            <p className="text-xs text-slate-500 mt-3 leading-6">الدفع عند الاستلام. الطلب يخضع لمراجعة الإدارة قبل الإرسال.</p>
          </div>
        </div>
      )}
    </div>
  );
}
