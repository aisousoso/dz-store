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
      const [s, l] = await Promise.all([api<any>('/admin/supplier/status'), api<any[]>('/admin/sync/logs')]);
      setStatus(s); setLogs(Array.isArray(l) ? l : []);
    } catch (e: any) { setError(e.message); }
  };
  useEffect(() => { load(); }, []);

  const run = async (path: string, label: string) => {
    setBusy(label); setMsg(''); setError('');
    try {
      const r: any = await api(path, { method: 'POST', body: '{}' });
      setMsg(r.summary || 'ØªÙ…Øª Ø§Ù„Ø¹Ù…Ù„ÙŠØ©');
      await load();
    } catch (e: any) { setError(e.message); }
    finally { setBusy(''); }
  };

  return (
    <AdminShell>
      <div className="mb-6">
        <h1 className="text-2xl font-extrabold">Ø§Ù„Ù…Ø²Ø§Ù…Ù†Ø© ÙˆØ§Ù„Ù…ÙˆØ±Ø¯ (Sawa9ly)</h1>
        <p className="text-sm text-slate-600">Ø§Ù„ØªÙƒØ§Ù…Ù„ ÙŠØ¹Ù…Ù„ ÙÙ‚Ø· Ø¹Ø¨Ø± API Ø§Ù„Ø±Ø³Ù…ÙŠØ© Ø§Ù„Ù…ÙˆØ«Ù‚Ø©. Ù„Ø§ ÙŠÙˆØ¬Ø¯ scraping Ø£Ùˆ Ù…Ø­Ø§ÙƒØ§Ø© ØºÙŠØ± Ù…ØµØ±Ù‘Ø­ Ø¨Ù‡Ø§.</p>
      </div>

      {msg && <div className="card p-4 mb-4 bg-green-50 border-green-200 text-green-800 text-sm">{msg}</div>}
      {error && <div className="card p-4 mb-4 bg-red-50 border-red-200 text-red-700 text-sm">{error}</div>}

      <div className="grid lg:grid-cols-2 gap-4">
        <div className="card p-5 space-y-3">
          <h2 className="font-bold">Ø­Ø§Ù„Ø© Ø§Ù„ØªÙƒØ§Ù…Ù„</h2>
          <div className="text-sm space-y-2">
            <div className="flex justify-between border-b border-slate-100 pb-2"><span>Ù…ÙÙ‡ÙŠØ£</span><span>{status?.configured ? 'Ù†Ø¹Ù…' : 'Ù„Ø§'}</span></div>
            <div className="flex justify-between border-b border-slate-100 pb-2"><span>Ù…ÙÙØ¹Ù‘Ù„</span><span>{status?.enabled ? 'Ù†Ø¹Ù…' : 'Ù„Ø§'}</span></div>
            <div className="flex justify-between border-b border-slate-100 pb-2"><span>Ø§Ù„ÙˆØ¶Ø¹</span><span>{status?.mode || '-'}</span></div>
          </div>
          <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-sm leading-7">
            {status?.note || 'Ù„Ù… ÙŠØªÙ… Ø§ÙØªØ±Ø§Ø¶ ÙˆØ¬ÙˆØ¯ API Ù„Ù€ Sawa9ly. ÙŠÙ„Ø²Ù… Ø§Ù„ØªØ­Ù‚Ù‚ Ø§Ù„Ø±Ø³Ù…ÙŠ Ù‚Ø¨Ù„ Ø§Ù„ØªÙØ¹ÙŠÙ„.'}
          </div>
          <div className="pt-2 space-y-2">
            <button className="btn btn-primary w-full" disabled={!!busy} onClick={() => run('/admin/sync/import-products', 'import')}>
              {busy === 'import' ? 'Ø¬Ø§Ø±Ù Ø§Ù„Ø§Ø³ØªÙŠØ±Ø§Ø¯...' : 'Ø§Ø³ØªÙŠØ±Ø§Ø¯ Ø§Ù„Ù…Ù†ØªØ¬Ø§Øª Ù…Ù† Sawa9ly (API Ø±Ø³Ù…ÙŠ)'}
            </button>
            <button className="btn btn-outline w-full" disabled={!!busy} onClick={() => run('/admin/sync/prices-stock', 'sync')}>
              {busy === 'sync' ? 'Ø¬Ø§Ø±Ù Ø§Ù„Ù…Ø²Ø§Ù…Ù†Ø©...' : 'Ù…Ø²Ø§Ù…Ù†Ø© Ø§Ù„Ø£Ø³Ø¹Ø§Ø± ÙˆØ§Ù„Ù…Ø®Ø²ÙˆÙ†'}
            </button>
            <button className="btn btn-outline w-full" disabled={!!busy} onClick={() => run('/admin/sync/order-statuses', 'orders')}>
              {busy === 'orders' ? 'Ø¬Ø§Ø±Ù Ø§Ù„ØªØ­Ø¯ÙŠØ«...' : 'ØªØ­Ø¯ÙŠØ« Ø­Ø§Ù„Ø§Øª Ø·Ù„Ø¨Ø§Øª Ø§Ù„Ù…ÙˆØ±Ø¯'}
            </button>
          </div>
          <p className="text-xs text-slate-500">Ø¥Ø°Ø§ Ù„Ù… ÙŠØªÙ… Ø¶Ø¨Ø· Ø§Ù„Ù…ÙØ§ØªÙŠØ­ Ø§Ù„Ø±Ø³Ù…ÙŠØ©ØŒ Ø³ØªØ±ÙØ¶ Ø§Ù„Ø¹Ù…Ù„ÙŠØ© Ø¨Ø±Ø³Ø§Ù„Ø© ÙˆØ§Ø¶Ø­Ø© ÙˆÙ„Ù† ØªÙÙ†ÙØ° Ø£ÙŠ Ù…Ø­Ø§ÙƒØ§Ø©.</p>
        </div>

        <div className="card p-5">
          <h2 className="font-bold mb-3">Ø³Ø¬Ù„ Ø§Ù„Ù…Ø²Ø§Ù…Ù†Ø© / Ø§Ù„Ø£Ø®Ø·Ø§Ø¡</h2>
          <div className="space-y-2 max-h-[520px] overflow-auto">
            {logs.map((l) => (
              <div key={l.id} className="border border-slate-200 rounded-xl p-3 text-sm">
                <div className="flex justify-between gap-2">
                  <span className="font-medium">{l.type}</span>
                  <span className={l.status === 'SUCCESS' ? 'text-green-700' : l.status === 'FAILED' ? 'text-red-700' : 'text-amber-700'}>{l.status}</span>
                </div>
                <div className="text-xs text-slate-500 mt-1">{new Date(l.startedAt).toLocaleString('ar-DZ')}</div>
                {l.summary && <div className="mt-2 text-slate-700">{l.summary}</div>}
                {l.error && <div className="mt-2 text-red-700">{l.error}</div>}
              </div>
            ))}
            {logs.length === 0 && <div className="text-sm text-slate-500">Ù„Ø§ ØªÙˆØ¬Ø¯ Ø³Ø¬Ù„Ø§Øª Ø¨Ø¹Ø¯.</div>}
          </div>
        </div>
      </div>
    </AdminShell>
  );
}

