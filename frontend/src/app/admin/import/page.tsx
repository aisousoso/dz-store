'use client';
import { useEffect, useState } from 'react';
import { AdminShell } from '@/components/admin-shell';
import { api, formatDzd } from '@/lib/api';
import { Upload, CheckCircle2, FileSpreadsheet, AlertTriangle, Download } from 'lucide-react';
import { downloadAllProductsXlsx } from '@/lib/export-products-xlsx';

type SheetRow = { imageUrl: string; name: string; price: string; description: string; images: string };
type Category = { id: string; name: string; isActive: boolean };
type ImportResult = { created: number; updated: number; unchanged: number; skipped: number; total: number; priceMode: string; errors: Array<{ row: number; reason: string }> };

function cellText(value: unknown): string {
  if (value == null) return '';
  if (typeof value === 'object' && 'v' in (value as any)) return String((value as any).v ?? '').trim();
  return String(value).trim();
}

function hasHeader(cells: string[]): boolean {
  return cells.some((c) => /^(الاسم|اسم المنتج|name|product|السعر|price|الصورة|صورة|image|url|رابط)/i.test(c.replace(/\s+/g, ' ')));
}

function mapColumns(rows: unknown[][]): SheetRow[] {
  const matrix = rows.map((r) => Array.isArray(r) ? r.map(cellText) : [cellText(r)]);
  const first = matrix[0] || [];
  const header = hasHeader(first);
  let idxImg = 0, idxName = 1, idxPrice = 2, idxDesc = -1, idxImages = -1;
  if (header) {
    const find = (re: RegExp, fallback: number) => {
      const i = first.findIndex((c) => re.test(c));
      return i >= 0 ? i : fallback;
    };
    idxImg = find(/(صورة|image|url|رابط الصور|روابط صور|صور|photo|img)/i, 0);
    idxName = find(/(الاسم|اسم المنتج|name|product|titre|title)/i, 1);
    idxPrice = find(/(السعر|price|prix|sale|cost|تكلفة)/i, 2);
    idxDesc = find(/(الوصف|description|desc)/i, -1);
    idxImages = find(/(روابط صور المنتج|روابط الصور|images|gallery|صور المنتج)/i, -1);
  }
  const data = header ? matrix.slice(1) : matrix;
  return data
    .map((r) => ({
      imageUrl: r[idxImg] || '',
      name: r[idxName] || '',
      price: r[idxPrice] || '',
      description: idxDesc >= 0 ? (r[idxDesc] || '') : '',
      images: idxImages >= 0 ? (r[idxImages] || '') : '',
    }))
    .filter((r) => r.name || r.price || r.imageUrl || r.description || r.images);
}

