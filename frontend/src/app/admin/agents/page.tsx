'use client';
import { useCallback, useEffect, useState } from 'react';
import { AdminShell } from '@/components/admin-shell';
import { api } from '@/lib/api';
import { Bot, Play, Save, Clock3, ShieldCheck, AlertCircle, CheckCircle2, Settings2 } from 'lucide-react';

type Rules = any;

const ACTION_LABELS: Record<string, string> = {
  AGENTS_RUN: 'دورة وكلاء مكتملة',
  AGENTS_RUN_SKIPPED: 'تم تخطي الدورة',
  AGENT_RUN_ERROR: 'خطأ في وكيل',
  AGENT_RULES_UPDATED: 'تم تحديث القواعد',
  AGENT_PRICE_ADJUSTED: 'تعديل سعر منتج',
  AGENT_ORDER_AUTO_APPROVED: 'موافقة آلية على طلب',
  AGENT_ORDER_FLAGGED: 'طلب وُضع للمراجعة',
  AGENT_SUPPORT_REPLY_DRAFTED: 'تم تجهيز رد دعم',
  AGENT_REPORT_GENERATED: 'تم إنشاء تقرير',
};

function Switch({ checked, onChange, label, hint }: { checked: boolean; onChange: (v: boolean) => void; label: string; hint?: string }) {
  return (
    <label className="flex items-start justify-between gap-4 rounded-xl border border-slate-200 p-4 cursor-pointer hover:bg-slate-50">
      <div>
        <div className="font-medium text-slate-900 text-sm">{label}</div>
        {hint && <div className="text-xs text-slate-500 mt-1 leading-6">{hint}</div>}
      </div>
      <span className={`relative mt-0.5 inline-flex h-6 w-11 shrink-0 rounded-full transition ${checked ? 'bg-teal-600' : 'bg-slate-300'}`}>
        <input type="checkbox" className="sr-only" checked={checked} onChange={(e) => onChange(e.target.checked)} />
        <span className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition mt-0.5 ${checked ? 'translate-x-0.5' : 'translate-x-5'}`} />
      </span>
    </label>
  );
}

function NumberField({ label, hint, value, onChange, min = 0 }: { label: string; hint?: string; value: number; onChange: (v: number) => void; min?: number }) {
  return (
    <label className="block">
      <div className="text-sm font-medium text-slate-800">{label}</div>
      {hint && <div className="text-xs text-slate-500 mt-1 leading-5">{hint}</div>}
      <input type="number" min={min} className="input mt-2" value={value ?? 0} onChange={(e) => onChange(Number(e.target.value))} />
    </label>
  );
}

export default function AdminAgentsPage() {
  const [status, setStatus] = useState<any>(null);
  const [runs, setRuns] = useState<any[]>([]);
  const [rules, setRules] = useState<Rules>(null);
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
      setRuns(Array.isArray(r) ? r : []);
      setRules(rulesRes);
      setError('');
    } catch (e: any) {
      setError(e.message || 'تعذر تحميل بيانات الوكلاء.');
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const runNow = async () => {
    setBusy(true); setNotice(''); setError('');
    try {
      const result = await api<any>('/admin/agents/run', { method: 'POST' });
      setNotice(result?.skipped ? (result.reason || 'تم تخطي الدورة.') : 'تم تشغيل دورة الوكلاء بنجاح.');
      await load();
    } catch (e: any) { setError(e.message || 'تعذر تشغيل الوكلاء.'); }
    finally { setBusy(false); }
  };

  const saveRules = async () => {
    if (!rules) return;
    setBusy(true); setNotice(''); setError('');
    try {
      await api<any>('/admin/agents/rules', { method: 'PUT', body: JSON.stringify(rules) });
      setNotice('تم حفظ الإعدادات بنجاح.');
      await load();
    } catch (e: any) { setError(e.message || 'تعذر حفظ الإعدادات.'); }
    finally { setBusy(false); }
  };

  const setRoot = (key: string, value: any) => setRules((p: any) => ({ ...p, [key]: value }));
  const setGroup = (group: string, key: string, value: any) => setRules((p: any) => ({ ...p, [group]: { ...(p?.[group] || {}), [key]: value } }));

  const lastRun = status?.lastRun;
  const lastRunText = lastRun?.finishedAt ? new Date(lastRun.finishedAt).toLocaleString('ar-DZ') : 'لم يتم التشغيل بعد';

  return (
    <AdminShell>
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-extrabold text-slate-900 flex items-center gap-2"><Bot className="size-7 text-teal-700" /> وكلاء المتجر</h1>
          <p className="text-sm text-slate-600 mt-1 max-w-2xl">مساعدات تلقائية تعمل بقواعد واضحة على بيانات المتجر الحقيقية. يمكنك تفعيلها أو تعطيلها وضبطها بسهولة.</p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <button onClick={saveRules} disabled={busy || !rules} className="btn btn-outline gap-2"><Save className="size-4" /> حفظ الإعدادات</button>
          <button onClick={runNow} disabled={busy} className="btn btn-primary gap-2"><Play className="size-4" />{busy ? 'جارٍ التنفيذ...' : 'تشغيل الآن'}</button>
        </div>
      </div>

      {error && <div className="card p-4 mb-4 bg-red-50 border-red-200 text-red-700 text-sm flex items-start gap-2"><AlertCircle className="size-5 shrink-0 mt-0.5" />{error}</div>}
      {notice && <div className="card p-4 mb-4 bg-emerald-50 border-emerald-200 text-emerald-800 text-sm flex items-start gap-2"><CheckCircle2 className="size-5 shrink-0 mt-0.5" />{notice}</div>}

      <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
        <div className="card p-5">
          <div className="text-sm text-slate-500">حالة الوكلاء</div>
          <div className={`mt-2 text-xl font-extrabold ${status?.enabled ? 'text-green-700' : 'text-amber-700'}`}>{status?.enabled ? 'مفعّلة' : 'متوقفة'}</div>
          <div className="text-xs text-slate-500 mt-2">{status?.autorun ? 'التشغيل التلقائي مفعّل' : 'التشغيل التلقائي متوقف'}</div>
        </div>
        <div className="card p-5">
          <div className="text-sm text-slate-500">التشغيل التلقائي</div>
          <div className="mt-2 text-xl font-extrabold text-slate-900">كل {status?.intervalMinutes ?? rules?.intervalMinutes ?? 15} دقيقة</div>
          <div className="text-xs text-slate-500 mt-2">يمكنك تغيير الفاصل من الإعدادات</div>
        </div>
        <div className="card p-5">
          <div className="text-sm text-slate-500">آخر تشغيل</div>
          <div className="mt-2 text-sm font-bold text-slate-900">{lastRunText}</div>
          <div className="text-xs text-slate-500 mt-2">{lastRun?.trigger === 'manual' ? 'يدوي' : lastRun?.trigger === 'scheduler' ? 'تلقائي' : '—'}</div>
        </div>
        <div className="card p-5">
          <div className="text-sm text-slate-500">وضع الأمان</div>
          <div className="mt-2 text-sm font-bold text-slate-900 flex items-center gap-2"><ShieldCheck className="size-4 text-teal-700" /> قواعد فقط</div>
          <div className="text-xs text-slate-500 mt-2">بدون ذكاء اصطناعي خارجي وبدون إجراءات مخفية</div>
        </div>
      </div>

      <div className="grid xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2 space-y-6">
          <div className="card p-5">
            <div className="flex items-center gap-2 mb-4">
              <Settings2 className="size-5 text-teal-700" />
              <h2 className="font-bold text-slate-900">الإعدادات العامة</h2>
            </div>
            <div className="grid md:grid-cols-2 gap-4">
              <Switch checked={!!rules?.enabled} onChange={(v) => setRoot('enabled', v)} label="تفعيل الوكلاء" hint="إيقاف هذا الخيار يوقف كل الوكلاء." />
              <NumberField label="كل كم دقيقة يعملون تلقائياً؟" hint="مثال: 15 يعني تشغيل دورة كل 15 دقيقة." value={rules?.intervalMinutes ?? 15} min={1} onChange={(v) => setRoot('intervalMinutes', v)} />
            </div>
          </div>

          <div className="card p-5">
            <h2 className="font-bold text-slate-900 mb-1">وكيل التسعير</h2>
            <p className="text-sm text-slate-500 mb-4">يتحقق من أسعار المنتجات ويصحح السعر عند وجود مشكلة في الربح.</p>
            <div className="grid md:grid-cols-2 gap-4">
              <Switch checked={!!rules?.pricing?.autoApply} onChange={(v) => setGroup('pricing', 'autoApply', v)} label="تطبيق تصحيح السعر تلقائياً" hint="إذا كان مغلقاً، لن يغيّر الأسعار." />
              <NumberField label="أقل ربح مقبول (دج)" hint="إذا كان الربح أقل من هذا الرقم، يعتبر السعر needs correction." value={rules?.pricing?.minProfitDzd ?? 100} onChange={(v) => setGroup('pricing', 'minProfitDzd', v)} />
              <NumberField label="أقصى نسبة تغيير للسعر (%)" hint="يحميك من تغييرات سعر كبيرة ومفاجئة." value={rules?.pricing?.maxChangePercent ?? 30} min={1} onChange={(v) => setGroup('pricing', 'maxChangePercent', v)} />
            </div>
          </div>

          <div className="card p-5">
            <h2 className="font-bold text-slate-900 mb-1">وكيل الطلبات</h2>
            <p className="text-sm text-slate-500 mb-4">يراجع الطلبات الجديدة ويوافق عليها تلقائياً فقط عندما تكون واضحة وآمنة.</p>
            <div className="grid md:grid-cols-2 gap-4">
              <Switch checked={!!rules?.orders?.autoApprove} onChange={(v) => setGroup('orders', 'autoApprove', v)} label="موافقة تلقائية على الطلبات الواضحة" hint="الطلبات المشبوهة أو غير المكتملة تبقى للمراجعة." />
              <NumberField label="أقل طول للعنوان (حروف)" hint="العناوين القصيرة جداً تُترك للمراجعة." value={rules?.orders?.minAddressLength ?? 10} min={1} onChange={(v) => setGroup('orders', 'minAddressLength', v)} />
              <NumberField label="أقصى عدد طلبات من نفس الهاتف خلال 24 ساعة" hint="للتقليل من التكرار/الإزعاج." value={rules?.orders?.maxOrdersPerPhone24h ?? 5} min={1} onChange={(v) => setGroup('orders', 'maxOrdersPerPhone24h', v)} />
              <NumberField label="أقصى مبلغ للطلب (دج)" hint="الطلبات الكبيرة جداً تُترك للمراجعة اليدوية." value={rules?.orders?.maxTotalDzd ?? 500000} min={1000} onChange={(v) => setGroup('orders', 'maxTotalDzd', v)} />
              <NumberField label="أقصى عدد منتجات داخل الطلب" hint="الطلبات الكبيرة تُترك للمراجعة." value={rules?.orders?.maxItems ?? 10} min={1} onChange={(v) => setGroup('orders', 'maxItems', v)} />
              <NumberField label="مهلة قبل المراجعة (دقائق)" hint="اترك وقتاً بسيطاً قبل أن يتصرف الوكيل." value={rules?.orders?.minReviewMinutes ?? 2} min={0} onChange={(v) => setGroup('orders', 'minReviewMinutes', v)} />
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            <div className="card p-5">
              <h2 className="font-bold text-slate-900 mb-1">وكيل الدعم</h2>
              <p className="text-sm text-slate-500 mb-4">يجهّز مسودات ردود للزبائن بناءً على بيانات الطلب.</p>
              <div className="space-y-4">
                <Switch checked={!!rules?.support?.enabled} onChange={(v) => setGroup('support', 'enabled', v)} label="تفعيل وكيل الدعم" hint="عند الإيقاف لن يجهّز ردوداً." />
                <NumberField label="أقصى عدد ردود في كل دورة" value={rules?.support?.maxRepliesPerRun ?? 20} min={1} onChange={(v) => setGroup('support', 'maxRepliesPerRun', v)} />
              </div>
            </div>
            <div className="card p-5">
              <h2 className="font-bold text-slate-900 mb-1">وكيل التقارير</h2>
              <p className="text-sm text-slate-500 mb-4">ينشئ تقريراً دورياً عن حالة المتجر.</p>
              <div className="space-y-4">
                <Switch checked={!!rules?.reports?.enabled} onChange={(v) => setGroup('reports', 'enabled', v)} label="تفعيل التقارير" hint="ينشئ ملخصاً دورياً في السجل." />
                <NumberField label="تنبيه المخزون المنخفض" hint="عندما يصل المخزون لهذا الرقم أو أقل." value={rules?.reports?.lowStockThreshold ?? 5} min={0} onChange={(v) => setGroup('reports', 'lowStockThreshold', v)} />
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <div className="card p-5">
            <h2 className="font-bold text-slate-900 mb-4">ماذا يفعل كل وكيل؟</h2>
            <div className="space-y-3">
              {(status?.roles || []).map((role: any) => (
                <div key={role.key} className="rounded-xl border border-slate-200 p-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-sm text-slate-900">{role.label}</span>
                    <span className={`text-xs px-2 py-1 rounded-full ${role.enabled ? 'bg-green-100 text-green-700' : 'bg-slate-100 text-slate-600'}`}>{role.enabled ? 'مفعّل' : 'متوقف'}</span>
                  </div>
                  <p className="text-xs text-slate-600 mt-2 leading-6">{role.duty}</p>
                </div>
              ))}
              {(!status?.roles || status.roles.length === 0) && <div className="text-sm text-slate-500">لا توجد بيانات بعد.</div>}
            </div>
          </div>

          <div className="card p-5">
            <div className="flex items-center justify-between gap-2 mb-4">
              <h2 className="font-bold text-slate-900">آخر النشاطات</h2>
              <span className="text-xs text-slate-500">{runs.length} سجل</span>
            </div>
            <div className="space-y-2 max-h-[520px] overflow-auto">
              {runs.slice(0, 20).map((r) => (
                <div key={r.id} className="border border-slate-200 rounded-xl p-3 text-sm">
                  <div className="flex justify-between gap-2">
                    <span className="font-medium text-slate-800">{ACTION_LABELS[r.action] || r.action}</span>
                    <span className="text-[11px] text-slate-500 whitespace-nowrap">{new Date(r.createdAt).toLocaleString('ar-DZ')}</span>
                  </div>
                  {r.after?.results && Array.isArray(r.after.results) && (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {r.after.results.map((x: any, i: number) => (
                        <span key={i} className="text-[11px] px-2 py-1 rounded-full bg-slate-100 text-slate-600">
                          {x.name}: {x.error ? 'خطأ' : (x.adjusted ?? x.approved ?? x.replied ?? x.flagged ?? (x.ok ? 'تم' : 0))}
                        </span>
                      ))}
                    </div>
                  )}
                  {r.action === 'AGENT_RUN_ERROR' && r.after?.error && (
                    <div className="mt-2 text-xs text-red-700 bg-red-50 rounded-lg p-2">{String(r.after.error)}</div>
                  )}
                </div>
              ))}
              {runs.length === 0 && <div className="text-sm text-slate-500">لا يوجد نشاط بعد. اضغط &quot;تشغيل الآن&quot; للتجربة.</div>}
            </div>
          </div>
        </div>
      </div>

      <div className="mt-6 card p-4 bg-slate-50 border-slate-200 text-sm text-slate-600 flex items-start gap-2">
        <Clock3 className="size-4 mt-0.5 text-slate-500 shrink-0" />
        <p>ملاحظة: التشغيل التلقائي يعمل عندما يكون الخادم مستيقظاً. إذا كان السيرفر في وضع السكون، استخدم زر «تشغيل الآن» أو افتح لوحة الإدارة بعد استيقاظه.</p>
      </div>
    </AdminShell>
  );
}
