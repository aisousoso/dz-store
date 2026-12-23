'use client';
import { useEffect, useState } from 'react';
import { AdminShell } from '@/components/admin-shell';
import { api, formatDzd } from '@/lib/api';
import { OrderItemImage } from '@/components/order-item-image';

const STATUSES = ['PENDING_REVIEW','APPROVED','REJECTED','SENT_TO_SUPPLIER','SUPPLIER_CONFIRMED','SHIPPED','DELIVERED','CANCELLED','FAILED'];

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<any[]>([]);
  const [selected, setSelected] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState('');

  const load = async () => {
    setLoading(true);
    try { const r = await api<any>('/admin/orders'); setOrders(r.items || []); }
    catch (e: any) { setError(e.message); }
    finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);

  const open = async (id: string) => {
    setSelected(await api('/admin/orders/' + id));
  };

  const setStatus = async (status: string) => {
    if (!selected) return;
    setBusy(status);
    try {
      await api('/admin/orders/' + selected.id + '/status', { method: 'PATCH', body: JSON.stringify({ status, note }) });
      setNote('');
      await open(selected.id);
      await load();
    } catch (e: any) { alert(e.message); }
    finally { setBusy(''); }
  };

  const dispatchToSupplier = async () => {
    if (!selected) return;
    if (!confirm('تأكيد إرسال هذا الطلب للمورد؟ يتم هذا فقط عبر API الرسمية وبعد موافقة الإدارة.')) return;
    setBusy('dispatch');
    try {
      await api('/admin/sync/dispatch-order', { method: 'POST', body: JSON.stringify({ orderId: selected.id }) });
      await open(selected.id); await load();
    } catch (e: any) { alert(e.message); }
    finally { setBusy(''); }
  };

  return (
    <AdminShell>
      <div className="flex items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-extrabold">الطلبات</h1>
          <p className="text-sm text-slate-600">مراجعة، اعتماد، ثم إرسال للمورد (API رسمية فقط).</p>
        </div>
        <button className="btn btn-outline" onClick={load}>تحديث</button>
      </div>
      {error && <div className="card p-4 mb-4 bg-red-50 border-red-200 text-red-700 text-sm">{error}</div>}
      <div className="grid xl:grid-cols-2 gap-4">
        <div className="card overflow-hidden">
          <div className="p-4 border-b border-slate-200 font-bold">قائمة الطلبات</div>
          {loading ? <div className="p-4 text-slate-500">جارِ التحميل...</div> : (
            <div className="overflow-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 text-slate-600">
                  <tr>
                    <th className="text-right p-3">الرقم</th>
                    <th className="text-right p-3">الزبون</th>
                    <th className="text-right p-3">الإجمالي</th>
                    <th className="text-right p-3">الحالة</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map((o) => (
                    <tr key={o.id} className="border-t border-slate-100 hover:bg-slate-50 cursor-pointer" onClick={() => open(o.id)}>
                      <td className="p-3 font-medium">{o.orderNumber}</td>
                      <td className="p-3"><div>{o.customerName}</div><div className="text-xs text-slate-500">{o.customerPhone}</div></td>
                      <td className="p-3">{formatDzd(o.total)}</td>
                      <td className="p-3"><span className="badge bg-slate-100 text-slate-700">{o.status}</span></td>
                    </tr>
                  ))}
                  {orders.length === 0 && <tr><td className="p-4 text-slate-500" colSpan={4}>لا توجد طلبات بعد.</td></tr>}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="card p-4">
          <div className="font-bold mb-3">تفاصيل الطلب</div>
          {!selected ? <div className="text-slate-500 text-sm">اختر طلباً من القائمة.</div> : (
            <div className="space-y-4 text-sm">
              <div className="flex flex-wrap justify-between gap-2">
                <div>
                  <div className="font-bold text-base">{selected.orderNumber}</div>
                  <div className="text-slate-500">{new Date(selected.createdAt).toLocaleString('ar-DZ')}</div>
                </div>
                <div className="text-left">
                  <div className="badge bg-teal-100 text-teal-800">{selected.status}</div>
                  <div className="text-xs text-slate-500 mt-1">إرسال للمورد: {selected.supplierDispatchStatus}</div>
                </div>
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                <div className="bg-slate-50 rounded-xl p-3"><div className="text-slate-500 text-xs mb-1">الزبون</div><div className="font-medium">{selected.customerName}</div><div>{selected.customerPhone}</div>{selected.customerPhone2 && <div>{selected.customerPhone2}</div>}</div>
                <div className="bg-slate-50 rounded-xl p-3"><div className="text-slate-500 text-xs mb-1">العنوان</div><div>{selected.wilaya} - {selected.commune}</div><div>{selected.address}</div><div className="text-xs text-teal-700 mt-1">{selected.deliveryType === 'OFFICE' ? 'استلام من مكتب التوصيل' : 'توصيل للمنزل'}</div></div>
              </div>
              <div>
                <div className="font-medium mb-2">المنتجات</div>
                <div className="space-y-2">
                  {selected.items?.map((it: any) => (
                    <div key={it.id} className="flex items-center gap-3 border-b border-slate-100 pb-2">
                      <OrderItemImage
                        src={it.imageUrl}
                        alt={it.productName}
                        href={it.product?.slug ? '/products/' + it.product.slug : undefined}
                      />
                      <div className="flex-1 min-w-0">
                        <div className="truncate font-medium">{it.productName}</div>
                        <div className="text-xs text-slate-500">الكمية: {it.quantity} · {formatDzd(it.unitSalePrice)} للقطعة</div>
                      </div>
                      <span className="shrink-0 font-medium">{formatDzd(it.lineTotal)}</span>
                    </div>
                  ))}
                </div>
                <div className="flex justify-between font-bold mt-3"><span>الإجمالي</span><span>{formatDzd(selected.total)}</span></div>
              </div>

              <div className="border-t border-slate-200 pt-4 space-y-3">
                <div className="font-medium">إجراء إداري</div>
                <textarea className="input min-h-20" placeholder="ملاحظة (اختياري)" value={note} onChange={e=>setNote(e.target.value)} />
                <div className="flex flex-wrap gap-2">
                  <button className="btn btn-primary" disabled={!!busy} onClick={()=>setStatus('APPROVED')}>موافقة</button>
                  <button className="btn btn-outline" disabled={!!busy} onClick={()=>setStatus('REJECTED')}>رفض</button>
                  <button className="btn btn-outline" disabled={!!busy} onClick={()=>setStatus('CANCELLED')}>إلغاء</button>
                  <button className="btn btn-outline" disabled={!!busy || selected.status !== 'APPROVED'} onClick={dispatchToSupplier}>
                    {busy === 'dispatch' ? 'جارِ الإرسال...' : 'إرسال للمورد (بعد الموافقة)'}
                  </button>
                </div>
                <p className="text-xs text-slate-500">زر الإرسال للمورد يعمل فقط عندما الحالة APPROVED ويتطلب تكامل API رسمي مفعل. لا يوجد إرسال تلقائي بدون موافقة.</p>
                {selected.lastDispatchError && <div className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg p-2">آخر خطأ إرسال: {selected.lastDispatchError}</div>}
              </div>

              <div className="border-t border-slate-200 pt-4">
                <div className="font-medium mb-2">سجل الحالات</div>
                <div className="space-y-2 max-h-48 overflow-auto">
                  {(selected.statusHistory || []).map((h: any) => (
                    <div key={h.id} className="text-xs text-slate-600 border-b border-slate-100 pb-2">
                      <span className="text-slate-400">{new Date(h.createdAt).toLocaleString('ar-DZ')}</span> — <span className="font-medium text-slate-800">{h.toStatus}</span>
                      {h.note && <div className="mt-1">{h.note}</div>}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </AdminShell>
  );
}

