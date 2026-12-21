'use client';
import { useCallback, useEffect, useState } from 'react';
import { AdminShell } from '@/components/admin-shell';
import { api } from '@/lib/api';

export default function AdminAgentsPage() {
  const [status, setStatus] = useState<any>(null);
  const [runs, setRuns] = useState<any[]>([]);
  const [rules, setRules] = useState<any>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const [s, r, rulesRes] = await Promise.all([
        api<any>('/admin/agents'),
        api<any[]>('/admin/agents/runs'),
        api<any>('/admin/agents/rules'),
      ]);
      setStatus(s);
      setRuns(r || []);
      setRules(rulesRes);
      setError('');
    } catch (e: any) {
      setError(e.message);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const runNow = async () => {
    setBusy(true); setNotice('');
    try {
      const result = await api<any>('/admin/agents/run', { method: 'POST' });
      setNotice(result?.skipped ? result.reason : 'تم تنفيذ دورة الوكلاء بنجاح.');
      await load();
    } catch (e: any) { setError(e.message); }
    finally { setBusy(false); }
  };

  const saveRules = async () => {
    if (!rules) return;
    setBusy(true); setNotice('');
    try {
      await api<any>('/admin/agents/rules', { method: 'PUT', body: JSON.stringify(rules) });
      setNotice('تم حفظ قواعد الوكلاء وتطبيقها.');
      await load();
    } catch (e: any) { setError(e.message); }
    finally { setBusy(false); }
  };

  const setField = (group: string, key: string, value: any) => {
    setRules((prev: any) => ({
      ...prev,
      [group]: { ...(prev?.[group] || {}), [key]: value },
    }));
  };

  const numberInput = (group: string, key: string, label: string) => (
    <label className="block text-sm">
      <span className="text-slate-600">{label}</span>
      <input
        type="number"
        className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2"
        value={(group === 'root' ? rules?.[key] : rules?.[group]?.[key]) ?? 0}
        onChange={(e) => group === 'root'
          ? setRules((p: any) => ({ ...p, [key]: Number(e.target.value) }))
          : setField(group, key, Number(e.target.value))}
      />
    </label>
  );

  const checkInput = (group: string, key: string, label: string) => (
    <label className="flex items-center gap-2 text-sm mt-4">
      <input
        type="checkbox"
        checked={!!(group === 'root' ? rules?.[key] : rules?.[group]?.[key])}
        onChange={(e) => group === 'root' ? setRules((p: any) => ({ ...p, [key]: e.target.checked })) : setField(group, key, e.target.checked)}
      />
      <span>{label}</span>
    </label>
  );

  return (
    <AdminShell>
      <div className="mb-6 flex items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold">وكلاء المتجر (تسيير آلي)</h1>
          <p className="text-sm text-slate-600">أدوار حتمية بالقواعد، تعمل على بيانات المتجر الحقيقية فقط، وتسجّل كل فعل في سجل التدقيق.</p>
        </div>
        <button onClick={runNow} disabled={busy} className="rounded-xl bg-teal-700 text-white px-4 py-2 text-sm font-bold disabled:opacity-50">
          {busy ? 'جارٍ التنفيذ...' : 'تشغيل دورة الآن'}
        </button>
      </div>

      {error && <div className="card p-4 mb-4 bg-red-50 border-red-200 text-red-700 text-sm">{error}</div>}
      {notice && <div className="card p-4 mb-4 bg-emerald-50 border-emerald-200 text-emerald-700 text-sm">{notice}</div>}

      {status && (
        <>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
            <div className="card p-4"><div className="text-xs text-slate-500">الحالة العامة</div><div className={'font-bold mt-1 ' + (status.enabled ? 'text-emerald-700' : 'text-red-700')}>{status.enabled ? 'مفعّلة' : 'معطّلة'}</div></div>
            <div className="card p-4"><div className="text-xs text-slate-500">الفاصل الزمني</div><div className="font-bold mt-1">كل {status.intervalMinutes} دقيقة</div></div>
            <div className="card p-4"><div className="text-xs text-slate-500">الذكاء الاصطناعي (LLM)</div><div className="font-bold mt-1">{status.llmEnabled ? 'مفعّل' : 'بلا مفتاح — قواعد فقط'}</div></div>
            <div className="card p-4"><div className="text-xs text-slate-500">الإرسال للمورد</div><div className="font-bold mt-1 text-amber-700">{status.supplierDispatchAllowed ? 'آلي' : 'يتطلب موافقة إدارية'}</div></div>
          </div>

          <div className="card p-5 mb-6">
            <h2 className="font-bold mb-3">الأدوار والمهام</h2>
            <div className="grid md:grid-cols-2 gap-3">
              {(status.roles || []).map((role: any) => (
                <div key={role.key} className="border border-slate-200 rounded-xl p-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-sm">{role.label}</span>
                    <span className={'text-xs rounded-full px-2 py-1 ' + (role.enabled ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500')}>{role.enabled ? 'مفعّل' : 'معطّل'}</span>
                  </div>
                  <p className="text-xs text-slate-600 mt-2 leading-relaxed">{role.duty}</p>
                </div>
              ))}
            </div>
            <p className="text-xs text-slate-500 mt-4 leading-relaxed">{status.note}</p>
          </div>
        </>
      )}

      {rules && (
        <div className="card p-5 mb-6">
          <div className="flex items-center justify-between gap-3 mb-4">
            <h2 className="font-bold">قواعد التشغيل</h2>
            <button onClick={saveRules} disabled={busy} className="rounded-xl bg-slate-900 text-white px-4 py-2 text-sm font-bold disabled:opacity-50">حفظ القواعد</button>
          </div>
          <div className="grid md:grid-cols-3 gap-4">
            <div className="space-y-3">
              <h3 className="font-bold text-sm text-slate-700">عام</h3>
              {numberInput('root', 'intervalMinutes', 'الفاصل بالدقائق')}
              {checkInput('root', 'enabled', 'تفعيل الوكلاء')}
            </div>
            <div className="space-y-3">
              <h3 className="font-bold text-sm text-slate-700">التسعير والكتالوج</h3>
              {numberInput('pricing', 'minProfitDzd', 'أقل ربح (دج)')}
              {numberInput('pricing', 'maxChangePercent', 'أقصى تغيير (%)')}
              {checkInput('pricing', 'autoApply', 'تطبيق التسعير تلقائياً')}
            </div>
            <div className="space-y-3">
              <h3 className="font-bold text-sm text-slate-700">فرز الطلبات</h3>
              {numberInput('orders', 'minReviewMinutes', 'أقل مدة مراجعة (دقائق)')}
              {numberInput('orders', 'minAddressLength', 'أقل طول للعنوان')}
              {numberInput('orders', 'maxOrdersPerPhone24h', 'أقصى طلبات/رقم/24س')}
              {numberInput('orders', 'maxTotalDzd', 'أقصى مبلغ (دج)')}
              {numberInput('orders', 'maxItems', 'أقصى عدد منتجات')}
              {checkInput('orders', 'autoApprove', 'موافقة آلية على الطلبات')}
            </div>
            <div className="space-y-3">
              <h3 className="font-bold text-sm text-slate-700">الدعم والتقارير</h3>
              {numberInput('support', 'maxRepliesPerRun', 'أقصى ردود/دورة')}
              {checkInput('support', 'enabled', 'تفعيل وكيل الدعم')}
              {numberInput('reports', 'lowStockThreshold', 'حد المخزون المنخفض')}
              {checkInput('reports', 'enabled', 'تفعيل وكيل التقارير')}
            </div>
          </div>
        </div>
      )}

      <div className="card p-5">
        <h2 className="font-bold mb-3">آخر دورات الوكلاء</h2>
        <div className="space-y-2 max-h-[500px] overflow-auto">
          {runs.map((r) => (
            <div key={r.id} className="border border-slate-200 rounded-xl p-3 text-sm">
              <div className="flex justify-between gap-2">
                <span className="font-medium">{r.action}</span>
                <span className="text-xs text-slate-500">{new Date(r.createdAt).toLocaleString('ar-DZ')}</span>
              </div>
              {r.entityId && <div className="text-xs text-slate-500 mt-1">{r.entityType} #{String(r.entityId).slice(0, 8)}</div>}
              {r.after?.results && (
                <div className="text-xs text-slate-600 mt-2">
                  {r.after.results.map((x: any) => `${x.name}: ${x.approved ?? x.adjusted ?? x.replied ?? x.ok ?? x.error ?? 0}`).join(' | ')}
                </div>
              )}
            </div>
          ))}
          {runs.length === 0 && <div className="text-sm text-slate-500">لا توجد دورات بعد.</div>}
        </div>
      </div>
    </AdminShell>
  );
}
