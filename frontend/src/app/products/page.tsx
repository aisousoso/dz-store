import { Suspense } from 'react';
import ProductsClient from './products-client';

export default function ProductsPage() {
  return (
    <Suspense fallback={<div className="container-app py-10 text-slate-500">جاري تحميل المنتجات...</div>}>
      <ProductsClient />
    </Suspense>
  );
}