export default function AdminImportPage() {
  const [fileName, setFileName] = useState('');
  const [rows, setRows] = useState<SheetRow[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [savedMargin, setSavedMargin] = useState<{ type: string; value: number } | null>(null);
  const [priceMode, setPriceMode] = useState<'COST' | 'SALE'>('COST');
  const [publish, setPublish] = useState(true);
  const [stock, setStock] = useState('10');
  const [categoryId, setCategoryId] = useState('');
  const [updateExisting, setUpdateExisting] = useState(true);
  const [busy, setBusy] = useState(false);
  const [arabicBusy, setArabicBusy] = useState(false);
  const [bilingualBusy, setBilingualBusy] = useState(false);
  const [exportBusy, setExportBusy] = useState(false);
  const [exportNotice, setExportNotice] = useState('');
  const [arabicNotice, setArabicNotice] = useState('');
  const [error, setError] = useState('');
  const [result, setResult] = useState<ImportResult | null>(null);

  useEffect(() => {
    (async () => {
      try { setCategories(await api<Category[]>('/admin/categories')); } catch { /* optional */ }
      try {
        const settings = await api<Array<{ key: string; value: any }>>('/admin/settings');
        const row = settings.find((s) => s.key === 'pricing.defaultMargin');
        if (row?.value && typeof row.value === 'object') setSavedMargin(row.value);
      } catch { /* optional */ }
    })();
  }, []);

  const onFile = async (file: File | undefined) => {
    setError(''); setResult(null); setRows([]); setFileName('');
    if (!file) return;
    if (!/\.(xlsx|xls|csv)$/i.test(file.name)) { setError('اختر ملفاً بصيغة .xlsx أو .xls أو .csv فقط.'); return; }
    try {
      const XLSX = await import('xlsx');
      const buffer = await file.arrayBuffer();
      const book = XLSX.read(buffer, { type: 'array' });
      const sheet = book.Sheets[book.SheetNames[0]];
      const matrix = XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1, defval: '', raw: false });
      const parsed = mapColumns(matrix);
      if (parsed.length === 0) { setError('الملف فارغ أو لم يُعثر على صفوف بيانات.'); return; }
      setRows(parsed.slice(0, 3000));
      setFileName(file.name);
    } catch (e: any) {
      setError(e.message || 'تعذر قراءة الملف. تأكد أنه ملف Excel سليم.');
    }
  };

  const submit = async () => {
    if (rows.length === 0) return;
    const marginNote = priceMode === 'COST' && savedMargin
      ? `سعر البيع سيُحسب = التكلفة + الهامش المحفوظ (${savedMargin.type === 'PERCENT' ? savedMargin.value + '%' : formatDzd(savedMargin.value)})`
      : priceMode === 'COST'
        ? 'سعر البيع = التكلفة (لا يوجد هامش محفوظ بعد)'
        : 'السعر في الملف يُعتبر سعر البيع النهائي مباشرة';
        const modeNote = updateExisting ? 'المنتجات الموجودة سيتم تحديثها (إضافة وصف/صور ناقصة) بدون تكرار.' : 'المنتجات المكررة سيتم تخطيها.';
    if (!window.confirm(`سيتم استيراد ${rows.length} صف من "${fileName}".\n${marginNote}\n${modeNote} هل تريد المتابعة؟`)) return;
    setBusy(true); setError(''); setResult(null);
    try {
      const res = await api<ImportResult>('/admin/products/import-xlsx', {
        method: 'POST',
        body: JSON.stringify({
          rows,
          priceMode,
          publish,
          stock: Math.max(0, Math.round(Number(stock) || 0)),
          categoryId: categoryId || null,
          updateExisting,
        }),
      });
      setResult(res);
      if (res.created > 0 || (res.updated || 0) > 0) setRows([]);
    } catch (e: any) {
      setError(e.message || 'تعذر استيراد المنتجات.');
    } finally {
      setBusy(false);
    }
  };

  const convertExistingNames = async () => {
    if (!window.confirm('سيتم تحويل أسماء المنتجات الحالية إلى العربية (استخراج الجزء العربي من الأسماء الثنائية وترجمة الأسماء الفرنسية) مع الإبقاء على الأسعار والصور وروابط المنتجات. هل تريد المتابعة؟')) return;
    setArabicBusy(true); setError(''); setArabicNotice('');
    try {
      const res = await api<{ updated: number; unchanged: number; total: number }>('/admin/products/arabic-names', { method: 'POST', body: '{}' });
      setArabicNotice(`تم تحديث ${res.updated} اسماً إلى العربية من أصل ${res.total} منتجاً (${res.unchanged} كانت عربية بالفعل).`);
    } catch (e: any) {
      setError(e.message || 'تعذر تحويل الأسماء.');
    } finally { setArabicBusy(false); }
  };

  const restoreBilingualNames = async () => {
    if (!window.confirm('سيتم استعادة عناوين المنتجات الثنائية (فرنسي + عربي) كما في ملف المورد، مع الإبقاء على الأسعار والصور وروابط المنتجات. هل تريد المتابعة؟')) return;
    setBilingualBusy(true); setError(''); setArabicNotice('');
    try {
      const res = await api<{ updated: number; unchanged: number; total: number }>('/admin/products/restore-bilingual-names', { method: 'POST', body: '{}' });
      setArabicNotice(`تم تحديث ${res.updated} منتجاً لعرض العنوان بالعربية والفرنسية (من أصل ${res.total}).`);
    } catch (e: any) {
      setError(e.message || 'تعذر استعادة العناوين الثنائية.');
    } finally { setBilingualBusy(false); }
  };

  const exportXlsx = async () => {
    setExportBusy(true); setError(''); setExportNotice('');
    try {
      const res = await downloadAllProductsXlsx();
      setExportNotice(`تم تحميل ${res.count} منتجاً في ملف XLSX على ${res.sheets} ورقة: ورقة «كل المنتجات» أولاً ثم ورقة لكل تصنيف بالترتيب (التخييم و التنزه أخيراً). الأعمدة: اسم المنتج، الوصف، السعر، روابط صور المنتج، رابط المنتج، التصنيف. عند إعادة استيراد الملف اختر «سعر البيع النهائي مباشرة» حتى لا يُضاف الهامش مرة أخرى.`);
    } catch (e: any) {
      setError(e.message || 'تعذر تصدير المنتجات.');
    } finally {
      setExportBusy(false);
    }
  };

  return (
    <AdminShell>
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-extrabold text-slate-900">استيراد وتصدير منتجات XLSX</h1>
          <p className="text-sm text-slate-600 mt-1">
            ارفع ملفاً حصلت عليه من المورد يدوياً، أو حمّل منتجاتك الحالية؛ لا يوجد أي اتصال أو تكامل أو جلب تلقائي من أي موقع خارجي.
          </p>
        </div>
        <button className="btn btn-primary gap-2 shrink-0" disabled={exportBusy} onClick={() => void exportXlsx()}>
          <Download className="size-4" /> {exportBusy ? 'جارٍ التجهيز...' : 'تحميل المنتجات XLSX حسب التصنيف'}
        </button>
      </div>
      {exportNotice && <div className="card mb-4 border-green-200 bg-green-50 p-4 text-sm text-green-800"><CheckCircle2 className="size-4 inline ml-1" />{exportNotice}</div>}

      <div className="card mb-6 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-teal-200 bg-teal-50/50">
        <div>
          <div className="font-bold text-slate-900 text-sm">صيغة عناوين المنتجات</div>
          <p className="text-xs text-slate-600 mt-0.5">اختر الصيغة: «فرنسي + عربي» كما في ملف المورد، أو «عربي فقط». لا يتغير السعر أو الصورة أو الرابط.</p>
          {arabicNotice && <p className="text-xs font-semibold text-teal-800 mt-1">{arabicNotice}</p>}
        </div>
        <div className="flex gap-2 flex-wrap shrink-0">
          <button className="btn btn-primary" disabled={bilingualBusy || arabicBusy} onClick={() => void restoreBilingualNames()}>
            {bilingualBusy ? 'جارٍ التطبيق...' : 'عرض فرنسي + عربي'}
          </button>
          <button className="btn btn-outline" disabled={arabicBusy || bilingualBusy} onClick={() => void convertExistingNames()}>
            {arabicBusy ? 'جارٍ التحويل...' : 'عربي فقط'}
          </button>
        </div>
      </div>

      {error && <div className="card mb-4 border-red-200 bg-red-50 p-4 text-sm text-red-700 flex items-start gap-2"><AlertTriangle className="size-5 shrink-0" />{error}</div>}
      {result && (
        <div className="card mb-4 border-green-200 bg-green-50 p-4 text-sm text-green-800">
          <div className="flex items-center gap-2 font-bold mb-1"><CheckCircle2 className="size-5" />اكتمل الاستيراد</div>
          <div>أُضيف <b>{result.created}</b>، تحديث <b>{result.updated || 0}</b>، بلا تغيير <b>{result.unchanged || 0}</b>، تخطّي <b>{result.skipped}</b> (من أصل {result.total}).</div>
          {result.errors?.length > 0 && (
            <details className="mt-2">
              <summary className="cursor-pointer font-medium">عرض أسباب التخطي ({result.errors.length})</summary>
              <ul className="mt-2 space-y-1 text-xs list-disc pr-5 max-h-56 overflow-auto">
                {result.errors.slice(0, 100).map((e, i) => <li key={i}>صف {e.row}: {e.reason}</li>)}
              </ul>
            </details>
          )}
        </div>
      )}

      <div className="card p-5 mb-6">
        <label className="block text-sm font-bold text-slate-800 mb-2">1. اختر الملف</label>
        <label className="flex flex-col items-center justify-center gap-2 border-2 border-dashed border-slate-300 rounded-2xl p-8 cursor-pointer hover:border-teal-600 hover:bg-teal-50/40 transition">
          <Upload className="size-8 text-teal-700" />
          <span className="font-semibold text-slate-800">{fileName || 'اضغط لاختيار ملف .xlsx / .xls / .csv من جهازك'}</span>
          <span className="text-xs text-slate-500">يُقرأ الملف داخل متصفحك ثم تُرسل الصفوف إلى الخادم</span>
          <input type="file" accept=".xlsx,.xls,.csv" className="hidden" onChange={(e) => void onFile(e.target.files?.[0])} />
        </label>
        {rows.length > 0 && (
          <div className="mt-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-teal-800 mb-2">
              <FileSpreadsheet className="size-4" />تمت قراءة {rows.length} صفاً — معاينة أول 8 صفوف:
            </div>
            <div className="overflow-x-auto border border-slate-200 rounded-xl">
              <table className="w-full text-xs text-right">
                <thead className="bg-slate-50 text-slate-600">
                  <tr><th className="p-2">#</th><th className="p-2">رابط الصورة</th><th className="p-2">اسم المنتج</th><th className="p-2">السعر</th></tr>
                </thead>
                <tbody>
                  {rows.slice(0, 8).map((r, i) => (
                    <tr key={i} className="border-t border-slate-100">
                      <td className="p-2 text-slate-400">{i + 1}</td>
                      <td className="p-2 text-slate-500 max-w-[180px] truncate" dir="ltr">{r.imageUrl || '—'}</td>
                      <td className="p-2 font-medium text-slate-800 max-w-[260px] truncate">{r.name || '—'}</td>
                      <td className="p-2 whitespace-nowrap">{r.price || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="text-xs text-slate-500 mt-2">افتراضياً: العمود الأول = رابط الصورة، الثاني = الاسم، الثالث = السعر. إن كان للملف صف عناوين تُكتشف تلقائياً.</p>
          </div>
        )}
      </div>

      <div className="card p-5">
        <div className="text-sm font-bold text-slate-800 mb-3">2. خيارات الاستيراد</div>
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">كيف تُقرأ قيمة السعر؟</label>
            <select className="input" value={priceMode} onChange={(e) => setPriceMode(e.target.value as 'COST' | 'SALE')}>
              <option value="COST">سعر التكلفة ← يُحسب سعر البيع بالهامش المحفوظ</option>
              <option value="SALE">سعر البيع النهائي مباشرة (بلا حساب هامش)</option>
            </select>
            <p className="text-xs text-slate-500 mt-1">
              {priceMode === 'COST'
                ? savedMargin
                  ? `الهامش المحفوظ حالياً: ${savedMargin.type === 'PERCENT' ? savedMargin.value + '%' : formatDzd(savedMargin.value)}. يمكنك تغييره من «محرك التسعير».`
                  : 'لا يوجد هامش محفوظ بعد؛ سيكون سعر البيع مساوياً للتكلفة. اضبط الهامش أولاً من «محرك التسعير» إن أردت.'
                : 'السعر المكتوب في الملف يُعرض للزبائن كما هو، وتُسجَّل التكلفة بنفس القيمة.'}
            </p>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">الفئة (اختياري)</label>
            <select className="input" value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
              <option value="">بدون فئة</option>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}{c.isActive ? '' : ' (معطلة)'}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">المخزون لكل منتج</label>
            <input className="input" type="number" min="0" dir="ltr" value={stock} onChange={(e) => setStock(e.target.value)} />
          </div>
          <div className="flex items-end pb-2">
            <label className="flex items-center gap-2 text-sm font-medium text-slate-700 cursor-pointer">
              <input type="checkbox" className="size-4 accent-teal-700" checked={updateExisting} onChange={(e) => setUpdateExisting(e.target.checked)} />
              تحديث المنتجات الموجودة (إضافة الوصف/الصور الناقصة بدون تكرار)
            </label>
            <label className="flex items-center gap-2 text-sm font-medium text-slate-700 cursor-pointer">
              <input type="checkbox" className="size-4 accent-teal-700" checked={publish} onChange={(e) => setPublish(e.target.checked)} />
              نشر المنتجات في المتجر مباشرة
            </label>
          </div>
        </div>
        <button className="btn btn-primary mt-5" disabled={busy || rows.length === 0} onClick={() => void submit()}>
          {busy ? 'جارٍ الاستيراد...' : rows.length > 0 ? `استيراد ${rows.length} منتجاً` : 'استيراد المنتجات'}
        </button>
      </div>
    </AdminShell>
  );
}
