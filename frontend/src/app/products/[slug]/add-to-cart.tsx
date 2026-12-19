'use client';
import { useState } from 'react';
import { useCart } from '@/store/cart';
import { Check } from 'lucide-react';

export function AddToCartButton({ product }: { product: any }) {
  const add = useCart((s) => s.add);
  const [added, setAdded] = useState(false);
  return (
    <button
      className="btn btn-primary gap-2 min-w-44"
      disabled={product.stockQuantity <= 0}
      onClick={() => {
        add({
          productId: product.id,
          name: product.name,
          slug: product.slug,
          price: Number(product.salePrice),
          image: product.images?.[0]?.url,
          stockQuantity: product.stockQuantity,
        });
        setAdded(true);
        setTimeout(() => setAdded(false), 1500);
      }}
    >
      {added ? <><Check className="size-4" /> تمت الإضافة</> : 'أضف إلى السلة'}
    </button>
  );
}
