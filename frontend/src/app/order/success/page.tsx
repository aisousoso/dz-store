'use client';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { CheckCircle2, Copy } from 'lucide-react';
import { Suspense, useState } from 'react';

function Success() {
  const sp = useSearchParams();
  const orderNumber = sp.get('orderNumber');
  const phone = sp.get('phone');
  const demo = sp.get('demo');
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    if (!orderNumber) return;
    try { await navigator.clipboard.writeText(orderNumber); setCopied(true); setTimeout(()=>setCopied(false), 1200); } catch {}
  };

  const trackHref = orderNumber && phone
    ? '/track-order?orderNumber=' + encodeURIComponent(orderNumber) + '&phone=' + encodeURIComponent(phone)
    : '/track-order';

  return (
    <div className="container-app py-16 max-w-2xl">
      <div className="card p-8 text-center">
        <CheckCircle2 className="size-14 text-green-600 mx-auto mb-4" />
        <h1 className="text-2xl font-extrabold mb-2">تم استلام طلبك بنجاح</h1>
        <p className="text-slate-600 mb-6">سنتصل بك لتأكيد الطلب قبل الشحن. احتفظ برقم الطلب للمتابعة.</p>
        {demo && <div className="mb-4 text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg p-2">تم حفظ الطلب محلياً (وضع تجريبي) لأن الخادم غير متصل.</div>}
        {orderNumber && (
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-sm mb-6">
            <div className="flex items-center justify-center gap-2 flex-wrap">
              <span>رقم الطلب:</span>
              <span className="font-bold text-slate-900" dir="ltr">{orderNumber}</span>
              <button onClick={copy} className="inline-flex items-center gap-1 text-teal-700 hover:underline text-xs"><Copy className="size-3.5"/>{copied ? 'تم النسخ' : 'نسخ'}</button>
            </div>
            <div className="text-slate-500 mt-2">استخدمه مع رقم الهاتف لتتبع الطلب.</div>
          </div>
        )}
        <div className="flex gap-3 justify-center flex-wrap">
          <Link href={trackHref} className="btn btn-primary">تتبع الطلب</Link>
          <Link href="/products" className="btn btn-outline">متابعة التسوق</Link>
        </div>
      </div>
    </div>
  );
}

export default function SuccessPage() {
  return <Suspense fallback={<div className="container-app py-10">...</div>}><Success /></Suspense>;
}

