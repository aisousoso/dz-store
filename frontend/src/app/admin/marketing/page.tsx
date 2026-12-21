'use client';
import { useEffect, useState } from 'react';
import { AdminShell } from '@/components/admin-shell';
import { api } from '@/lib/api';
import { ExternalLink, Save, Copy, Megaphone } from 'lucide-react';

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
        setError(e.message);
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
      setNotice('تم حفظ روابط التسويق في قاعدة البيانات.');
    } catch (e: any) {
      setError(e.message);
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
  const tiktokCreativeUrl = `https://ads.tiktok.com/business/creativecenter/inspiration/topads/pc/en?region=DZ`;
  const tiktokSearchUrl = form.tiktokAdsQuery
    ? `https://www.tiktok.com/search?q=${encodeURIComponent(form.tiktokAdsQuery)}`
    : 'https://www.tiktok.com/';

  return (
    <AdminShell>
      <div className="mb-6 flex items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold">التسويق ووسائل التواصل</h1>
          <p className="text-sm text-slate-600">احفظ روابط صفحاتك وافتح أدوات Ads Library/TikTok للترويج. لا يتم نشر أي شيء تلقائياً دون إذنك.</p>
        </div>
        <button onClick={save} disabled={saving || loading} className="btn btn-primary gap-2">
          <Save className="size-4" /> {saving ? 'يحفظ...' : 'حفظ الروابط'}
        </button>
      </div>

      {error && <div className="card p-4 mb-4 bg-red-50 border-red-200 text-red-700 text-sm">{error}</div>}
      {notice && <div className="card p-4 mb-4 bg-emerald-50 border-emerald-200 text-emerald-700 text-sm">{notice}</div>}

      <div className="grid lg:grid-cols-2 gap-4">
        <div className="card p-5 space-y-4">
          <h2 className="font-bold flex items-center gap-2"><Megaphone className="size-4" /> روابط المتجر والصفحات</h2>
          {([
            ['storeName', 'اسم المتجر'],
            ['storeUrl', 'رابط المتجر'],
            ['facebookPage', 'رابط صفحة فيسبوك'],
            ['instagram', 'رابط إنستغرام'],
            ['tiktok', 'رابط تيك توك'],
            ['youtube', 'رابط يوتيوب'],
            ['whatsapp', 'رقم/رابط واتساب'],
          ] as Array<[keyof MarketingSettings, string]>).map(([key, label]) => (
            <label key={key} className="block text-sm">
              <span className="text-slate-600">{label}</span>
              <div className="mt-1 flex gap-2">
                <input className="input flex-1" value={form[key]} onChange={(e) => set(key, e.target.value)} placeholder={label} />
                <button type="button" className="btn btn-outline px-3" onClick={() => open(form[key])} disabled={!form[key]}>
                  <ExternalLink className="size-4" />
                </button>
              </div>
            </label>
          ))}
        </div>

        <div className="space-y-4">
          <div className="card p-5 space-y-3">
            <h2 className="font-bold">أدوات البحث والإعلانات</h2>
            <label className="block text-sm">
              <span className="text-slate-600">كلمة بحث في Meta Ads Library</span>
              <input className="input mt-1" value={form.adsLibraryQuery} onChange={(e) => set('adsLibraryQuery', e.target.value)} placeholder="مثال: dropshipping الجزائر / اسم منتج" />
            </label>
            <div className="flex flex-wrap gap-2">
              <button type="button" className="btn btn-outline" onClick={() => open(adsLibraryUrl)}>فتح Meta Ads Library</button>
            </div>

            <label className="block text-sm mt-3">
              <span className="text-slate-600">كلمة بحث TikTok</span>
              <input className="input mt-1" value={form.tiktokAdsQuery} onChange={(e) => set('tiktokAdsQuery', e.target.value)} placeholder="مثال: منتجك أو niche" />
            </label>
            <div className="flex flex-wrap gap-2">
              <button type="button" className="btn btn-outline" onClick={() => open(tiktokSearchUrl)}>فتح بحث TikTok</button>
              <button type="button" className="btn btn-outline" onClick={() => open(tiktokCreativeUrl)}>فتح TikTok Creative Center</button>
              <button type="button" className="btn btn-outline" onClick={() => open(form.tiktok || 'https://www.tiktok.com/upload')}>فتح صفحة/رفع TikTok</button>
            </div>
            <p className="text-xs text-slate-500">Ads Library وTikTok Creative Center أدوات بحث خارجية؛ النتائج للاطلاع فقط ولا تُستورد تلقائياً.</p>
          </div>

          <div className="card p-5 space-y-3">
            <h2 className="font-bold">نص ترويجي جاهز</h2>
            <textarea className="input min-h-[160px]" value={caption} readOnly />
            <div className="flex gap-2">
              <button type="button" className="btn btn-outline gap-2" onClick={() => copy(caption)}><Copy className="size-4" /> نسخ النص</button>
              <button type="button" className="btn btn-outline gap-2" onClick={() => copy(form.storeUrl)} disabled={!form.storeUrl}><Copy className="size-4" /> نسخ رابط المتجر</button>
            </div>
          </div>
        </div>
      </div>
    </AdminShell>
  );
}
