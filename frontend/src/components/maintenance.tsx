export function MaintenancePage() {
  return (
    <main className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
      <div className="max-w-lg w-full bg-white border border-slate-200 rounded-2xl shadow-sm p-8 text-center">
        <div className="text-4xl mb-4">🚧</div>
        <h1 className="text-2xl font-extrabold text-slate-900 mb-3">الموقع متوقف مؤقتاً</h1>
        <p className="text-slate-600 leading-7">
          المتجر قيد الصيانة حالياً. سنعود للعمل قريباً.
          <br />
          شكراً لتفهمكم.
        </p>
      </div>
    </main>
  );
}
