'use client';
import { useEffect, useState } from 'react';
import { AdminShell } from '@/components/admin-shell';
import { api } from '@/lib/api';
import { ExternalLink, Copy, Globe, Link2 } from 'lucide-react';

type MarketingSettings = { storeName: string; storeUrl: string; whatsapp: string };

const DEFAULTS: MarketingSettings = {
  storeName: 'DZ Store',
  storeUrl: 'https://dz-store-algerie.vercel.app',
  whatsapp: '',
};

export default function AdminLandingPage() {
  const [settings, setSettings] = useState<MarketingSettings>(DEFAULTS);
  const [notice, setNotice] = useState('');

  useEffect(() => {
    (async () => {
      try {
        const rows = await api<Array<{ key: string; value: any }>>('/admin/settings');
        const row = (rows || []).find((r) => r.key === 'marketing.socials');
        if (row?.value && typeof row.value === 'object') {
          setSettings((p) => ({ ...p, ...row.value }));
        }
      } catch {
        // ignore, use defaults
      }
    })();
  }, []);

  const copy = async (text: string) => {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setNotice('تم النسخ.');
      setTimeout(() => setNotice(''), 1500);
    } catch {
      setNotice('تعذر النسخ.');
    }
  };

  const landingText = `اسم المتجر: ${settings.storeName}\nرابط المتجر: ${settings.storeUrl}\nالطلب عبر واتساب: ${settings.whatsapp || 'أضف رقم واتساب من صفحة التسويق'}\n\nعرض: تسوّق الآن والدفع عند الاستلام مع توصيل لكل الولايات.`;

  return (
    <AdminShell>
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-extrabold text-slate-900">صفحة الهبوط</h1>
          <p className="text-sm text-slate-600 mt-1">أنشئ صفحة هبوط لعرض عرضك وروابط متجرك. يمكنك استخدام Google Sites مجاناً.</p>
        </div>
        <a href="https://sites.google.com/" target="_blank" rel="noopener noreferrer" className="btn btn-primary gap-2">
          <Globe className="size-4" /> فتح Google Sites
        </a>
      </div>

      {notice && <div className="card p-3 mb-4 bg-emerald-50 border-emerald-200 text-emerald-800 text-sm">{notice}</div>}

      <div className="grid lg:grid-cols-2 gap-6">
        <div className="card p-5">
          <div className="flex items-center gap-2 mb-1">
            <Globe className="size-5 text-teal-700" />
            <h2 className="font-bold text-slate-900">إنشاء صفحة هبوط على Google Sites</h2>
          </div>
          <p className="text-sm text-slate-500 mb-4">خطوات بسيطة:</p>
          <ol className="space-y-3 text-sm text-slate-700 leading-7 list-decimal pr-5">
            <li>اضغط <strong>فتح Google Sites</strong> وسجّل الدخول بحساب Google.</li>
            <li>اختر قالباً فارغاً أو قالب صفحة هبوط.</li>
            <li>ضع عنوان العرض، صورة المنتج، ووصفاً قصيراً.</li>
            <li>أضف زراً (زر/رابط) إلى رابط متجرك أو رقم واتساب.</li>
            <li>انشر الصفحة وانسخ رابطها واستخدمه في الإعلانات.</li>
          </ol>
          <div className="mt-5 flex flex-wrap gap-2">
            <a href="https://sites.google.com/" target="_blank" rel="noopener noreferrer" className="btn btn-outline gap-2">
              <ExternalLink className="size-4" /> Google Sites
            </a>
            <a href={settings.storeUrl} target="_blank" rel="noopener noreferrer" className="btn btn-outline gap-2">
              <ExternalLink className="size-4" /> فتح المتجر
            </a>
          </div>
        </div>

        <div className="card p-5">
          <div className="flex items-center gap-2 mb-1">
            <Link2 className="size-5 text-teal-700" />
            <h2 className="font-bold text-slate-900">معلومات جاهزة للنسخ</h2>
          </div>
          <p className="text-sm text-slate-500 mb-4">انسخ هذه المعلومات وضعها في صفحة الهبوط.</p>

          <div className="space-y-3">
            <div className="rounded-xl border border-slate-200 p-3">
              <div className="text-xs text-slate-500 mb-1">رابط المتجر</div>
              <div className="flex items-center justify-between gap-2">
                <div className="text-sm font-medium break-all" dir="ltr">{settings.storeUrl}</div>
                <button className="btn btn-outline px-3 py-2" onClick={() => copy(settings.storeUrl)}><Copy className="size-4" /></button>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 p-3">
              <div className="text-xs text-slate-500 mb-1">واتساب</div>
              <div className="flex items-center justify-between gap-2">
                <div className="text-sm font-medium break-all" dir="ltr">{settings.whatsapp || 'غير مضبوط'}</div>
                <button className="btn btn-outline px-3 py-2" onClick={() => copy(settings.whatsapp)} disabled={!settings.whatsapp}><Copy className="size-4" /></button>
              </div>
            </div>

            <label className="block">
              <div className="text-xs text-slate-500 mb-1">نص جاهز</div>
              <textarea className="input min-h-[150px]" readOnly value={landingText} />
            </label>
            <button className="btn btn-outline gap-2" onClick={() => copy(landingText)}><Copy className="size-4" /> نسخ النص</button>
          </div>
        </div>
      </div>
    </AdminShell>
  );
}
