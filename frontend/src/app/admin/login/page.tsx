'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true); setError('');
    try {
      const res = await api<{ access_token: string; user: any }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      if (!['ADMIN', 'STAFF'].includes(res.user.role)) {
        setError('هذا الحساب لا يملك صلاحية الدخول للوحة الإدارة.');
        return;
      }
      localStorage.setItem('token', res.access_token);
      localStorage.setItem('user', JSON.stringify(res.user));
      router.push('/admin');
    } catch (err: any) {
      setError(err.message || 'فشل تسجيل الدخول');
    } finally { setLoading(false); }
  };

  return (
    <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4">
      <form onSubmit={submit} className="card p-6 w-full max-w-md space-y-4">
        <div>
          <h1 className="text-2xl font-extrabold">دخول الإدارة</h1>
          <p className="text-sm text-slate-600 mt-1">سجّل الدخول بحساب المدير/الموظف.</p>
        </div>
        {error && <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">{error}</div>}
        <div>
          <label className="block text-sm font-medium mb-1">البريد الإلكتروني</label>
          <input className="input" type="email" value={email} onChange={e=>setEmail(e.target.value)} required />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">كلمة المرور</label>
          <input className="input" type="password" value={password} onChange={e=>setPassword(e.target.value)} required />
        </div>
        <button className="btn btn-primary w-full" disabled={loading}>{loading ? 'جارِ الدخول...' : 'دخول'}</button>
        <p className="text-xs text-slate-500">للتطوير المحلي بعد seed: admin@local.test / ChangeMe123! (غيّرها فوراً).</p>
      </form>
    </div>
  );
}
