'use client';
import { useEffect, useState } from 'react';
import { AdminShell } from '@/components/admin-shell';
import { api } from '@/lib/api';
import { ExternalLink, Save, Copy, Link2, Megaphone, Search } from 'lucide-react';

type MarketingSettings = {
  storeName: string;
  storeUrl: string;
  facebookPage: string;
  instagram: string;
  tiktok: string;
  youtube: string;
  whatsapp: string;
  adsLibraryQuery: string;
  tiktokAdsQuery: string;
};

const DEFAULTS: MarketingSettings = {
  storeName: 'DZ Store',
  storeUrl: 'https://dz-store-algerie.vercel.app',
  facebookPage: '',
  instagram: '',
  tiktok: '',
  youtube: '',
  whatsapp: '',
  adsLibraryQuery: '',
  tiktokAdsQuery: '',
};

const KEY = 'marketing.socials';

export default function AdminMarketingPage() {
  const [form, setForm] = useState<MarketingSettings>(DEFAULTS);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    (async () => {
      try {
        const rows = await api<Array<{ key: string; value: any }>>('/admin/settings');
        const row = (rows || []).find((r) => r.key === KEY);
        if (row?.value && typeof row.value === 'object') {
          setForm({ ...DEFAULTS, ...row.value });
        }
      } catch (e: any) {
        setError(e.message || 'تعذر تحميل الإعدادات.');
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const set = (k: keyof MarketingSettings, v: string) => setForm((p) => ({ ...p, [k]: v }));

  const save = async () => {
    setSaving(true); setError(''); setNotice('');
    try {
      await api(`/admin/settings/${encodeURIComponent(KEY)}`, {
        method: 'PUT',
        body: JSON.stringify({ value: form }),
      });
      setNotice('تم حفظ الروابط.');
    } catch (e: any) {
      setError(e.message || 'تعذر الحفظ.');
    } finally {
      setSaving(false);
    }
  };

  const open = (url: string) => {
    if (!url) return;
    const safe = /^https?:\/\//i.test(url) ? url : `https://${url}`;
    window.open(safe, '_blank', 'noopener,noreferrer');
  };

  const copy = async (text: string) => {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setNotice('تم النسخ.');
    } catch {
      setError('تعذر النسخ من المتصفح.');
    }
  };

  const caption = `🛍️ ${form.storeName}\nاطلب الآن من متجرنا:\n${form.storeUrl}\nالدفع عند الاستلام 🚚\n#الجزائر #تسوق #DZStore #COD`;
  const adsLibraryUrl = `https://www.facebook.com/ads/library/?active_status=active&ad_type=all&country=DZ&is_targeted_country=false&media_type=all&q=${encodeURIComponent(form.adsLibraryQuery || form.storeName || 'ecommerce')}&search_type=keyword_unordered`;
  const tiktokCreativeUrl = 'https://ads.tiktok.com/business/creativecenter/inspiration/topads/pc/en?region=DZ';
  const tiktokSearchUrl = form.tiktokAdsQuery
    ? `https://www.tiktok.com/search?q=${encodeURIComponent(form.tiktokAdsQuery)}`
    : 'https://www.tiktok.com/';

  const linkFields: Array<{ key: keyof MarketingSettings; label: string; placeholder: string }> = [
    { key: 'facebookPage', label: 'فيسبوك', placeholder: 'https://facebook.com/...' },
    { key: 'instagram', label: 'إنستغرام', placeholder: 'https://instagram.com/...' },
    { key: 'tiktok', label: 'تيك توك', placeholder: 'https://tiktok.com/@...' },
    { key: 'youtube', label: 'يوتيوب', placeholder: 'https://youtube.com/...' },
    { key: 'whatsapp', label: 'واتساب', placeholder: 'https://wa.me/213...' },
  ];

  return (
    <AdminShell>
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-extrabold text-slate-900">التسويق ووسائل التواصل</h1>
          <p className="text-sm text-slate-600 mt-1">احفظ روابط متجرك وصفحاتك، وانسخ نصوصاً جاهزة، وافتح أدوات البحث عن الإعلانات.</p>
        </div>
        <button onClick={save} disabled={saving || loading} className="btn btn-primary gap-2">
          <Save className="size-4" /> {saving ? 'جارٍ الحفظ...' : 'حفظ الإعدادات'}
        </button>
      </div>

      {error && <div className="card p-4 mb-4 bg-red-50 border-red-200 text-red-700 text-sm">{error}</div>}
      {notice && <div className="card p-4 mb-4 bg-emerald-50 border-emerald-200 text-emerald-800 text-sm">{notice}</div>}

      <div className="grid xl:grid-cols-2 gap-6">
        <div className="space-y-6">
          <div className="card p-5">
            <div className="flex items-center gap-2 mb-1">
              <Link2 className="size-5 text-teal-700" />
              <h2 className="font-bold text-slate-900">روابط المتجر</h2>
            </div>
            <p className="text-sm text-slate-500 mb-4">هذه المعلومات تُستخدم في النصوص الترويجية والروابط.</p>
            <div className="space-y-4">
              <label className="block text-sm">
                <span className="text-slate-700 font-medium">اسم المتجر</span>
                <input className="input mt-1" value={form.storeName} onChange={(e) => set('storeName', e.target.value)} placeholder="DZ Store" />
              </label>
              <label className="block text-sm">
                <span className="text-slate-700 font-medium">رابط المتجر</span>
                <div className="mt-1 flex gap-2">
                  <input className="input flex-1" dir="ltr" value={form.storeUrl} onChange={(e) => set('storeUrl', e.target.value)} placeholder="https://..." />
                  <button type="button" className="btn btn-outline px-3" onClick={() => open(form.storeUrl)} disabled={!form.storeUrl} title="فتح"><ExternalLink className="size-4" /></button>
                  <button type="button" className="btn btn-outline px-3" onClick={() => copy(form.storeUrl)} disabled={!form.storeUrl} title="نسخ"><Copy className="size-4" /></button>
                </div>
              </label>
            </div>
          </div>

          <div className="card p-5">
            <div className="flex items-center gap-2 mb-1">
              <Megaphone className="size-5 text-teal-700" />
              <h2 className="font-bold text-slate-900">صفحات التواصل الاجتماعي</h2>
            </div>
            <p className="text-sm text-slate-500 mb-4">احفظ روابط صفحاتك لتصل إليها بسرعة عند النشر.</p>
            <div className="space-y-4">
              {linkFields.map((field) => (
                <label key={field.key} className="block text-sm">
                  <span className="text-slate-700 font-medium">{field.label}</span>
                  <div className="mt-1 flex gap-2">
                    <input className="input flex-1" dir="ltr" value={form[field.key]} onChange={(e) => set(field.key, e.target.value)} placeholder={field.placeholder} />
                    <button type="button" className="btn btn-outline px-3" onClick={() => open(form[field.key])} disabled={!form[field.key]} title="فتح">
                      <ExternalLink className="size-4" />
                    </button>
                  </div>
                </label>
              ))}
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <div className="card p-5">
            <h2 className="font-bold text-slate-900 mb-1">نص ترويجي جاهز</h2>
            <p className="text-sm text-slate-500 mb-4">انسخ النص وعدّله ثم انشره يدوياً على صفحاتك.</p>
            <textarea className="input min-h-[170px]" value={caption} readOnly />
            <div className="flex flex-wrap gap-2 mt-3">
              <button type="button" className="btn btn-outline gap-2" onClick={() => copy(caption)}><Copy className="size-4" /> نسخ النص</button>
              <button type="button" className="btn btn-outline gap-2" onClick={() => copy(form.storeUrl)} disabled={!form.storeUrl}><Copy className="size-4" /> نسخ رابط المتجر</button>
            </div>
          </div>

          <div className="card p-5">
            <div className="flex items-center gap-2 mb-1">
              <Search className="size-5 text-teal-700" />
              <h2 className="font-bold text-slate-900">أدوات البحث عن الإعلانات</h2>
            </div>
            <p className="text-sm text-slate-500 mb-4">أدوات خارجية لمشاهدة أفكار الإعلانات والمنافسين. لا يتم نشر أو استيراد أي شيء تلقائياً.</p>

            <div className="space-y-4">
              <div className="rounded-xl border border-slate-200 p-4">
                <label className="block text-sm">
                  <span className="text-slate-700 font-medium">بحث في Meta Ads Library</span>
                  <div className="text-xs text-slate-500 mt-1 mb-2">اكتب اسم منتج أو كلمة مثل: dropshipping الجزائر</div>
                  <input className="input" value={form.adsLibraryQuery} onChange={(e) => set('adsLibraryQuery', e.target.value)} placeholder="مثال: حقيبة ظهر" />
                </label>
                <button type="button" className="btn btn-outline mt-3" onClick={() => open(adsLibraryUrl)}>فتح Meta Ads Library</button>
              </div>

              <div className="rounded-xl border border-slate-200 p-4">
                <label className="block text-sm">
                  <span className="text-slate-700 font-medium">بحث في TikTok</span>
                  <div className="text-xs text-slate-500 mt-1 mb-2">ابحث عن فيديوهات أو منتجات مشابهة.</div>
                  <input className="input" value={form.tiktokAdsQuery} onChange={(e) => set('tiktokAdsQuery', e.target.value)} placeholder="مثال: kitchen gadgets" />
                </label>
                <div className="flex flex-wrap gap-2 mt-3">
                  <button type="button" className="btn btn-outline" onClick={() => open(tiktokSearchUrl)}>فتح بحث TikTok</button>
                  <button type="button" className="btn btn-outline" onClick={() => open(tiktokCreativeUrl)}>TikTok Creative Center</button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </AdminShell>
  );
}
