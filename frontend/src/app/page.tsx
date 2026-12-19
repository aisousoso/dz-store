import Link from 'next/link';
import { ArrowLeft, Truck, ShieldCheck, BadgeCheck, Package } from 'lucide-react';

export default function Home() {
  return (
    <div>
      <section className="bg-gradient-to-b from-teal-50 to-slate-50 border-b border-slate-200">
        <div className="container-app py-16 md:py-24 grid md:grid-cols-2 gap-10 items-center">
          <div>
            <span className="inline-flex items-center rounded-full bg-teal-100 text-teal-800 px-3 py-1 text-xs font-bold mb-4">
              موجه للسوق الجزائري • دفع عند الاستلام
            </span>
            <h1 className="text-3xl md:text-5xl font-extrabold leading-tight text-slate-900 mb-4">
              متجرك الإلكتروني الجاهز للنمو
            </h1>
            <p className="text-slate-600 text-lg leading-8 mb-8">
              واجهة عربية سريعة، إدارة كاملة للطلبات، وربط بالمورد عبر API الرسمية فقط بعد التحقق.
              كل طلب يُراجع إدارياً قبل أي إرسال للمورد.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link href="/products" className="btn btn-primary gap-2">
                تصفح المنتجات <ArrowLeft className="size-4" />
              </Link>
              <Link href="/track-order" className="btn btn-outline">تتبع طلبك</Link>
            </div>
          </div>
          <div className="card p-6 md:p-8 bg-white">
            <div className="grid grid-cols-2 gap-4">
              {[
                { icon: Truck, title: 'توصيل للولايات', desc: 'إدارة الشحن وحالة الطلب' },
                { icon: ShieldCheck, title: 'مراجعة قبل الإرسال', desc: 'لا إرسال للمورد دون موافقة' },
                { icon: BadgeCheck, title: 'تأكيد البيانات', desc: 'التحقق من الهاتف والعنوان' },
                { icon: Package, title: 'مزامنة المخزون', desc: 'أسعار ومخزون عبر API رسمية' },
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

      <section className="container-app py-14">
        <div className="flex items-end justify-between gap-4 mb-6">
          <div>
            <h2 className="text-2xl font-extrabold text-slate-900">كيف يعمل المتجر؟</h2>
            <p className="text-slate-600 mt-1">مسار واضح من الطلب إلى التوريد.</p>
          </div>
        </div>
        <div className="grid md:grid-cols-4 gap-4">
          {[
            ['1', 'الزبون يطلب', 'يختار المنتجات ويدخل معلوماته بدقة.'],
            ['2', 'مراجعة الإدارة', 'فريقك يتحقق ويوافق أو يرفض.'],
            ['3', 'إرسال للمورد', 'يتم عبر API الرسمية فقط بعد الموافقة.'],
            ['4', 'متابعة الشحن', 'تحديث الحالات والتواصل مع الزبون.'],
          ].map(([n, t, d]) => (
            <div key={n} className="card p-5">
              <div className="size-9 rounded-full bg-teal-700 text-white flex items-center justify-center font-bold mb-3">{n}</div>
              <div className="font-bold mb-1">{t}</div>
              <div className="text-sm text-slate-600 leading-7">{d}</div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
