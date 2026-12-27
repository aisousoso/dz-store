import Link from 'next/link';
import { ArrowLeft, Truck, ShieldCheck, BadgeCheck, Package, PhoneCall, Clock3, MapPin, Sparkles, ChevronLeft, ShoppingBag, Headphones, CheckCircle2 } from 'lucide-react';
import { formatDzd } from '@/lib/api';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api';

type Category = { id: string; name: string; slug: string };

type Product = {
  id: string;
  name: string;
  slug: string;
  salePrice: number | string;
  compareAtPrice?: number | string | null;
  stockQuantity: number;
  images?: { url: string }[];
};

async function getFeaturedProducts(): Promise<Product[]> {
  try {
    const res = await fetch(`${API_BASE}/products?limit=8&page=1`, { next: { revalidate: 120 } });
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data?.items) ? data.items : [];
  } catch {
    return [];
  }
}

const perks = [
  { icon: Truck, title: 'توصيل لـ 58 ولاية', desc: 'نوصل طلبك أينما كنت في الجزائر.' },
  { icon: ShieldCheck, title: 'الدفع عند الاستلام', desc: 'ادفع نقداً فقط عند استلام طلبك.' },
  { icon: PhoneCall, title: 'تأكيد قبل الشحن', desc: 'نتواصل معك لتأكيد الطلب والتفاصيل.' },
  { icon: Package, title: 'اختيار متنوع', desc: 'منتجات عملية بأسعار واضحة ومنافسة.' },
];

const steps = [
  { n: '1', title: 'اختر المنتج', desc: 'تصفح الفئات واختر ما يناسبك بسهولة.' },
  { n: '2', title: 'أكّد الطلب', desc: 'أدخل معلوماتك وسيتم تأكيد الطلب قبل الإرسال.' },
  { n: '3', title: 'استلم وادفع', desc: 'استلم طلبك عند الباب وادفع عند الاستلام.' },
];

const CATEGORY_THEMES: Record<string, { sub: string; icon: string; image: string }> = {
  beauty: {
    sub: 'Beauty & Care', icon: '✨',
    image: 'https://images.unsplash.com/photo-1596462502278-27bfdc403348?auto=format&fit=crop&w=800&q=80',
  },
  'حقيبة-الظهر-والموضة': {
    sub: 'Backpacks & Fashion', icon: '🎒',
    image: 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=800&q=80',
  },
  home: {
    sub: 'Home Decor', icon: '🏠',
    image: 'https://images.unsplash.com/photo-1616046229478-9901c5536a45?auto=format&fit=crop&w=800&q=80',
  },
  kitchen: {
    sub: 'Kitchen', icon: '🍳',
    image: 'https://images.unsplash.com/photo-1556911220-bffba0dcb6e7?auto=format&fit=crop&w=800&q=80',
  },
  'التخييم-و-التنزه': {
    sub: 'Camping & Hiking', icon: '🏕️',
    image: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=800&q=80',
  },
};
const FALLBACK_THEME = {
  sub: 'تسوّق الآن', icon: '🛍️',
  image: 'https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&w=800&q=80',
};
// Fallback in the same order as the live category list (التخييم و التنزه last).
const FALLBACK_CATEGORIES: Category[] = [
  { id: 'beauty', name: 'العناية و الجمال', slug: 'beauty' },
  { id: 'fashion', name: 'حقيبة الظهر والموضة', slug: 'حقيبة-الظهر-والموضة' },
  { id: 'home', name: 'ديكور منزلي', slug: 'home' },
  { id: 'kitchen', name: 'مطبخ', slug: 'kitchen' },
  { id: 'camping', name: 'التخييم و التنزه', slug: 'التخييم-و-التنزه' },
];

async function getHomeCategories(): Promise<Category[]> {
  try {
    const res = await fetch(`${API_BASE}/categories`, { next: { revalidate: 120 } });
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data) ? data.filter((c) => c?.id && c?.name && c?.slug) : [];
  } catch {
    return [];
  }
}

