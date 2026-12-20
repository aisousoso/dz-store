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

      <div className="grid gap-4 lg:grid-cols-2">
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
