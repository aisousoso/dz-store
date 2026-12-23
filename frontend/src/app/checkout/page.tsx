'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useCart } from '@/store/cart';
import { api, formatDzd } from '@/lib/api';
import { WILAYAS, getCommunesByWilaya, getShippingFee } from '@/lib/dz';

function isValidAlgerianPhone(phone: string) {
  return /^(?:\+?213|0)(5|6|7|2|3|4)\d{8}$/.test(phone.replace(/[\s-]/g, ''));
}

export default function CheckoutPage() {
  const router = useRouter();
  const { items, total, clear } = useCart();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [form, setForm] = useState({
    customerName: '', customerPhone: '', customerPhone2: '', wilaya: '', commune: '', address: '', notes: '',
  });

  const set = (k: string, v: string) => setForm((s) => ({ ...s, [k]: v }));
  const communes = form.wilaya ? getCommunesByWilaya(form.wilaya) : [];
  const shippingFee = form.wilaya ? getShippingFee(form.wilaya) : 0;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (items.length === 0) return setError('السلة فارغة.');
    if (!form.customerName.trim() || !form.wilaya || !form.commune.trim() || !form.address.trim()) return setError('يرجى ملء جميع الحقول المطلوبة.');
    if (!isValidAlgerianPhone(form.customerPhone)) return setError('رقم الهاتف غير صالح. أدخل رقمًا جزائريًا صحيحًا.');
    if (form.customerPhone2 && !isValidAlgerianPhone(form.customerPhone2)) return setError('رقم الهاتف الإضافي غير صالح.');

    setLoading(true);
    try {
      const idempotencyKey = 'chk-' + Date.now() + '-' + Math.random().toString(36).slice(2, 10);
      const payload = {
        ...form,
        shippingFee,
        idempotencyKey,
        items: items.map((i) => ({ productId: i.productId, quantity: i.quantity })),
      };
      const res = await api<{ order: any; deduped: boolean }>('/orders', { method: 'POST', body: JSON.stringify(payload) });
      clear();
      router.push('/order/success?orderNumber=' + encodeURIComponent(res.order.orderNumber) + '&phone=' + encodeURIComponent(form.customerPhone));
    } catch (err: any) {
      setError(err.message || 'تعذر إرسال الطلب');
    } finally {
      setLoading(false);
    }
  };

  if (items.length === 0) {
    return <div className="container-app py-10"><div className="card p-8 text-center">السلة فارغة. <a href="/products" className="text-teal-700 font-semibold">تصفح المنتجات</a></div></div>;
  }

  return (
    <div className="container-app py-10 grid lg:grid-cols-3 gap-6">
      <form onSubmit={submit} className="lg:col-span-2 card p-6 space-y-4">
        <h1 className="text-2xl font-extrabold">إتمام الطلب</h1>
        <p className="text-sm text-slate-600">الدفع عند الاستلام. سيتم مراجعة طلبك من الإدارة قبل إرساله للمورد.</p>
        {error && <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">{error}</div>}
        <div className="grid md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium mb-1">الاسم الكامل *</label>
            <input className="input" value={form.customerName} onChange={(e)=>set('customerName', e.target.value)} required />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">رقم الهاتف *</label>
            <input className="input" placeholder="0555XXXXXX" value={form.customerPhone} onChange={(e)=>set('customerPhone', e.target.value)} required />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">هاتف إضافي (اختياري)</label>
            <input className="input" value={form.customerPhone2} onChange={(e)=>set('customerPhone2', e.target.value)} />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">الولاية *</label>
            <select className="input" value={form.wilaya} onChange={(e)=>setForm((s) => ({ ...s, wilaya: e.target.value, commune: '' }))} required>
              <option value="">اختر الولاية</option>
              {WILAYAS.map((w) => <option key={w.code} value={w.name}>{w.code} - {w.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">البلدية *</label>
            <select className="input" value={form.commune} onChange={(e)=>set('commune', e.target.value)} disabled={!form.wilaya} required>
              <option value="">{form.wilaya ? 'اختر البلدية' : 'اختر الولاية أولاً'}</option>
              {communes.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div className="md:col-span-2">
            <label className="block text-sm font-medium mb-1">العنوان الكامل *</label>
            <input className="input" value={form.address} onChange={(e)=>set('address', e.target.value)} required />
          </div>
          <div className="md:col-span-2">
            <label className="block text-sm font-medium mb-1">ملاحظات (اختياري)</label>
            <textarea className="input min-h-24" value={form.notes} onChange={(e)=>set('notes', e.target.value)} />
          </div>
        </div>
        <button className="btn btn-primary w-full md:w-auto" disabled={loading}>{loading ? 'جارِ إرسال الطلب...' : 'تأكيد الطلب'}</button>
      </form>
      <div className="card p-5 h-fit">
        <div className="font-bold text-lg mb-4">ملخص الطلب</div>
        <div className="space-y-3 mb-4">
          {items.map((i) => (
            <div key={i.productId} className="flex justify-between gap-3 text-sm">
              <span className="text-slate-700">{i.name} × {i.quantity}</span>
              <span className="font-medium">{formatDzd(i.price * i.quantity)}</span>
            </div>
          ))}
        </div>
        <div className="border-t border-slate-200 pt-3 space-y-2 text-sm">
          <div className="flex justify-between"><span className="text-slate-600">المواد</span><span>{formatDzd(total())}</span></div>
          <div className="flex justify-between"><span className="text-slate-600">التوصيل {form.wilaya ? `(${form.wilaya})` : ''}</span><span>{formatDzd(shippingFee)}</span></div>
        </div>
        <div className="border-t border-slate-200 mt-2 pt-3 flex justify-between font-extrabold">
          <span>الإجمالي مع التوصيل</span>
          <span className="text-teal-800">{formatDzd(total() + shippingFee)}</span>
        </div>
      </div>
    </div>
  );
}




