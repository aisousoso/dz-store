'use client';
import { useState } from 'react';
import { api, formatDzd } from '@/lib/api';

export default function TrackOrderPage() {
  const [orderNumber, setOrderNumber] = useState('');
  const [phone, setPhone] = useState('');
  const [result, setResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true); setError(''); setResult(null);
    try {
      const url = '/orders/track?orderNumber=' + encodeURIComponent(orderNumber) + '&phone=' + encodeURIComponent(phone);
      const data = await api(url);
      if (!data) setError('لم يتم العثور على الطلب. تأكد من رقم الطلب ورقم الهاتف.');
      setResult(data);
    } catch (err: any) {
      setError(err.message || 'تعذر تتبع الطلب');
    } finally { setLoading(false); }
  };

  return (
    <div className="container-app py-10 max-w-3xl">
      <h1 className="text-3xl font-extrabold mb-2">تتبع الطلب</h1>
      <p className="text-slate-600 mb-6">أدخل رقم الطلب ورقم الهاتف المستخدم عند الشراء.</p>
      <form onSubmit={submit} className="card p-5 grid md:grid-cols-3 gap-3 mb-6">
        <input className="input" placeholder="رقم الطلب (ORD-...)" value={orderNumber} onChange={e=>setOrderNumber(e.target.value)} required />
        <input className="input" placeholder="رقم الهاتف" value={phone} onChange={e=>setPhone(e.target.value)} required />
        <button className="btn btn-primary" disabled={loading}>{loading ? 'جارِ البحث...' : 'تتبع'}</button>
      </form>
      {error && <div className="card p-4 border-red-200 bg-red-50 text-red-700 text-sm mb-4">{error}</div>}
      {result && (
        <div className="card p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div>
              <div className="font-bold text-lg">{result.orderNumber}</div>
              <div className="text-sm text-slate-500">{new Date(result.createdAt).toLocaleString('ar-DZ')}</div>
            </div>
            <span className="badge bg-teal-100 text-teal-800">{result.status}</span>
          </div>
          <div className="text-sm text-slate-700 mb-4">الإجمالي: <span className="font-bold">{formatDzd(result.total)}</span></div>
          <div className="space-y-2">
            {result.items?.map((it: any) => (
              <div key={it.id} className="flex justify-between text-sm border-b border-slate-100 pb-2">
                <span>{it.productName} × {it.quantity}</span>
                <span>{formatDzd(it.lineTotal)}</span>
              </div>
            ))}
          </div>
          {result.statusHistory?.length > 0 && (
            <div className="mt-5">
              <div className="font-bold mb-2">سجل الحالة</div>
              <div className="space-y-2 text-sm">
                {result.statusHistory.map((h: any) => (
                  <div key={h.id} className="flex gap-3 text-slate-600">
                    <span className="text-slate-400 min-w-36">{new Date(h.createdAt).toLocaleString('ar-DZ')}</span>
                    <span className="font-medium text-slate-800">{h.toStatus}</span>
                    {h.note && <span>- {h.note}</span>}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
