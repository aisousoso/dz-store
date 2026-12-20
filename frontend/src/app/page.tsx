import Link from 'next/link';
import { ArrowLeft, Truck, ShieldCheck, BadgeCheck, Package, Star, PhoneCall } from 'lucide-react';
import { CATEGORIES } from '@/lib/dz';
import { getFeaturedProducts } from '@/lib/demo-data';
import { DEMO_MODE, formatDzd } from '@/lib/api';

export default function Home() {
  const featured = DEMO_MODE ? getFeaturedProducts() : [];
  return (
    <div>
      <section className="bg-gradient-to-b from-teal-50 via-white to-slate-50 border-b border-slate-200">
        <div className="container-app py-14 md:py-20 grid md:grid-cols-2 gap-10 items-center">
          <div>
            <span className="inline-flex items-center rounded-full bg-teal-100 text-teal-800 px-3 py-1 text-xs font-bold mb-4">
              الدفع عند الاستلام • توصيل 58 ولاية
            </span>
            <h1 className="text-3xl md:text-5xl font-extrabold leading-tight text-slate-900 mb-4">
              متجرك الشامل في الجزائر
              <span className="block text-teal-700 mt-2">تسوّق بثقة واطلب بسهولة</span>
            </h1>
            <p className="text-slate-600 text-lg leading-8 mb-8">
              تجميل، أزياء، ديكور، إلكترونيات، ومستلزمات صيفية — في مكان واحد. 
              نؤكد طلبك قبل الشحن لتقليل الأخطاء وضمان تجربة ممتازة.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link href="/products" className="btn btn-primary gap-2">
                تصفح المنتجات <ArrowLeft className="size-4" />
              </Link>
              <Link href="/track-order" className="btn btn-outline">تتبع طلبي</Link>
            </div>
            <div className="mt-6 flex flex-wrap gap-4 text-sm text-slate-600">
              <span className="flex items-center gap-1"><Star className="size-4 text-amber-500"/>منتجات مختارة</span>
              <span className="flex items-center gap-1"><PhoneCall className="size-4 text-teal-700"/>تأكيد عبر الهاتف/واتساب</span>
            </div>
          </div>
          <div className="card p-6 md:p-8 bg-white">
            <div className="grid grid-cols-2 gap-4">
              {[
                { icon: Truck, title: 'توصيل لكل الولايات', desc: 'شحن عبر شركات موثوقة مع تتبع.' },
                { icon: ShieldCheck, title: 'الدفع عند الاستلام', desc: 'ادفع عندما تستلم طلبك.' },
                { icon: BadgeCheck, title: 'تأكيد الطلب', desc: 'نتصل بك لتأكيد التفاصيل قبل الإرسال.' },
                { icon: Package, title: 'منتجات متنوعة', desc: 'فئات متعددة تلبي احتياجاتك اليومية.' },
              ].map((f) => (
                <div key={f.title} className="rounded-xl bg-slate-50 p-4 border border-slate-100">
                  <f.icon className="size-6 text-teal-700 mb-2" />
                  <div className="font-bold text-sm mb-1">{f.title}</div>
                  <div className="text-xs text-slate-600 leading-6">{f.desc}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="container-app py-12">
        <div className="flex items-end justify-between gap-4 mb-6">
          <div>
            <h2 className="text-2xl font-extrabold text-slate-900">تسوّق حسب الفئة</h2>
            <p className="text-slate-600 mt-1">اختر الفئة المناسبة وابدأ التسوق بسرعة.</p>
          </div>
          <Link href="/products" className="text-teal-700 font-semibold text-sm hover:underline">عرض الكل</Link>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          {CATEGORIES.map((c) => (
            <Link key={c.id} href={`/products?category=${c.slug}`} className={`card p-4 hover:shadow-md transition border ${c.color}`}>
              <div className="text-2xl mb-2">{c.icon}</div>
              <div className="font-bold text-sm">{c.nameAr}</div>
              <div className="text-[11px] opacity-80 mt-1">{c.nameFr}</div>
            </Link>
          ))}
        </div>
      </section>

      <section className="container-app pb-4">
        <div className="flex items-end justify-between gap-4 mb-6">
          <div>
            <h2 className="text-2xl font-extrabold text-slate-900">منتجات مختارة</h2>
            <p className="text-slate-600 mt-1">أفضل العروض والمنتجات الأكثر طلباً.</p>
          </div>
          <Link href="/products" className="text-teal-700 font-semibold text-sm hover:underline">كل المنتجات</Link>
        </div>
        {featured.length > 0 ? (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {featured.map((p) => (
              <Link key={p.id} href={`/products/${p.slug}`} className="card overflow-hidden hover:shadow-md transition group">
                <div className="aspect-square bg-slate-100 overflow-hidden">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={p.image} alt={p.name} className="w-full h-full object-cover group-hover:scale-[1.02] transition" loading="lazy" />
                </div>
                <div className="p-3">
                  <div className="font-bold text-sm line-clamp-2 min-h-[2.5rem]">{p.name}</div>
                  <div className="mt-2 flex items-center gap-2">
                    <span className="text-teal-800 font-extrabold">{formatDzd(p.salePrice)}</span>
                    {p.compareAtPrice && <span className="text-xs text-slate-400 line-through">{formatDzd(p.compareAtPrice)}</span>}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <div className="card p-6 text-center text-sm text-slate-600">
            ستظهر المنتجات هنا بعد إضافتها واعتمادها من لوحة الإدارة.
          </div>
        )}
      </section>

      <section className="container-app py-12">
        <div className="card p-6 md:p-8 bg-slate-900 text-white">
          <div className="grid md:grid-cols-3 gap-6 items-center">
            <div className="md:col-span-2">
              <h2 className="text-2xl font-extrabold mb-2">جاهز للطلب؟</h2>
              <p className="text-slate-300 leading-7">اطلب الآن والدفع عند الاستلام. سنقوم بتأكيد طلبك هاتفياً/عبر واتساب قبل الإرسال.</p>
            </div>
            <div className="flex md:justify-end">
              <Link href="/products" className="btn bg-white text-slate-900 hover:bg-slate-100 w-full md:w-auto">ابدأ التسوق</Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
