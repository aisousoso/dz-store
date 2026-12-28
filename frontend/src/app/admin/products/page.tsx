'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { AdminShell } from '@/components/admin-shell';
import { api, formatDzd } from '@/lib/api';
import { Save, RefreshCw, Search, Copy, ExternalLink, FolderTree, ImagePlus, Trash2, X, Upload, Download } from 'lucide-react';
import { downloadProductsXlsx } from '@/lib/export-products-xlsx';

type Category = { id: string; name: string; slug: string; isActive: boolean; productCount?: number };
type ProductImage = { id?: string; url: string; sortOrder?: number };
type ProductRow = {
  id: string;
  name: string;
  slug?: string | null;
  sku?: string | null;
  description?: string | null;
  categoryId?: string | null;
  category?: { id?: string; slug?: string; name?: string } | null;
  images?: ProductImage[];
  costPrice: number | string;
  salePrice: number | string;
  stockQuantity: number;
  isActive: boolean;
  isPublished: boolean;
};

type MarketingSettings = { storeUrl: string; facebookPage: string; instagram: string; tiktok: string; adsLibraryQuery: string; };
const DEFAULT_MARKETING: MarketingSettings = { storeUrl: 'https://sahlhadz.vercel.app', facebookPage: '', instagram: '', tiktok: '', adsLibraryQuery: '' };
const asNumber = (value: number | string | null | undefined) => Number(value ?? 0);