export default async function Home() {
  const [featured, liveCategories] = await Promise.all([getFeaturedProducts(), getHomeCategories()]);
  const homeCategories = liveCategories.length > 0 ? liveCategories : FALLBACK_CATEGORIES;

  return (
    <div className="bg-slate-50">
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-slate-200 bg-white">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_rgba(13,148,136,0.18),_transparent_45%),radial-gradient(ellipse_at_bottom_left,_rgba(251,191,36,0.12),_transparent_40%)]" />
        <div className="container-app relative py-14 md:py-20">
          <div className="grid lg:grid-cols-2 gap-10 items-center">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full bg-teal-50 border border-teal-200 text-teal-800 px-4 py-1.5 text-xs font-bold mb-5">
                <Sparkles className="size-3.5" />
                متجر جزائري موثوق • الدفع عند الاستلام
              </div>
              <h1 className="text-4xl md:text-6xl font-extrabold leading-[1.15] text-slate-900 mb-5">
                تسوّق بذكاء.
                <span className="block text-teal-700 mt-2">واستلم بثقة.</span>
              </h1>
              <p className="text-slate-600 text-lg leading-8 mb-8 max-w-xl">
                اكتشف منتجات مختارة بعناية مع أسعار واضحة، توصيل إلى كل ولايات الجزائر،
                وتأكيد الطلب قبل الشحن لتجربة شراء سهلة وآمنة.
              </p>
              <div className="flex flex-wrap gap-3">
                <Link href="/products" className="btn btn-primary gap-2 px-6 py-3 text-base shadow-sm">
                  تسوّق الآن <ArrowLeft className="size-4" />
                </Link>
                <Link href="/track-order" className="btn btn-outline px-6 py-3 text-base bg-white">
                  تتبّع طلبك
                </Link>
              </div>

              <div className="mt-8 grid grid-cols-3 gap-3 max-w-lg">
                {[
                  { value: '58', label: 'ولاية', sub: 'توصيل وطني' },
                  { value: 'COD', label: 'دفع آمن', sub: 'عند الاستلام' },
                  { value: '100%', label: 'تأكيد', sub: 'قبل الشحن' },
                ].map((s) => (
                  <div key={s.label} className="rounded-2xl border border-slate-200 bg-white/80 backdrop-blur p-4">
                    <div className="text-2xl font-extrabold text-slate-900">{s.value}</div>
                    <div className="text-sm font-semibold text-teal-700">{s.label}</div>
                    <div className="text-xs text-slate-500 mt-0.5">{s.sub}</div>
                  </div>
                ))}
              </div>
            </div>

            <div className="relative">
              <div className="rounded-3xl border border-slate-200 bg-gradient-to-br from-slate-900 via-teal-950 to-slate-900 p-6 md:p-8 text-white shadow-xl">
                <div className="flex items-center justify-between mb-6">
                  <div>
                    <div className="text-sm text-teal-200 font-medium">Sahlhadz</div>
                    <div className="text-2xl font-extrabold mt-1">كل ما تحتاجه في مكان واحد</div>
                  </div>
                  <div className="size-12 rounded-2xl bg-white/10 flex items-center justify-center">
                    <ShoppingBag className="size-6 text-teal-200" />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  {perks.map((f) => (
                    <div key={f.title} className="rounded-2xl bg-white/8 border border-white/10 p-4 backdrop-blur">
                      <f.icon className="size-5 text-teal-300 mb-2" />
                      <div className="font-bold text-sm mb-1">{f.title}</div>
                      <div className="text-xs text-slate-300 leading-6">{f.desc}</div>
                    </div>
                  ))}
                </div>

                <div className="mt-5 flex items-center gap-3 rounded-2xl bg-white/10 border border-white/10 p-4">
                  <div className="size-10 rounded-xl bg-amber-400/20 flex items-center justify-center shrink-0">
                    <Clock3 className="size-5 text-amber-300" />
                  </div>
                  <div>
                    <div className="font-semibold text-sm">طلب سريع وبسيط</div>
                    <div className="text-xs text-slate-300 mt-0.5">اختر المنتج، أدخل العنوان، وأكّد الطلب في دقائق.</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Trust strip */}
      <section className="border-b border-slate-200 bg-white">
        <div className="container-app py-5 grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { icon: Truck, text: 'توصيل سريع لكل الولايات' },
            { icon: ShieldCheck, text: 'الدفع عند الاستلام' },
            { icon: BadgeCheck, text: 'تأكيد الطلب قبل الشحن' },
            { icon: Headphones, text: 'متابعة ودعم للزبون' },
          ].map((item) => (
            <div key={item.text} className="flex items-center gap-3 text-sm text-slate-700">
              <div className="size-10 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center shrink-0">
                <item.icon className="size-5" />
              </div>
              <span className="font-medium leading-6">{item.text}</span>
            </div>
          ))}
        </div>
      </section>

      {/* Categories */}
      <section className="container-app py-14">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
          <div>
            <span className="text-teal-700 font-bold text-sm">الفئات</span>
            <h2 className="text-3xl font-extrabold text-slate-900 mt-1">تسوّق حسب الفئة</h2>
            <p className="text-slate-600 mt-2">اختر الفئة المناسبة ({homeCategories.map((c) => c.name).join(' • ')}) وابدأ التسوق بسرعة.</p>
          </div>
          <Link href="/products" className="inline-flex items-center gap-1 text-teal-700 font-semibold text-sm hover:underline">
            عرض كل المنتجات <ChevronLeft className="size-4" />
          </Link>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          {homeCategories.map((c) => {
            const theme = CATEGORY_THEMES[c.slug] || FALLBACK_THEME;
            return (
              <Link key={c.id} href={`/products?category=${encodeURIComponent(c.slug)}`} className="group card overflow-hidden hover:shadow-lg hover:-translate-y-0.5 transition-all duration-200 border border-slate-200 bg-white">
                <div className="aspect-[4/5] bg-slate-100 overflow-hidden relative">
                  <img src={theme.image} alt={c.name} className="w-full h-full object-cover group-hover:scale-[1.04] transition duration-300" loading="lazy" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/15 to-transparent" />
                  <div className="absolute bottom-0 right-0 left-0 p-4 text-white">
                    <div className="text-xl mb-1" aria-hidden="true">{theme.icon}</div>
                    <div className="font-extrabold text-base md:text-lg leading-7">{c.name}</div>
                    <div className="text-xs text-white/80 mt-1">{theme.sub}</div>
                    <div className="mt-3 text-xs font-semibold inline-flex items-center gap-1 text-teal-100">
                      تصفّح الآن <ChevronLeft className="size-3.5" />
                    </div>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Featured products */}
      <section className="bg-white border-y border-slate-200 py-14">
        <div className="container-app">
          <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
            <div>
              <span className="text-teal-700 font-bold text-sm">مختاراتنا</span>
              <h2 className="text-3xl font-extrabold text-slate-900 mt-1">منتجات مميزة</h2>
              <p className="text-slate-600 mt-2">اكتشف أحدث المنتجات المتوفرة للطلب الآن.</p>
            </div>
            <Link href="/products" className="btn btn-outline">كل المنتجات</Link>
          </div>

          {featured.length > 0 ? (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-5">
              {featured.map((p) => {
                const img = p.images?.[0]?.url;
                const stock = Number(p.stockQuantity ?? 0);
                return (
                  <Link key={p.id} href={`/products/${p.slug}`} className="group card overflow-hidden bg-white hover:shadow-lg transition-all duration-200">
                    <div className="aspect-square bg-slate-100 overflow-hidden relative">
                      {img ? (
                        <img src={img} alt={p.name} className="w-full h-full object-cover group-hover:scale-[1.03] transition duration-300" loading="lazy" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-slate-400"><ShoppingBag className="size-10" /></div>
                      )}
                      <div className="absolute top-3 right-3">
                        <span className={`text-[11px] font-bold px-2.5 py-1 rounded-full ${stock > 0 ? 'bg-white/95 text-green-700' : 'bg-white/95 text-red-600'}`}>
                          {stock > 0 ? 'متوفر' : 'غير متوفر'}
                        </span>
                      </div>
                    </div>
                    <div className="p-4">
                      <div className="font-bold text-sm leading-6 line-clamp-2 min-h-[3rem] text-slate-900">{p.name}</div>
                      <div className="mt-3 flex items-center justify-between gap-2">
                        <span className="text-teal-800 font-extrabold text-base">{formatDzd(p.salePrice)}</span>
                        <span className="text-xs font-semibold text-teal-700 inline-flex items-center gap-1">
                          عرض <ChevronLeft className="size-3.5" />
                        </span>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          ) : (
            <div className="card p-10 text-center">
              <ShoppingBag className="size-12 text-slate-300 mx-auto mb-3" />
              <div className="font-bold text-slate-900 mb-1">المنتجات قادمة قريباً</div>
              <p className="text-sm text-slate-600">سيتم عرض المنتجات هنا فور نشرها من لوحة الإدارة.</p>
            </div>
          )}
        </div>
      </section>

      {/* How it works */}
      <section className="container-app py-14">
        <div className="text-center mb-10">
          <span className="text-teal-700 font-bold text-sm">كيف تشتري؟</span>
          <h2 className="text-3xl font-extrabold text-slate-900 mt-1">3 خطوات بسيطة</h2>
          <p className="text-slate-600 mt-2">من الاختيار إلى باب بيتك.</p>
        </div>
        <div className="grid md:grid-cols-3 gap-5">
          {steps.map((step) => (
            <div key={step.n} className="card p-6 bg-white relative">
              <div className="size-11 rounded-2xl bg-teal-700 text-white font-extrabold flex items-center justify-center mb-4">
                {step.n}
              </div>
              <h3 className="font-extrabold text-lg text-slate-900 mb-2">{step.title}</h3>
              <p className="text-slate-600 leading-7 text-sm">{step.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Value / trust */}
      <section className="container-app pb-14">
        <div className="grid lg:grid-cols-2 gap-6">
          <div className="card p-7 md:p-8 bg-white">
            <span className="text-teal-700 font-bold text-sm">لماذا Sahlhadz؟</span>
            <h2 className="text-2xl md:text-3xl font-extrabold text-slate-900 mt-2 mb-6">تجربة شراء مصمّمة لراحة الزبون</h2>
            <div className="space-y-4">
              {[
                'أسعار واضحة بالدينار الجزائري بدون مفاجآت.',
                'تأكيد الطلب قبل الشحن لتفادي الأخطاء.',
                'الدفع عند الاستلام لراحة وأمان أكبر.',
                'تغطية توصيل لكل ولايات الجزائر.',
              ].map((text) => (
                <div key={text} className="flex items-start gap-3">
                  <CheckCircle2 className="size-5 text-teal-700 mt-0.5 shrink-0" />
                  <p className="text-slate-700 leading-7">{text}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="card p-7 md:p-8 bg-gradient-to-br from-teal-800 to-slate-900 text-white flex flex-col justify-between">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full bg-white/10 border border-white/15 px-3 py-1 text-xs font-semibold text-teal-100 mb-4">
                <MapPin className="size-3.5" /> الجزائر، 58 ولاية
              </div>
              <h2 className="text-2xl md:text-3xl font-extrabold mb-3">جاهز تبدأ طلبك؟</h2>
              <p className="text-slate-200 leading-8 max-w-md">
                تصفح المنتجات، اختر ما يناسبك، وأكمل الطلب بسهولة. سنتكفل بالباقي.
              </p>
            </div>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/products" className="btn bg-white text-slate-900 hover:bg-slate-100 gap-2">
                تصفح المنتجات <ArrowLeft className="size-4" />
              </Link>
              <Link href="/track-order" className="btn border border-white/25 text-white hover:bg-white/10">
                تتبّع طلبي
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
