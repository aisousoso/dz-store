'use client';
import { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { api, formatDzd, DEMO_MODE } from '@/lib/api';
import { findDemoOrder } from '@/lib/demo-store';
import { PackageSearch } from 'lucide-react';
import { OrderItemImage } from '@/components/order-item-image';

const STATUS_LABELS: Record<string, string> = {
  PENDING_REVIEW: 'قيد المراجعة',
  CONFIRMED: 'تم التأكيد',
  APPROVED: 'تم التأكيد',
  PACKED: 'تم التجهيز',
  SHIPPED: 'تم الشحن',
  DELIVERED: 'تم التسليم',
  CANCELLED: 'ملغي',
  RETURNED: 'مرتجع',
  REJECTED: 'مرفوض',
};

function TrackOrderContent() {
  const sp = useSearchParams();
  const [orderNumber, setOrderNumber] = useState(sp.get('orderNumber') || '');
  const [phone, setPhone] = useState(sp.get('phone') || '');
  const [result, setResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const submit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!orderNumber.trim() || !phone.trim()) return;
    setLoading(true); setError(''); setResult(null);
    try {
      if (DEMO_MODE) {
        const local = findDemoOrder(orderNumber, phone);
        if (local) setResult(local);
        else setError('لم يتم العثور على الطلب التجريبي في هذا المتصفح.');
        return;
      }
      const url = '/orders/track?orderNumber=' + encodeURIComponent(orderNumber) + '&phone=' + encodeURIComponent(phone);
      const data = await api(url);
      if (data) setResult(data);
      else setError('لم يتم العثور على الطلب. تأكد من رقم الطلب ورقم الهاتف.');
    } catch (err: any) {
      setError(err.message || 'حدث خطأ أثناء البحث');
    } finally { setLoading(false); }
  };

  useEffect(() => { if (sp.get('orderNumber') && sp.get('phone')) { void submit(); } }, []); // eslint-disable-line

  return (
    <div className="container-app py-10 max-w-3xl">
      <div className="flex items-center gap-3 mb-2">
        <div className="size-10 rounded-xl bg-teal-100 text-teal-700 flex items-center justify-center"><PackageSearch className="size-5"/></div>
        <div>
          <h1 className="text-3xl font-extrabold">تتبع الطلب</h1>
          <p className="text-slate-600">أدخل رقم الطلب ورقم الهاتف لعرض الحالة.</p>
        </div>
      </div>
      <form onSubmit={submit} className="card p-5 grid md:grid-cols-3 gap-3 mb-6 mt-6">
        <input className="input" placeholder="رقم الطلب (DZ-...)" value={orderNumber} onChange={e=>setOrderNumber(e.target.value)} required />
        <input className="input" placeholder="رقم الهاتف" value={phone} onChange={e=>setPhone(e.target.value)} required dir="ltr" />
        <button className="btn btn-primary" disabled={loading}>{loading ? 'جاري البحث...' : 'تتبع'}</button>
      </form>
      {error && <div className="card p-4 border-red-200 bg-red-50 text-red-700 text-sm mb-4">{error}</div>}
      {result && (
        <div className="card p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div>
              <div className="font-bold text-lg" dir="ltr">{result.orderNumber}</div>
              <div className="text-sm text-slate-500">{new Date(result.createdAt).toLocaleString('ar-DZ')}</div>
            </div>
            <span className="badge bg-teal-100 text-teal-800">{STATUS_LABELS[result.status] || result.status}</span>
          </div>
          <div className="grid sm:grid-cols-2 gap-3 text-sm mb-4">
            <div className="bg-slate-50 rounded-xl p-3"><div className="text-slate-500 text-xs mb-1">العميل</div><div className="font-medium">{result.customerName}</div><div dir="ltr">{result.customerPhone}</div></div>
            <div className="bg-slate-50 rounded-xl p-3"><div className="text-slate-500 text-xs mb-1">العنوان</div><div>{result.wilaya} - {result.commune}</div><div className="text-slate-600 line-clamp-2">{result.address}</div><div className="text-xs text-teal-700 mt-1">{result.deliveryType === 'OFFICE' ? 'استلام من مكتب التوصيل' : 'توصيل للمنزل'}</div></div>
          </div>
          <div className="space-y-2 mb-4">
            {result.items?.map((it: any, idx: number) => (
              <div key={it.id || idx} className="flex items-center gap-3 text-sm border-b border-slate-100 pb-2">
                <OrderItemImage
                  src={it.imageUrl}
                  alt={it.productName || it.name || 'منتج'}
                  href={it.product?.slug ? '/products/' + it.product.slug : undefined}
                />
                <div className="flex-1 min-w-0">
                  <div className="truncate font-medium">{it.productName || it.name} × {it.quantity}</div>
                  <div className="text-xs text-slate-500">{formatDzd(it.unitSalePrice ?? it.unitPrice ?? it.price ?? 0)} للقطعة</div>
                </div>
                <span className="shrink-0">{formatDzd(it.lineTotal ?? (Number(it.unitPrice||it.price||0) * Number(it.quantity||0)))}</span>
              </div>
            ))}
          </div>
          <div className="border-t border-slate-200 pt-3 space-y-1 text-sm">
            {result.shippingFee != null && <div className="flex justify-between"><span className="text-slate-600">التوصيل</span><span>{formatDzd(result.shippingFee)}</span></div>}
            <div className="flex justify-between font-extrabold text-base"><span>الإجمالي</span><span className="text-teal-800">{formatDzd(result.total)}</span></div>
          </div>
          {result.statusHistory?.length > 0 && (
            <div className="mt-5">
              <div className="font-bold mb-2">سجل الحالة</div>
              <div className="space-y-2 text-sm">
                {result.statusHistory.map((h: any, idx: number) => (
                  <div key={h.id || idx} className="flex gap-3 text-slate-600 items-start">
                    <span className="text-slate-400 min-w-36 text-xs pt-0.5">{new Date(h.createdAt).toLocaleString('ar-DZ')}</span>
                    <span className="font-medium text-slate-800">{STATUS_LABELS[h.toStatus] || h.toStatus}</span>
                    {h.note && <span className="text-slate-500">- {h.note}</span>}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}


export default function TrackOrderPage() {
  return <Suspense fallback={<div className="container-app py-10">جاري التحميل...</div>}><TrackOrderContent /></Suspense>;
}
