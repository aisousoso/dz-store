'use client';
import Link from 'next/link';
import { ShoppingCart, Store, Shield } from 'lucide-react';
import { useCart } from '@/store/cart';
import { useEffect, useState } from 'react';

export function Header() {
  const count = useCart((s) => s.count());
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur">
      <div className="container-app flex h-16 items-center justify-between gap-4">
        <Link href="/" className="flex items-center gap-2 font-extrabold text-teal-800 text-lg">
          <Store className="size-6" />
          <span>متجر الجزائر</span>
        </Link>
        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-700">
          <Link href="/" className="hover:text-teal-700">الرئيسية</Link>
          <Link href="/products" className="hover:text-teal-700">المنتجات</Link>
          <Link href="/track-order" className="hover:text-teal-700">تتبع الطلب</Link>
          <Link href="/admin" className="hover:text-teal-700 flex items-center gap-1"><Shield className="size-4"/>الإدارة</Link>
        </nav>
        <Link href="/cart" className="btn btn-outline relative gap-2">
          <ShoppingCart className="size-4" />
          <span>السلة</span>
          {mounted && count > 0 && (
            <span className="absolute -top-2 -left-2 min-w-5 h-5 rounded-full bg-teal-700 px-1 text-[11px] text-white flex items-center justify-center">
              {count}
            </span>
          )}
        </Link>
      </div>
    </header>
  );
}

export function Footer() {
  const [year, setYear] = useState<number | null>(null);
  useEffect(() => setYear(new Date().getFullYear()), []);
  return (
    <footer className="mt-16 border-t border-slate-200 bg-white">
      <div className="container-app py-10 grid gap-6 md:grid-cols-3 text-sm text-slate-600">
        <div>
          <div className="font-bold text-slate-900 mb-2">متجر الجزائر</div>
          <p>متجر إلكتروني موجه للسوق الجزائري. الطلبات تُراجع من الإدارة قبل الإرسال للمورد.</p>
        </div>
        <div>
          <div className="font-bold text-slate-900 mb-2">روابط</div>
          <div className="flex flex-col gap-2">
            <Link href="/products" className="hover:text-teal-700">المنتجات</Link>
            <Link href="/track-order" className="hover:text-teal-700">تتبع طلبك</Link>
            <Link href="/admin" className="hover:text-teal-700">لوحة الإدارة</Link>
          </div>
        </div>
        <div>
          <div className="font-bold text-slate-900 mb-2">ملاحظة مهمة</div>
          <p>الدفع عند الاستلام. يتم تأكيد الطلب هاتفياً/إدارياً قبل أي إرسال للمورد.</p>
        </div>
      </div>
      <div className="border-t border-slate-100 py-4 text-center text-xs text-slate-500">© {year ?? ''} متجر الجزائر</div>
    </footer>
  );
}
