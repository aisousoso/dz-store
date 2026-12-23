'use client';
import { useEffect, useState } from 'react';
import { AdminShell } from '@/components/admin-shell';
import { api } from '@/lib/api';

export default function AdminSyncPage() {
  const [status, setStatus] = useState<any>(null);
  const [logs, setLogs] = useState<any[]>([]);
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState('');
  const [chunks, setChunks] = useState<Array<{ filename: string; csv?: string; contentBase64?: string }>>([]);
  const [pasteText, setPasteText] = useState('');
  const [importMode, setImportMode] = useState('catalog');
  const [marginPct, setMarginPct] = useState(20);
  const [importErrors, setImportErrors] = useState<string[]>([]);

  const addChunk = (chunk: { filename: string; csv?: string; contentBase64?: string }) => {
    if (!chunk.csv?.trim() && !chunk.contentBase64?.trim()) return;
    setError(''); setMsg(''); setImportErrors([]);
    setChunks((prev) => [...prev, chunk]);
  };

  const bufferToBase64 = (buffer: ArrayBuffer) => {
    const bytes = new Uint8Array(buffer);
    let binary = '';
    const step = 0x8000;
    for (let i = 0; i < bytes.length; i += step) {
      binary += String.fromCharCode(...bytes.subarray(i, i + step));
    }
    return btoa(binary);
  };

  const onPickFiles = async (files: FileList | null) => {
    if (!files) return;
    for (const file of Array.from(files)) {
      if (/\.xlsx$/i.test(file.name)) {
        if (file.size > 8_000_000) { setError(`الملف ${file.name} يتجاوز 8 ميغابايت.`); continue; }
        const buffer = await file.arrayBuffer();
        addChunk({ filename: file.name, contentBase64: bufferToBase64(buffer) });
        continue;
      }
      if (/\.xls$/i.test(file.name)) {
        setError(`الصيغة القديمة ${file.name} غير مدعومة؛ احفظ الملف بصيغة .xlsx أو CSV.`);
        continue;
      }
      if (file.size > 2_000_000) { setError(`الملف ${file.name} يتجاوز 2 ميغابايت.`); continue; }
      addChunk({ filename: file.name, csv: await file.text() });
    }
  };

  const downloadTemplate = () => {
    const header = 'supplierProductId,name,costPrice,salePrice,stockQuantity,sku,description,imageUrl\n';
    const blob = new Blob(['\uFEFF' + header], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'sawa9ly-import-template.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const runImport = async () => {
    if (chunks.length === 0) { setError('أضف ملف CSV أو XLSX أو الصق بيانات صفحة من سوقلي أولاً.'); return; }
    setBusy('file'); setMsg(''); setError(''); setImportErrors([]);
    try {
      const result: any = await api('/admin/sync/import-file', {
        method: 'POST',
        body: JSON.stringify({ files: chunks, mode: importMode, defaultMarginPercent: marginPct }),
      });
      setMsg(result.summary || 'تم الاستيراد');
      if (Array.isArray(result.errors) && result.errors.length) setImportErrors(result.errors);
      setChunks([]);
      await load();
    } catch (e: any) {
      setError(e.message);
    } finally {
      setBusy('');
    }
  };

  const load = async () => {
    try {
      const [supplierStatus, syncLogs] = await Promise.all([
        api<any>('/admin/supplier/status'),
        api<any[]>('/admin/sync/logs'),
      ]);
      setStatus(supplierStatus);
      setLogs(Array.isArray(syncLogs) ? syncLogs : []);
    } catch (e: any) {
      setError(e.message);
    }
  };

  useEffect(() => { load(); }, []);

  const run = async (path: string, label: string) => {
    setBusy(label);
    setMsg('');
    setError('');
    try {
      const result: any = await api(path, { method: 'POST', body: '{}' });
      setMsg(result.summary || 'تمت العملية بنجاح');
      await load();
    } catch (e: any) {
      setError(e.message);
    } finally {
      setBusy('');
    }
  };

  return (
    <AdminShell>
      <div className="mb-6">
        <h1 className="text-2xl font-extrabold">المزامنة والمورد (Sawa9ly)</h1>
        <p className="mt-1 text-sm leading-7 text-slate-600">
          التكامل يعمل فقط عبر واجهة برمجة التطبيقات الرسمية الموثقة.
          لا يُستخدم scraping أو محاكاة أو أي إرسال غير مصرح به.
        </p>
      </div>

      {msg && <div className="card mb-4 border-green-200 bg-green-50 p-4 text-sm text-green-800">{msg}</div>}
      {error && <div className="card mb-4 border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div>}

      <div className="space-y-4">
        <div className="card space-y-4 p-5">
          <h2 className="font-bold">حالة التكامل</h2>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between border-b border-slate-100 pb-2"><span>مهيّأ</span><span>{status?.configured ? 'نعم' : 'لا'}</span></div>
            <div className="flex justify-between border-b border-slate-100 pb-2"><span>مفعّل</span><span>{status?.enabled ? 'نعم' : 'لا'}</span></div>
            <div className="flex justify-between border-b border-slate-100 pb-2"><span>الوضع</span><span dir="ltr">{status?.mode || '-'}</span></div>
          </div>

          <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm leading-7 text-amber-900">
            {status?.note || 'لم يتم افتراض وجود واجهة API رسمية لدى Sawa9ly. يلزم التحقق الرسمي قبل تفعيل التكامل.'}
          </div>

          <div className="space-y-2 pt-2">
            <button className="btn btn-primary w-full" disabled={!!busy} onClick={() => run('/admin/sync/import-products', 'import')}>
              {busy === 'import' ? 'جارٍ استيراد المنتجات...' : 'استيراد المنتجات من Sawa9ly عبر API الرسمي'}
            </button>
            <button className="btn btn-outline w-full" disabled={!!busy} onClick={() => run('/admin/sync/prices-stock', 'sync')}>
              {busy === 'sync' ? 'جارٍ مزامنة الأسعار والمخزون...' : 'مزامنة الأسعار والمخزون'}
            </button>
            <button className="btn btn-outline w-full" disabled={!!busy} onClick={() => run('/admin/sync/order-statuses', 'orders')}>
              {busy === 'orders' ? 'جارٍ تحديث حالات الطلبات...' : 'تحديث حالات طلبات المورد'}
            </button>
          </div>

          <p className="text-xs leading-6 text-slate-500">
            إذا لم تُضبط مفاتيح الواجهة الرسمية، سترفض العملية برسالة واضحة ولن تُنفذ أي محاكاة.
          </p>
        </div>

        <div className="card space-y-4 p-5">
          <h2 className="font-bold">استيراد ملف صدّرته يدوياً من سوقلي</h2>
          <p className="text-sm leading-7 text-slate-600">
            صدّر المنتجات من حسابك في <span dir="ltr">sawa9ly.app/dashboard</span> بصيغة XLSX أو CSV ثم ارفعه هنا.
            لا يتم الاتصال بالمورد ولا يُطلب اسم المستخدم أو كلمة المرور؛ يُحفظ <span dir="ltr">supplierProductId</span> لمنع التكرار.
          </p>

          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn btn-outline" onClick={downloadTemplate}>تحميل نموذج CSV (عناوين فقط)</button>
            <label className="btn btn-outline cursor-pointer">
              اختر ملفات XLSX أو CSV (متعددة)
              <input type="file" multiple accept=".xlsx,.csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv" className="hidden" onChange={(e) => void onPickFiles(e.target.files)} />
            </label>
          </div>

          <div className="space-y-2">
            <label className="block text-sm">
              <span className="text-slate-600">أو الصق جدولاً منسوخاً من صفحة سوقلي (مع سطر العناوين)</span>
              <textarea className="input mt-1 min-h-[90px]" dir="auto" value={pasteText} onChange={(e) => setPasteText(e.target.value)} placeholder="الصق هنا صف العناوين ثم الصفوف المنسوخة..." />
            </label>
            <button type="button" className="btn btn-outline" disabled={!pasteText.trim()} onClick={() => { addChunk({ filename: `صفحة ملصوقة ${chunks.length + 1}`, csv: pasteText }); setPasteText(''); }}>
              إضافة إلى قائمة الاستيراد
            </button>
          </div>

          {chunks.length > 0 && (
            <div className="rounded-xl border border-slate-200 p-3 text-xs space-y-1">
              <div className="font-bold text-slate-700">الدفعمات المضافة ({chunks.length}):</div>
              {chunks.map((c, i) => (
                <div key={i} className="flex items-center justify-between gap-2">
                  <span dir="ltr" className="truncate text-slate-600">{c.filename}</span>
                  <button type="button" className="text-red-600" onClick={() => setChunks((prev) => prev.filter((_, idx) => idx !== i))}>حذف</button>
                </div>
              ))}
              <p className="text-slate-500 pt-1">سيتم دمجها وإزالة التكرار تلقائياً عبر معرّف المنتج قبل الاستيراد (حتى 2500 منتج).</p>
            </div>
          )}

          <div className="grid sm:grid-cols-2 gap-3">
            <label className="block text-sm">
              <span className="text-slate-600">نوع الاستيراد</span>
              <select className="input mt-1" value={importMode} onChange={(e) => setImportMode(e.target.value)}>
                <option value="catalog">إنشاء/تحديث المنتجات</option>
                <option value="prices_stock">تحديث الأسعار والمخزون فقط</option>
              </select>
            </label>
            <label className="block text-sm">
              <span className="text-slate-600">هامش افتراضي للمنتجات الجديدة (%)</span>
              <input className="input mt-1" type="number" min="1" max="200" value={marginPct} onChange={(e) => setMarginPct(Number(e.target.value || 20))} />
            </label>
          </div>

          <button className="btn btn-primary w-full" disabled={!!busy || chunks.length === 0} onClick={() => void runImport()}>
            {busy === 'file' ? 'جارٍ الاستيراد...' : 'استيراد كل الدفعات'}
          </button>

          {importErrors.length > 0 && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">
              <div className="font-bold mb-1">أخطاء الصفوف (أول 20):</div>
              <ul className="list-disc pr-5 space-y-1">{importErrors.map((err, i) => <li key={i}>{err}</li>)}</ul>
            </div>
          )}

          <p className="text-xs leading-6 text-slate-500">
            الأعمدة المدعومة: <span dir="ltr">supplierProductId, name, costPrice, salePrice, stockQuantity, sku, description, imageUrl</span>
            (أو ما يقابلها بالعربية). المنتجات الجديدة تُحفظ كمسودة بانتظار مراجعتك ونشرها من صفحة المنتجات.
          </p>
        </div>

        <div className="card p-5">
          <h2 className="mb-3 font-bold">سجل المزامنة والأخطاء</h2>
          <div className="max-h-[520px] space-y-2 overflow-auto">
            {logs.map((log) => (
              <div key={log.id} className="rounded-xl border border-slate-200 p-3 text-sm">
                <div className="flex justify-between gap-2">
                  <span className="font-medium">{log.type}</span>
                  <span className={log.status === 'SUCCESS' ? 'text-green-700' : log.status === 'FAILED' ? 'text-red-700' : 'text-amber-700'}>{log.status}</span>
                </div>
                <div className="mt-1 text-xs text-slate-500">
                  {new Date(log.startedAt).toLocaleString('ar-DZ')}
                </div>
                {log.summary && <div className="mt-2 text-slate-700">{log.summary}</div>}
                {log.error && <div className="mt-2 text-red-700">{log.error}</div>}
              </div>
            ))}
            {logs.length === 0 && <div className="text-sm text-slate-500">لا توجد سجلات بعد.</div>}
          </div>
        </div>
      </div>
    </AdminShell>
  );
}