export default function AdminProductsPage() {
  const [rows, setRows] = useState<ProductRow[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [q, setQ] = useState('');
  const [category, setCategory] = useState('');
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [promoProductId, setPromoProductId] = useState('');
  const [marketing, setMarketing] = useState<MarketingSettings>(DEFAULT_MARKETING);
  const [bulkMargin, setBulkMargin] = useState('');
  const [bulkStock, setBulkStock] = useState('');
  const [bulkBusy, setBulkBusy] = useState(false);
  const [bulkCategoryId, setBulkCategoryId] = useState('');
  const [bulkCategoryBusy, setBulkCategoryBusy] = useState(false);
  const [imageEditorId, setImageEditorId] = useState('');
  const [imageDraft, setImageDraft] = useState<string[]>([]);
  const [newImageUrl, setNewImageUrl] = useState('');
  const [descriptionDraft, setDescriptionDraft] = useState('');
  const [exportingXlsx, setExportingXlsx] = useState(false);

  const load = async () => {
    setLoading(true); setError('');
    try {
      const [settings, cats] = await Promise.all([
        api<Array<{ key: string; value: any }>>('/admin/settings').catch(() => []),
        api<Category[]>('/admin/categories').catch(() => []),
      ]);
      // Load all products (backend caps limit at 100 per page).
      const all: ProductRow[] = [];
      let page = 1;
      let pages = 1;
      while (page <= pages) {
        const response = await api<{ items: ProductRow[]; pages?: number }>(`/admin/products?limit=100&page=${page}`);
        const items = Array.isArray(response.items) ? response.items : [];
        all.push(...items);
        pages = Number(response.pages || 1);
        page += 1;
        if (items.length === 0) break;
      }
      setRows(all);
      setCategories(Array.isArray(cats) ? cats : []);
      const m = (settings || []).find((s) => s.key === 'marketing.socials');
      if (m?.value && typeof m.value === 'object') setMarketing((prev) => ({ ...prev, ...m.value }));
    } catch (e: any) { setError(e.message || 'تعذر تحميل المنتجات من الخادم.'); }
    finally { setLoading(false); }
  };

  useEffect(() => { void load(); }, []);

  const exportXlsx = async () => {
    setExportingXlsx(true); setError(''); setMessage('');
    try {
      const res = await downloadProductsXlsx(rows, categories);
      setMessage(`تم تحميل ملف XLSX فيه ${res.count} منتجاً موزّعة على ${res.sheets} ورقة حسب التصنيف (الورقة الأولى «كل المنتجات» قابلة لإعادة الاستيراد).`);
    } catch (e: any) {
      setError(e.message || 'تعذر تصدير ملف XLSX.');
    } finally {
      setExportingXlsx(false);
    }
  };

  const filtered = useMemo(() => rows.filter((product) => {
    const matchesText = !q.trim() || `${product.name} ${product.sku || ''}`.toLowerCase().includes(q.trim().toLowerCase());
    const productCategory = product.categoryId || '';
    return matchesText && (!category || productCategory === category || (category === '__none__' && !productCategory));
  }), [rows, q, category]);

  const updateRow = (id: string, patch: Partial<ProductRow>) => setRows((current) => current.map((product) => product.id === id ? { ...product, ...patch } : product));

  const openImageEditor = (product: ProductRow) => {
    setImageEditorId(product.id);
    setImageDraft((product.images || []).map((img) => img.url).filter(Boolean));
    setNewImageUrl('');
    setDescriptionDraft(product.description || '');
    setError('');
  };

  const addImageUrl = () => {
    const url = newImageUrl.trim();
    if (!url) return;
    if (!/^https?:\/\//i.test(url)) { setError('رابط الصورة يجب أن يبدأ بـ https://'); return; }
    setImageDraft((prev) => prev.includes(url) ? prev : [...prev, url]);
    setNewImageUrl('');
    setError('');
  };

  const saveImages = async (product: ProductRow) => {
    setSavingId(product.id); setError(''); setMessage('');
    try {
      const updated = await api<ProductRow>(`/admin/products/${product.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ images: imageDraft, description: descriptionDraft }),
      });
      setRows((current) => current.map((row) => row.id === product.id ? { ...row, ...updated, images: updated.images ?? imageDraft.map((url, i) => ({ url, sortOrder: i })), description: updated.description ?? descriptionDraft } : row));
      setImageEditorId('');
      setMessage(`تم حفظ صور ووصف "${product.name}".`);
    } catch (e: any) { setError(e.message || 'تعذر حفظ الصور/الوصف.'); }
    finally { setSavingId(''); }
  };

  const save = async (product: ProductRow) => {
    const costPrice = asNumber(product.costPrice);
    const salePrice = asNumber(product.salePrice);
    if (salePrice <= costPrice) { setError(`سعر بيع "${product.name}" يجب أن يكون أعلى من سعر التكلفة.`); return; }
    setSavingId(product.id); setError(''); setMessage('');
    try {
      const updated = await api<ProductRow>(`/admin/products/${product.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          costPrice,
          salePrice,
          stockQuantity: Math.max(0, Math.round(asNumber(product.stockQuantity))),
          isActive: product.isActive,
          isPublished: product.isPublished,
          categoryId: product.categoryId || null,
        }),
      });
      setRows((current) => current.map((row) => row.id === product.id ? { ...row, ...updated, categoryId: updated.categoryId ?? (product.categoryId || null) } : row));
      setMessage(`تم حفظ "${product.name}" في قاعدة البيانات.`);
    } catch (e: any) { setError(e.message || 'تعذر حفظ المنتج.'); }
    finally { setSavingId(''); }
  };

  const removeProduct = async (product: ProductRow) => {
    if (!window.confirm(`حذف المنتج "${product.name}" نهائياً؟\nلا يمكن التراجع عن هذا الإجراء.`)) return;
    setSavingId(product.id); setError(''); setMessage('');
    try {
      await api(`/admin/products/${product.id}`, { method: 'DELETE' });
      setRows((current) => current.filter((row) => row.id !== product.id));
      setMessage(`تم حذف "${product.name}".`);
    } catch (e: any) { setError(e.message || 'تعذر حذف المنتج.'); }
    finally { setSavingId(''); }
  };

  const [deletingAll, setDeletingAll] = useState(false);
  const deleteAllProducts = async () => {
    if (!window.confirm(`تحذير: سيتم حذف جميع المنتجات غير المرتبطة بطلبات سابقة دفعة واحدة (${rows.length} منتج معروض حالياً).\nلن تُحذف المنتجات الموجودة داخل طلبات زبائن لحماية سجل الطلبات.\nلا يمكن التراجع عن هذا الإجراء. هل تريد المتابعة؟`)) return;
    const typed = window.prompt('للتأكيد النهائي، اكتب العبارة التالية Exactly:\nDELETE ALL');
    if (typed !== 'DELETE ALL') { setError('لم يُكتب تأكيد الحذف بشكل صحيح، لم يُحذف شيء.'); return; }
    setDeletingAll(true); setError(''); setMessage('');
    try {
      const res = await api<{ deleted: number; skipped: number }>('/admin/products/delete-all', {
        method: 'POST',
        body: JSON.stringify({ confirm: typed }),
      });
      await load();
      setMessage(`تم حذف ${res.deleted} منتجاً بنجاح.${res.skipped > 0 ? ` وتم الإبقاء على ${res.skipped} منتجاً مرتبطاً بطلبات سابقة لحماية سجل الطلبات.` : ''}`);
    } catch (e: any) { setError(e.message || 'تعذر حذف المنتجات.'); }
    finally { setDeletingAll(false); }
  };

  const bulkPublish = async () => {
    const details = [
      'سيتم نشر جميع المنتجات المسودة في المتجر (تظهر في /products).',
      bulkMargin ? `حساب سعر البيع = التكلفة × (1 + ${bulkMargin}%)` : 'لن يُغيّر أي سعر.',
      bulkStock ? `تعيين المخزون إلى ${bulkStock} لجميع المنتجات المعنية.` : 'لن يُغيّر المخزون.',
    ].join('\n');
    if (!window.confirm(`تأكيد النشر الجماعي:\n\n${details}`)) return;
    setBulkBusy(true); setError(''); setMessage('');
    try {
      const result = await api<{ count: number }>('/admin/products/bulk-publish', {
        method: 'POST',
        body: JSON.stringify({
          onlyDrafts: true,
          ...(bulkMargin ? { marginPercent: Number(bulkMargin) } : {}),
          ...(bulkStock !== '' ? { stockQuantity: Number(bulkStock) } : {}),
        }),
      });
      setMessage(`تم نشر ${result.count} منتجاً بنجاح.`);
      await load();
    } catch (e: any) { setError(e.message || 'تعذر النشر الجماعي.'); }
    finally { setBulkBusy(false); }
  };

  const bulkAssignCategory = async () => {
    if (!bulkCategoryId) { setError('اختر فئة أولاً للتصنيف الجماعي.'); return; }
    const target = categories.find((c) => c.id === bulkCategoryId);
    const ids = filtered.map((p) => p.id);
    if (ids.length === 0) { setError('لا توجد منتجات في القائمة الحالية لتصنيفها.'); return; }
    if (!window.confirm(`تأكيد التصنيف الجماعي:\n\nسيتم تعيين الفئة "${target?.name || ''}" لـ ${ids.length} منتج (المنتجات الظاهرة حالياً حسب البحث/الفلتر).`)) return;
    setBulkCategoryBusy(true); setError(''); setMessage('');
    try {
      const result = await api<{ count: number }>('/admin/products/bulk-category', {
        method: 'POST',
        body: JSON.stringify({ ids, categoryId: bulkCategoryId }),
      });
      setMessage(`تم تصنيف ${result.count} منتجاً ضمن "${target?.name || ''}".`);
      await load();
    } catch (e: any) { setError(e.message || 'تعذر التصنيف الجماعي.'); }
    finally { setBulkCategoryBusy(false); }
  };

  const promoProduct = rows.find((p) => p.id === promoProductId) || null;
  const storeBase = (marketing.storeUrl || 'https://sahlhadz.vercel.app').replace(/\/$/, '');
  const productLink = (p: ProductRow | null) => (p?.slug ? `${storeBase}/products/${p.slug}` : storeBase);
  const promoCaption = promoProduct
    ? ` ★ ${promoProduct.name}\nالسعر: ${formatDzd(asNumber(promoProduct.salePrice))}\nاطلب الآن والدفع عند الاستلام ✓\nالرابط: ${productLink(promoProduct)}\n#الجزائر #تسوق #Sahlhadz #COD`
    : 'اختر منتجاً لعرض نص ترويجي جاهز.';

  const copyText = async (text: string) => { try { await navigator.clipboard.writeText(text); setMessage('تم النسخ.'); } catch { setError('تعذر النسخ من المتصفح.'); } };
  const openLink = (url: string) => { if (!url) return; window.open(/^https?:\/\//i.test(url) ? url : `https://${url}`, '_blank', 'noopener,noreferrer'); };

  return (
    <AdminShell>
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold">إدارة المنتجات والأسعار</h1>
          <p className="mt-1 text-sm text-slate-600">التعديلات تُحفظ في قاعدة البيانات الفعلية. صنّف المنتج ثم احفظه، أو استخدم التصنيف الجماعي.</p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <button className="btn btn-primary gap-2" onClick={() => void exportXlsx()} disabled={exportingXlsx || loading || rows.length === 0}>
            <Download className="size-4" /> {exportingXlsx ? 'جارٍ التصدير...' : 'تحميل XLSX حسب التصنيف'}
          </button>
          <Link className="btn btn-outline gap-2" href="/admin/import"><Upload className="size-4" /> استيراد XLSX</Link>
          <Link className="btn btn-outline gap-2" href="/admin/categories"><FolderTree className="size-4" /> إدارة الفئات</Link>
          <button className="btn btn-outline gap-2" onClick={() => void load()} disabled={loading}><RefreshCw className="size-4" /> تحديث</button>
          <button className="btn btn-outline gap-2 text-red-700 border-red-200 hover:bg-red-50" onClick={() => void deleteAllProducts()} disabled={deletingAll || loading || rows.length === 0}>
            <Trash2 className="size-4" /> {deletingAll ? 'جارٍ الحذف...' : 'حذف جميع المنتجات'}
          </button>
        </div>
      </div>

      {error && <div className="card mb-4 border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div>}
      {message && <div className="card mb-4 border-green-200 bg-green-50 p-4 text-sm text-green-800">{message}</div>}

      <div className="card mb-4 flex flex-col gap-3 p-4 md:flex-row">
        <div className="relative md:max-w-xs md:flex-1">
          <Search className="absolute right-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
          <input className="input pr-9" placeholder="ابحث بالاسم أو الرمز..." value={q} onChange={(event) => setQ(event.target.value)} />
        </div>
        <select className="input md:max-w-xs" value={category} onChange={(event) => setCategory(event.target.value)}>
          <option value="">كل الفئات</option>
          <option value="__none__">بدون فئة</option>
          {categories.map((item) => <option key={item.id} value={item.id}>{item.name}{item.isActive ? '' : ' (معطلة)'}</option>)}
        </select>
      </div>

      <div className="card mb-4 space-y-3 p-4">
        <div>
          <h2 className="font-bold">تصنيف جماعي</h2>
          <p className="mt-1 text-xs leading-6 text-slate-600">اختر فئة ثم طبّقها على <b>المنتجات الظاهرة حالياً</b> (حسب البحث/الفلتر). مفيد لتصنيف المنتجات بسرعة.</p>
        </div>
        <div className="flex flex-wrap items-end gap-3">
          <label className="block text-sm">
            <span className="text-slate-600">الفئة</span>
            <select className="input mt-1 min-w-56" value={bulkCategoryId} onChange={(e) => setBulkCategoryId(e.target.value)}>
              <option value="">اختر فئة...</option>
              {categories.filter((c) => c.isActive).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </label>
          <button type="button" className="btn btn-outline" disabled={bulkCategoryBusy || loading || filtered.length === 0} onClick={() => void bulkAssignCategory()}>
            {bulkCategoryBusy ? 'جارٍ التصنيف...' : `تطبيق على ${filtered.length} منتج ظاهر`}
          </button>
          <Link href="/admin/categories" className="text-sm text-teal-700 hover:underline">+ إنشاء فئة جديدة</Link>
        </div>
      </div>

      <div className="card mb-4 space-y-3 p-4">
        <div>
          <h2 className="font-bold">نشر جماعي للمنتجات</h2>
          <p className="mt-1 text-xs leading-6 text-slate-600">يمكنك نشر المنتجات المسودة دفعة واحدة، مع خيار ضبط هامش الربح أو مخزون موحّد قبل النشر.</p>
        </div>
        <div className="flex flex-wrap items-end gap-3">
          <label className="block text-sm">
            <span className="text-slate-600">هامش ربح اختياري (%)</span>
            <input className="input mt-1 w-40" type="number" min="1" max="200" placeholder="بدون تغيير" value={bulkMargin} onChange={(e) => setBulkMargin(e.target.value)} />
          </label>
          <label className="block text-sm">
            <span className="text-slate-600">مخزون موحّد اختياري</span>
            <input className="input mt-1 w-40" type="number" min="0" placeholder="بدون تغيير" value={bulkStock} onChange={(e) => setBulkStock(e.target.value)} />
          </label>
          <button type="button" className="btn btn-primary" disabled={bulkBusy || loading} onClick={() => void bulkPublish()}>
            {bulkBusy ? 'جارٍ النشر...' : 'نشر كل المسودات'}
          </button>
        </div>
      </div>

      <div className="card overflow-hidden">
        <div className="px-4 py-2 border-b border-slate-200 bg-slate-50 text-xs text-slate-500 flex items-center justify-between gap-2">
          <span>عدد المنتجات الظاهرة: {filtered.length}</span>
          <span>اسحب الجدول أفقياً لرؤية كل الأعمدة ← →</span>
        </div>
        <div className="overflow-x-auto overflow-y-visible">
        <table className="w-full min-w-[1180px] text-sm">
          <thead className="bg-slate-50 text-slate-600">
            <tr>
              <th className="p-2 text-right w-[320px]">المنتج</th>
              <th className="p-2 text-right w-[96px]">الصورة</th>
              <th className="p-2 text-right w-[180px]">الفئة</th>
              <th className="p-2 text-right w-[120px]">التكلفة</th>
              <th className="p-2 text-right w-[130px]">سعر البيع</th>
              <th className="p-2 text-right w-[100px]">الربح</th>
              <th className="p-2 text-right w-[96px]">المخزون</th>
              <th className="p-2 text-right w-[90px]">النشر</th>
              <th className="p-2 text-right w-[110px] sticky left-0 bg-slate-50 shadow-[-4px_0_6px_-4px_rgba(0,0,0,0.12)]">إجراءات</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((product) => {
              const cost = asNumber(product.costPrice);
              const sale = asNumber(product.salePrice);
              return (
                <tr key={product.id} className="border-t border-slate-100 align-middle">
                  <td className="p-2">
                    <div className="font-medium leading-5 text-slate-900 whitespace-normal break-words">{product.name}</div>
                    {product.sku && <div className="mt-1 text-[11px] text-slate-500 break-all" dir="ltr">{product.sku}</div>}
                  </td>
                  <td className="p-2">
                    <div className="flex items-center gap-1.5">
                      {product.images?.[0]?.url ? (
                        <img src={product.images[0].url} alt={product.name} className="size-10 rounded-lg object-cover border border-slate-200 bg-slate-100 shrink-0" />
                      ) : (
                        <div className="size-10 rounded-lg border border-dashed border-slate-300 bg-slate-50 flex items-center justify-center text-slate-400 text-[10px] shrink-0">لا</div>
                      )}
                      <button type="button" className="btn btn-outline px-2 py-1.5 text-xs shrink-0" onClick={() => openImageEditor(product)} title="إدارة صور المنتج">
                        <ImagePlus className="size-4" />
                      </button>
                    </div>
                  </td>
                  <td className="p-2">
                    <select aria-label={`فئة ${product.name}`} className="input w-full min-w-[150px] py-1.5 px-2 text-sm" value={product.categoryId || ''} onChange={(event) => updateRow(product.id, { categoryId: event.target.value || null })}>
                      <option value="">بدون فئة</option>
                      {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </select>
                  </td>
                  <td className="p-2"><input aria-label={`تكلفة ${product.name}`} className="input w-full min-w-[96px] py-1.5 px-2 text-sm" type="number" min="0" value={product.costPrice} onChange={(event) => updateRow(product.id, { costPrice: Number(event.target.value || 0) })} /></td>
                  <td className="p-2"><input aria-label={`سعر بيع ${product.name}`} className="input w-full min-w-[104px] py-1.5 px-2 text-sm" type="number" min="1" value={product.salePrice} onChange={(event) => updateRow(product.id, { salePrice: Number(event.target.value || 0) })} /></td>
                  <td className="p-2 whitespace-nowrap"><span className={sale > cost ? 'font-medium text-green-700' : 'font-medium text-red-700'}>{formatDzd(sale - cost)}</span></td>
                  <td className="p-2"><input aria-label={`مخزون ${product.name}`} className="input w-full min-w-[72px] py-1.5 px-2 text-sm" type="number" min="0" value={product.stockQuantity} onChange={(event) => updateRow(product.id, { stockQuantity: Number(event.target.value || 0) })} /></td>
                  <td className="p-2"><label className="flex items-center gap-1.5 whitespace-nowrap text-sm"><input type="checkbox" checked={product.isPublished} onChange={(event) => updateRow(product.id, { isPublished: event.target.checked })} />{product.isPublished ? 'منشور' : 'مسودة'}</label></td>
                  <td className="p-2 sticky left-0 bg-white shadow-[-4px_0_6px_-4px_rgba(0,0,0,0.12)]">
                    <div className="flex flex-col gap-1.5">
                      <button className="btn btn-primary gap-1 px-2.5 py-2 text-sm whitespace-nowrap justify-center" onClick={() => void save(product)} disabled={savingId === product.id}><Save className="size-4" />{savingId === product.id ? '...' : 'حفظ'}</button>
                      <button className="btn btn-outline gap-1 px-2.5 py-2 text-sm whitespace-nowrap justify-center text-red-700 border-red-200 hover:bg-red-50" onClick={() => void removeProduct(product)} disabled={savingId === product.id}><Trash2 className="size-4" />حذف</button>
                    </div>
                  </td>
                </tr>
              );
            })}
            {!loading && filtered.length === 0 && <tr><td className="p-8 text-center text-slate-500" colSpan={9}>لا توجد منتجات مطابقة. جرّب تغيير البحث أو الفلتر.</td></tr>}
            {loading && <tr><td className="p-8 text-center text-slate-500" colSpan={9}>جارٍ تحميل المنتجات...</td></tr>}
          </tbody>
        </table>
        </div>
      </div>

      {imageEditorId && (() => {
        const product = rows.find((p) => p.id === imageEditorId);
        if (!product) return null;
        return (
          <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4" onClick={() => setImageEditorId('')}>
            <div className="card w-full max-w-2xl max-h-[90vh] overflow-auto p-5 bg-white" onClick={(e) => e.stopPropagation()}>
              <div className="flex items-start justify-between gap-3 mb-4">
                <div>
                  <h2 className="font-bold text-lg">صور ووصف المنتج</h2>
                  <p className="text-sm text-slate-600 mt-1 line-clamp-2">{product.name}</p>
                </div>
                <button className="btn btn-outline px-2 py-2" onClick={() => setImageEditorId('')}><X className="size-4" /></button>
              </div>

              <div className="space-y-3">
                {imageDraft.length === 0 && <div className="text-sm text-slate-500 border border-dashed border-slate-200 rounded-xl p-4">لا توجد صور. أضف رابط صورة أدناه.</div>}
                {imageDraft.map((url, idx) => (
                  <div key={`${url}-${idx}`} className="flex items-center gap-3 border border-slate-200 rounded-xl p-2">
                    <img src={url} alt="" className="size-16 rounded-lg object-cover bg-slate-100 border border-slate-200" onError={(e) => { (e.currentTarget as HTMLImageElement).style.opacity = '0.3'; }} />
                    <div className="flex-1 min-w-0">
                      <div className="text-xs text-slate-500 mb-1">{idx === 0 ? 'الصورة الرئيسية' : `صورة ${idx + 1}`}</div>
                      <div className="text-xs break-all text-slate-700" dir="ltr">{url}</div>
                    </div>
                    <div className="flex gap-1">
                      <button type="button" className="btn btn-outline px-2 py-1 text-xs" disabled={idx === 0} onClick={() => setImageDraft((arr) => { const c = [...arr]; [c[idx - 1], c[idx]] = [c[idx], c[idx - 1]]; return c; })}>↑</button>
                      <button type="button" className="btn btn-outline px-2 py-1 text-xs" disabled={idx === imageDraft.length - 1} onClick={() => setImageDraft((arr) => { const c = [...arr]; [c[idx + 1], c[idx]] = [c[idx], c[idx + 1]]; return c; })}>↓</button>
                      <button type="button" className="btn btn-outline px-2 py-1 text-red-700 border-red-200" onClick={() => setImageDraft((arr) => arr.filter((_, i) => i !== idx))}><Trash2 className="size-4" /></button>
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-4 border-t border-slate-200 pt-4">
                <label className="block text-sm font-medium mb-1">إضافة صورة برابط (URL)</label>
                <div className="flex gap-2">
                  <input className="input flex-1" dir="ltr" placeholder="https://..." value={newImageUrl} onChange={(e) => setNewImageUrl(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addImageUrl(); } }} />
                  <button type="button" className="btn btn-outline" onClick={addImageUrl}>إضافة</button>
                </div>
                <p className="text-xs text-slate-500 mt-2">استخدم رابط صورة مباشر من أي مصدر عام. الصورة الأولى هي الصورة الرئيسية.</p>
              </div>

              <div className="mt-4 border-t border-slate-200 pt-4">
                <label className="block text-sm font-medium mb-1">وصف المنتج</label>
                <textarea className="input min-h-[140px]" placeholder="اكتب وصف المنتج الذي سيظهر للزبون..." value={descriptionDraft} onChange={(e) => setDescriptionDraft(e.target.value)} />
                <p className="text-xs text-slate-500 mt-2">هذا الوصف يظهر في صفحة المنتج للزبون.</p>
              </div>

              <div className="mt-5 flex gap-2 justify-end">
                <button type="button" className="btn btn-outline" onClick={() => setImageEditorId('')}>إلغاء</button>
                <button type="button" className="btn btn-primary" disabled={savingId === product.id} onClick={() => void saveImages(product)}>
                  {savingId === product.id ? 'جارٍ الحفظ...' : 'حفظ الصور والوصف'}
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      <div className="card mt-6 p-5">
        <div className="mb-4">
          <h2 className="font-bold">منشور ترويجي جاهز للمنتج</h2>
          <p className="text-sm text-slate-600">اختر منتجاً ثم انسخ النص أو افتح صفحاتك وروابط Ads Library/TikTok. النشر يتم يدوياً منك.</p>
        </div>
        <div className="grid md:grid-cols-2 gap-4">
          <label className="block text-sm"><span className="text-slate-600">المنتج</span>
            <select className="input mt-1" value={promoProductId} onChange={(e) => setPromoProductId(e.target.value)}>
              <option value="">اختر منتجاً...</option>
              {rows.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </label>
          <label className="block text-sm"><span className="text-slate-600">رابط المتجر / المنتج</span>
            <input className="input mt-1" dir="ltr" value={marketing.storeUrl} onChange={(e) => setMarketing((m) => ({ ...m, storeUrl: e.target.value }))} placeholder="https://sahlhadz.vercel.app" />
          </label>
        </div>
        <textarea className="input mt-4 min-h-[170px]" value={promoCaption} readOnly />
        <div className="flex flex-wrap gap-2 mt-3">
          <button type="button" className="btn btn-outline gap-2" onClick={() => copyText(promoCaption)} disabled={!promoProductId}><Copy className="size-4" /> نسخ نص المنشور</button>
          <button type="button" className="btn btn-outline gap-2" onClick={() => copyText(productLink(promoProduct))} disabled={!promoProduct}><Copy className="size-4" /> نسخ رابط المنتج</button>
          <button type="button" className="btn btn-outline gap-2" onClick={() => openLink(marketing.facebookPage)} disabled={!marketing.facebookPage}><ExternalLink className="size-4" /> فتح فيسبوك</button>
          <button type="button" className="btn btn-outline gap-2" onClick={() => openLink(marketing.instagram)} disabled={!marketing.instagram}><ExternalLink className="size-4" /> فتح إنستغرام</button>
          <button type="button" className="btn btn-outline gap-2" onClick={() => openLink(marketing.tiktok || 'https://www.tiktok.com/upload')}><ExternalLink className="size-4" /> فتح/رفع TikTok</button>
          <button type="button" className="btn btn-outline gap-2" onClick={() => openLink(`https://www.facebook.com/ads/library/?active_status=active&ad_type=all&country=DZ&media_type=all&q=${encodeURIComponent(marketing.adsLibraryQuery || promoProduct?.name || 'ecommerce')}&search_type=keyword_unordered`)}><ExternalLink className="size-4" /> فتح Ads Library</button>
          <button type="button" className="btn btn-outline gap-2" onClick={() => openLink('https://ads.tiktok.com/business/creativecenter/inspiration/topads/pc/en?region=DZ')}><ExternalLink className="size-4" /> TikTok Creative Center</button>
        </div>
        <p className="text-xs text-slate-500 mt-3">روابط السوشيال تُحفظ من صفحة &quot;التسويق والسوشيال&quot;. لا يوجد نشر تلقائي.</p>
      </div>
    </AdminShell>
  );
}
