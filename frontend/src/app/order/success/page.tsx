'use client';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { CheckCircle2 } from 'lucide-react';
import { Suspense } from 'react';

function Success() {
  const sp = useSearchParams();
  const orderNumber = sp.get('orderNumber');
  const phone = sp.get('phone');
  return (
    <div className="container-app py-16 max-w-2xl">
      <div className="card p-8 text-center">
        <CheckCircle2 className="size-14 text-green-600 mx-auto mb-4" />
        <h1 className="text-2xl font-extrabold mb-2">تم استلام طلبك بنجاح</h1>
        <p className="text-slate-600 mb-6">طلبك قيد المراجعة من الإدارة. سنتواصل معك للتأكيد قبل الإرسال.</p>
        {orderNumber && (
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-sm mb-6">
            <div>رقم الطلب: <span className="font-bold text-slate-900">{orderNumber}</span></div>
            <div className="text-slate-500 mt-1">احتفظ بهذا الرقم لتتبع الطلب.</div>
          </div>
        )}
        <div className="flex gap-3 justify-center flex-wrap">
          <Link href={`/track-order${orderNumber && phone ? `?orderNumber=${encodeURIComponent(orderNumber)}&phone=${encodeURIComponent(phone)}` : ''}`} className="btn btn-primary">تتبع الطلب</Link>
          <Link href="/products" className="btn btn-outline">متابعة التسوق</Link>
        </div>
      </div>
    </div>
  );
}

export default function SuccessPage() {
  return <Suspense fallback={<div className="container-app py-10">...</div>}><Success /></Suspense>;
}
