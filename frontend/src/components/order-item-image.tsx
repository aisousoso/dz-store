'use client';
import { useState } from 'react';
import Link from 'next/link';
import { Package } from 'lucide-react';

export function OrderItemImage({
  src,
  alt,
  href,
}: {
  src?: string | null;
  alt: string;
  href?: string;
}) {
  const [failed, setFailed] = useState(false);
  const showImage = !!src && !failed;
  const content = showImage ? (
    <img
      src={src!}
      alt={alt}
      onError={() => setFailed(true)}
      className="size-12 shrink-0 rounded-lg object-cover bg-slate-100 border border-slate-200"
    />
  ) : (
    <div className="size-12 shrink-0 rounded-lg bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-400">
      <Package className="size-5" />
    </div>
  );
  return href ? <Link href={href} className="shrink-0">{content}</Link> : content;
}
