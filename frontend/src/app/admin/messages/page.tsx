'use client';
import { useEffect, useState } from 'react';
import { AdminShell } from '@/components/admin-shell';
import { api } from '@/lib/api';

export default function AdminMessagesPage() {
  const [messages, setMessages] = useState<any[]>([]);
  const [audit, setAudit] = useState<any[]>([]);
  const [error, setError] = useState('');

  useEffect(() => {
    (async () => {
      try {
        const [m, a] = await Promise.all([api<any[]>('/admin/messages'), api<any[]>('/audit')]);
        setMessages(m || []); setAudit(a || []);
      } catch (e: any) { setError(e.message); }
    })();
  }, []);

  return (
    <AdminShell>
      <div className="mb-6">
        <h1 className="text-2xl font-extrabold">الرسائل وسجل العمليات</h1>
        <p className="text-sm text-slate-600">متابعة الرسائل الداخلية وسجل التدقيق للعمليات الحساسة.</p>
      </div>
      {error && <div className="card p-4 mb-4 bg-red-50 border-red-200 text-red-700 text-sm">{error}</div>}
      <div className="grid lg:grid-cols-2 gap-4">
        <div className="card p-5">
          <h2 className="font-bold mb-3">الرسائل الداخلية</h2>
          <div className="space-y-2 max-h-[600px] overflow-auto">
            {messages.map((m) => (
              <div key={m.id} className="border border-slate-200 rounded-xl p-3 text-sm">
                <div className="flex justify-between gap-2"><span className="font-medium">{m.channel} / {m.direction}</span><span className="text-xs text-slate-500">{new Date(m.createdAt).toLocaleString('ar-DZ')}</span></div>
                <div className="mt-2 text-slate-700 whitespace-pre-line">{m.body}</div>
                {m.order?.orderNumber && <div className="mt-2 text-xs text-slate-500">طلب: {m.order.orderNumber}</div>}
              </div>
            ))}
            {messages.length === 0 && <div className="text-sm text-slate-500">لا توجد رسائل بعد.</div>}
          </div>
        </div>
        <div className="card p-5">
          <h2 className="font-bold mb-3">سجل التدقيق (Audit Log)</h2>
          <div className="space-y-2 max-h-[600px] overflow-auto">
            {audit.map((a) => (
              <div key={a.id} className="border border-slate-200 rounded-xl p-3 text-sm">
                <div className="flex justify-between gap-2"><span className="font-medium">{a.action}</span><span className="text-xs text-slate-500">{new Date(a.createdAt).toLocaleString('ar-DZ')}</span></div>
                <div className="text-xs text-slate-500 mt-1">{a.entityType} {a.entityId ? `#${a.entityId.slice(0,8)}` : ''}</div>
                {a.actor?.name && <div className="text-xs text-slate-600 mt-1">بواسطة: {a.actor.name}</div>}
              </div>
            ))}
            {audit.length === 0 && <div className="text-sm text-slate-500">لا توجد سجلات بعد.</div>}
          </div>
        </div>
      </div>
    </AdminShell>
  );
}
