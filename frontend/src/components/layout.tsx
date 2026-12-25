'use client';
import Link from 'next/link';
import { ShoppingCart, Store, Shield, Menu, X, Phone, Truck } from 'lucide-react';
import { useCart } from '@/store/cart';
import { useEffect, useState } from 'react';

export function Header() {
  const count = useCart((s) => s.count());
  const [mounted, setMounted] = useState(false);
  const [open, setOpen] = useState(false);
  useEffect(() => setMounted(true), []);
  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur">
      <div className="bg-teal-900 text-teal-50 text-xs">
        <div className="container-app py-2 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2"><Truck className="size-3.5" /><span>توصيل لـ 58 ولاية • الدفع عند الاستلام</span></div>
          <div className="hidden sm:flex items-center gap-2"><Phone className="size-3.5" /><span>دعم عبر واتساب</span></div>
        </div>
      </div>
      <div className="container-app flex h-16 items-center justify-between gap-4">
        <Link href="/" className="flex items-center gap-2 font-extrabold text-teal-800 text-lg">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo.png" alt="Sahlha" className="h-10 w-auto object-contain" />
        </Link>
        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-700">
          <Link href="/" className="hover:text-teal-700">الرئيسية</Link>
          <Link href="/products" className="hover:text-teal-700">المنتجات</Link>
          <Link href="/products?category=summer" className="hover:text-teal-700">عروض صيفية</Link>
          <Link href="/track-order" className="hover:text-teal-700">تتبع الطلب</Link>
          <Link href="/admin" className="hover:text-teal-700 flex items-center gap-1"><Shield className="size-4"/>الإدارة</Link>
        </nav>
        <div className="flex items-center gap-2">
          <Link href="/cart" className="btn btn-outline relative gap-2">
            <ShoppingCart className="size-4" />
            <span className="hidden sm:inline">السلة</span>
            {mounted && count > 0 && (
              <span className="absolute -top-2 -left-2 min-w-5 h-5 rounded-full bg-teal-700 px-1 text-[11px] text-white flex items-center justify-center">
                {count}
              </span>
            )}
          </Link>
          <button className="md:hidden btn btn-outline px-2" onClick={()=>setOpen(v=>!v)} aria-label="menu">
            {open ? <X className="size-5"/> : <Menu className="size-5"/>}
          </button>
        </div>
      </div>
      {open && (
        <div className="md:hidden border-t border-slate-200 bg-white">
          <div className="container-app py-3 flex flex-col gap-3 text-sm font-medium">
            <Link href="/" onClick={()=>setOpen(false)}>الرئيسية</Link>
            <Link href="/products" onClick={()=>setOpen(false)}>المنتجات</Link>
            <Link href="/track-order" onClick={()=>setOpen(false)}>تتبع الطلب</Link>
            <Link href="/admin" onClick={()=>setOpen(false)}>لوحة الإدارة</Link>
          </div>
        </div>
      )}
    </header>
  );
}

const FALLBACK_CATEGORIES = [
  { slug: 'beauty', name: 'تجميل وعناية' },
  { slug: 'home', name: 'ديكور منزلي' },
  { slug: 'kitchen', name: 'مطبخ' },
  { slug: 'summer', name: 'مستلزمات صيفية' },
];

export function Footer() {
  const [year, setYear] = useState<number | null>(null);
  const [categories, setCategories] = useState(FALLBACK_CATEGORIES);
  useEffect(() => {
    setYear(new Date().getFullYear());
    if (process.env.NEXT_PUBLIC_DEMO_MODE === 'true') return;
    fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api'}/categories`)
      .then((r) => (r.ok ? r.json() : []))
      .then((rows) => {
        if (Array.isArray(rows) && rows.length > 0) {
          setCategories(rows.slice(0, 5).map((c: { slug: string; name: string }) => ({ slug: c.slug, name: c.name })));
        }
      })
      .catch(() => { /* keep fallback */ });
  }, []);
  return (
    <footer className="mt-16 border-t border-slate-200 bg-white">
      <div className="container-app py-10 grid gap-8 md:grid-cols-4 text-sm text-slate-600">
        <div>
          <div className="mb-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo.png" alt="Sahlha" className="h-12 w-auto object-contain" />
          </div>
          <p className="leading-7">متجر إلكتروني جزائري شامل. نوفّر منتجات متنوعة مع الدفع عند الاستلام وتوصيل سريع.</p>
        </div>
        <div>
          <div className="font-bold text-slate-900 mb-2">روابط</div>
          <div className="flex flex-col gap-2">
            <Link href="/products" className="hover:text-teal-700">كل المنتجات</Link>
            <Link href="/track-order" className="hover:text-teal-700">تتبع طلبي</Link>
            <Link href="/cart" className="hover:text-teal-700">السلة</Link>
          </div>
        </div>
        <div>
          <div className="font-bold text-slate-900 mb-2">الفئات</div>
          <div className="flex flex-col gap-2">
            {categories.map((c) => (
              <Link key={c.slug} href={`/products?category=${encodeURIComponent(c.slug)}`} className="hover:text-teal-700">{c.name}</Link>
            ))}
          </div>
        </div>
        <div>
          <div className="font-bold text-slate-900 mb-2">الثقة والخدمة</div>
          <ul className="space-y-2 leading-7">
            <li>✅ الدفع عند الاستلام</li>
            <li>✅ تأكيد الطلب عبر الهاتف/واتساب</li>
            <li>✅ استبدال حسب سياسة المنتج</li>
          </ul>
        </div>
      </div>
      <div className="border-t border-slate-100 py-4 text-center text-xs text-slate-500">© {year ?? ''} Sahlhadz - الجزائر</div>
    </footer>
  );
}
