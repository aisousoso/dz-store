'use client';
import { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import Link from 'next/link';
import { LayoutDashboard, Package, ShoppingCart, MessageSquare, LogOut, TrendingUp, Truck, Bot, Share2, FolderTree, Globe } from 'lucide-react';

export function AdminShell({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const path = usePathname();
  const [ready, setReady] = useState(false);
  const [user, setUser] = useState<any>(null);

  useEffect(() => {
    const token = localStorage.getItem('token');
    const u = localStorage.getItem('user');
    if (!token || !u) { router.replace('/admin/login'); return; }
    try {
      const parsed = JSON.parse(u);
      if (!['ADMIN', 'STAFF'].includes(parsed.role)) { router.replace('/admin/login'); return; }
      setUser(parsed);
      setReady(true);
    } catch { router.replace('/admin/login'); }
  }, [router]);

  const logout = () => { localStorage.removeItem('token'); localStorage.removeItem('user'); router.push('/admin/login'); };
  if (!ready) return <div className="min-h-screen flex items-center justify-center text-slate-500">جاري التحقق...</div>;

  const nav = [
    { href: '/admin', label: 'لوحة التحكم', icon: LayoutDashboard },
    { href: '/admin/orders', label: 'الطلبات', icon: ShoppingCart },
    { href: '/admin/products', label: 'المنتجات', icon: Package },
    { href: '/admin/categories', label: 'التصنيفات', icon: FolderTree },
    { href: '/admin/pricing', label: 'محرك التسعير', icon: TrendingUp },
    { href: '/admin/shipping', label: 'أسعار التوصيل', icon: Truck },
    { href: '/admin/marketing', label: 'التسويق والسوشيال', icon: Share2 },
    { href: '/admin/landing', label: 'صفحة هبوط', icon: Globe },
    { href: '/admin/messages', label: 'الرسائل والسجل', icon: MessageSquare },
    { href: '/admin/agents', label: 'وكلاء المتجر', icon: Bot },
  ];

  return (
    <div className="min-h-screen bg-slate-100">
      <div className="flex">
        <aside className="w-64 min-h-screen bg-slate-900 text-slate-100 p-4 hidden md:block">
          <div className="mb-4 inline-flex bg-white rounded-xl px-3 py-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo.png" alt="Sahlha" className="h-10 w-auto object-contain" />
          </div>
          <div className="text-xs text-slate-400 mb-6">{user?.name} ({user?.role})</div>
          <nav className="space-y-1">
            {nav.map((n) => {
              const active = path === n.href;
              return (
                <Link key={n.href} href={n.href} className={'flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm ' + (active ? 'bg-teal-700 text-white' : 'hover:bg-slate-800 text-slate-200')}>
                  <n.icon className="size-4" /> {n.label}
                </Link>
              );
            })}
          </nav>
          <button onClick={logout} className="mt-8 flex items-center gap-2 text-sm text-slate-300 hover:text-white"><LogOut className="size-4"/>تسجيل الخروج</button>
          <Link href="/" className="mt-4 block text-xs text-slate-400 hover:text-white">العودة للمتجر</Link>
        </aside>
        <div className="flex-1 min-w-0">
          <div className="md:hidden bg-slate-900 text-white p-3 flex items-center justify-between gap-2">
            <div className="bg-white rounded-lg px-2 py-1">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/logo.png" alt="Sahlha" className="h-8 w-auto object-contain" />
            </div>
            <div className="flex gap-3 text-xs overflow-auto">
              <Link href="/admin">الرئيسية</Link><Link href="/admin/orders">الطلبات</Link><Link href="/admin/products">المنتجات</Link><Link href="/admin/categories">التصنيفات</Link>
            </div>
          </div>
          <main className="p-4 md:p-6">{children}</main>
        </div>
      </div>
    </div>
  );
}
