'use client';

import { useEffect, useState } from 'react';
import { AdminShell } from '@/components/admin-shell';
import { api } from '@/lib/api';
import { Pencil, Plus, Save, Trash2, X } from 'lucide-react';

type Category = { id: string; name: string; slug: string; isActive: boolean; productCount?: number };

const empty = { name: '', slug: '', isActive: true };

export default function AdminCategoriesPage() {
  const [rows, setRows] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [form, setForm] = useState(empty);
  const [creating, setCreating] = useState(false);
  const [editingId, setEditingId] = useState('');
  const [edit, setEdit] = useState(empty);

  const load = async () => {
    setLoading(true); setError('');
    try { setRows(await api<Category[]>('/admin/categories')); }
    catch (e: any) { setError(e.message || 'تعذر تحميل الفئات.'); }
    finally { setLoading(false); }
  };
  useEffect(() => { void load(); }, []);

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true); setError(''); setMessage('');
    try {
      await api('/admin/categories', { method: 'POST', body: JSON.stringify(form) });
      setForm(empty);
      setMessage('تم إنشاء الفئة.');
      await load();
    } catch (e: any) { setError(e.message || 'تعذر إنشاء الفئة.'); }
    finally { setCreating(false); }
  };

  const startEdit = (c: Category) => { setEditingId(c.id); setEdit({ name: c.name, slug: c.slug, isActive: c.isActive }); };
  const saveEdit = async (id: string) => {
    setError(''); setMessage('');
    try {
      await api(`/admin/categories/${id}`, { method: 'PATCH', body: JSON.stringify(edit) });
      setEditingId('');
      setMessage('تم حفظ الفئة.');
      await load();
    } catch (e: any) { setError(e.message || 'تعذر حفظ الفئة.'); }
  };

  const remove = async (c: Category) => {
    if (!window.confirm(`حذف الفئة "${c.name}"؟${c.productCount ? `\nسيتم فك ربط ${c.productCount} منتج منها (لن تُحذف المنتجات).` : ''}`)) return;
    setError(''); setMessage('');
    try {
      await api(`/admin/categories/${c.id}`, { method: 'DELETE' });
      setMessage('تم حذف الفئة.');
      await load();
    } catch (e: any) { setError(e.message || 'تعذر حذف الفئة.'); }
  };

  return (
    <AdminShell>
      <div className="mb-6">
        <h1 className="text-2xl font-extrabold">تصنيفات المنتجات</h1>
        <p className="mt-1 text-sm text-slate-600">أنشئ الفئات ثم عيّنها للمنتجات من صفحة المنتجات. حذف الفئة لا يحذف المنتجات، بل يفك ارتباطها فقط.</p>
      </div>

      {error && <div className="card mb-4 border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div>}
      {message && <div className="card mb-4 border-green-200 bg-green-50 p-4 text-sm text-green-800">{message}</div>}

      <form onSubmit={create} className="card mb-6 p-4 grid md:grid-cols-4 gap-3 items-end">
        <label className="block text-sm md:col-span-2">
          <span className="text-slate-600">اسم الفئة *</span>
          <input className="input mt-1" value={form.name} onChange={(e) => setForm((s) => ({ ...s, name: e.target.value }))} placeholder="مثال: مستلزمات صيفية" required />
        </label>
        <label className="block text-sm">
          <span className="text-slate-600">الرابط (slug) اختياري</span>
          <input className="input mt-1" dir="ltr" value={form.slug} onChange={(e) => setForm((s) => ({ ...s, slug: e.target.value }))} placeholder="summer" />
        </label>
        <button className="btn btn-primary gap-2" disabled={creating}><Plus className="size-4" />{creating ? 'جارٍ الإنشاء...' : 'إضافة فئة'}</button>
      </form>

      <div className="card overflow-auto">
        <table className="min-w-[700px] w-full text-sm">
          <thead className="bg-slate-50 text-slate-600">
            <tr>
              <th className="p-3 text-right">الاسم</th>
              <th className="p-3 text-right">Slug</th>
              <th className="p-3 text-right">المنتجات</th>
              <th className="p-3 text-right">الحالة</th>
              <th className="p-3 text-right">إجراءات</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((c) => {
              const editing = editingId === c.id;
              return (
                <tr key={c.id} className="border-t border-slate-100 align-top">
                  <td className="p-3">
                    {editing ? <input className="input py-1.5" value={edit.name} onChange={(e) => setEdit((s) => ({ ...s, name: e.target.value }))} /> : <span className="font-medium">{c.name}</span>}
                  </td>
                  <td className="p-3">
                    {editing ? <input className="input py-1.5" dir="ltr" value={edit.slug} onChange={(e) => setEdit((s) => ({ ...s, slug: e.target.value }))} /> : <span dir="ltr" className="text-slate-600">{c.slug}</span>}
                  </td>
                  <td className="p-3">{c.productCount ?? 0}</td>
                  <td className="p-3">
                    {editing ? (
                      <label className="flex items-center gap-2"><input type="checkbox" checked={edit.isActive} onChange={(e) => setEdit((s) => ({ ...s, isActive: e.target.checked }))} />{edit.isActive ? 'مفعلة' : 'معطلة'}</label>
                    ) : (
                      <span className={`badge ${c.isActive ? 'bg-green-100 text-green-800' : 'bg-slate-100 text-slate-600'}`}>{c.isActive ? 'مفعلة' : 'معطلة'}</span>
                    )}
                  </td>
                  <td className="p-3">
                    <div className="flex gap-2 flex-wrap">
                      {editing ? (
                        <>
                          <button className="btn btn-primary gap-1 px-3 py-2" onClick={() => void saveEdit(c.id)}><Save className="size-4" /> حفظ</button>
                          <button className="btn btn-outline gap-1 px-3 py-2" onClick={() => setEditingId('')}><X className="size-4" /> إلغاء</button>
                        </>
                      ) : (
                        <>
                          <button className="btn btn-outline gap-1 px-3 py-2" onClick={() => startEdit(c)}><Pencil className="size-4" /> تعديل</button>
                          <button className="btn btn-outline gap-1 px-3 py-2 text-red-700 border-red-200 hover:bg-red-50" onClick={() => void remove(c)}><Trash2 className="size-4" /> حذف</button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
            {!loading && rows.length === 0 && <tr><td className="p-8 text-center text-slate-500" colSpan={5}>لا توجد فئات بعد. أضف الفئات الأساسية (تجميل، ملابس، ديكور، إلكترونيات، صيفية...) ثم صنّف المنتجات.</td></tr>}
            {loading && <tr><td className="p-8 text-center text-slate-500" colSpan={5}>جارٍ التحميل...</td></tr>}
          </tbody>
        </table>
      </div>
    </AdminShell>
  );
}
