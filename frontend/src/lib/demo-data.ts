export type Product = {
  id: string;
  name: string;
  nameFr?: string;
  slug: string;
  description?: string;
  categoryId: string;
  costPrice: number;
  salePrice: number;
  compareAtPrice?: number;
  stockQuantity: number;
  sku?: string;
  image: string;
  images?: string[];
  featured?: boolean;
  tags?: string[];
  specs?: Record<string, string>;
};

export const DEMO_PRODUCTS: Product[] = [
  { id: 'p1', name: 'سيروم فيتامين C للوجه', nameFr: 'Sérum Vitamine C', slug: 'vitamin-c-serum', categoryId: 'beauty', costPrice: 1200, salePrice: 1890, compareAtPrice: 2400, stockQuantity: 24, image: 'https://images.unsplash.com/photo-1620916566398-39f1143ab7be?w=800&q=80', featured: true, tags: ['الأكثر مبيعاً'], description: 'سيروم خفيف بفيتامين C لنضارة البشرة وتوحيد اللون. مناسب للاستخدام اليومي.', specs: { 'الحجم': '30 مل', 'النوع': 'للوجه', 'الاستخدام': 'صباحاً/مساءً' } },
  { id: 'p2', name: 'كريم ترطيب البشرة', nameFr: 'Crème hydratante', slug: 'moisturizing-cream', categoryId: 'beauty', costPrice: 900, salePrice: 1450, stockQuantity: 40, image: 'https://images.unsplash.com/photo-1611080626919-7cf5a9dbab5b?w=800&q=80', featured: true, description: 'ترطيب عميق يدوم طوال اليوم مع ملمس غير دهني.', specs: { 'الحجم': '50 مل', 'البشرة': 'جميع الأنواع' } },
  { id: 'p3', name: 'ساعة يد رجالية أنيقة', nameFr: 'Montre homme', slug: 'mens-watch-classic', categoryId: 'fashion', costPrice: 2200, salePrice: 3490, compareAtPrice: 4200, stockQuantity: 15, image: 'https://images.unsplash.com/photo-1524592094714-0f0654e20314?w=800&q=80', featured: true, tags: ['جديد'], description: 'ساعة كلاسيكية بتصميم عصري تناسب جميع الإطلالات.', specs: { 'المادة': 'ستانلس ستيل', 'مقاومة الماء': 'نعم' } },
  { id: 'p4', name: 'حقيبة ظهر عملية', nameFr: 'Sac à dos', slug: 'daily-backpack', categoryId: 'fashion', costPrice: 1800, salePrice: 2890, stockQuantity: 18, image: 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=800&q=80', description: 'حقيبة ظهر خفيفة ومتينة للاستخدام اليومي والسفر.', specs: { 'السعة': '20L', 'المادة': 'قماش مقاوم' } },
  { id: 'p5', name: 'مصباح طاولة ديكور خشبي', nameFr: 'Lampe de table', slug: 'wood-table-lamp', categoryId: 'home', costPrice: 1600, salePrice: 2590, stockQuantity: 12, image: 'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=800&q=80', featured: true, description: 'لمسة دافئة وعصرية لغرفة النوم أو المكتب.', specs: { 'المادة': 'خشب + قماش', 'الطاقة': 'E27' } },
  { id: 'p6', name: 'طقم وسائد ديكور (2 قطع)', nameFr: 'Coussins déco', slug: 'decor-pillows-2pcs', categoryId: 'home', costPrice: 1100, salePrice: 1790, stockQuantity: 30, image: 'https://images.unsplash.com/photo-1584100936595-c0654b55a2e2?w=800&q=80', description: 'وسائد مريحة بتصميم بسيط يضيف أناقة للصالون.', specs: { 'العدد': '2', 'المقاس': '45x45 سم' } },
  { id: 'p7', name: 'سماعات لاسلكية بلوتوث', nameFr: 'Écouteurs Bluetooth', slug: 'wireless-earbuds', categoryId: 'electronics', costPrice: 2400, salePrice: 3890, compareAtPrice: 4500, stockQuantity: 22, image: 'https://images.unsplash.com/photo-1590658268037-6bf12165a8df?w=800&q=80', featured: true, tags: ['عرض'], description: 'صوت نقي، بطارية طويلة، ومناسبة للمكالمات والرياضة.', specs: { 'البطارية': '24 ساعة', 'الاتصال': 'Bluetooth 5.3' } },
  { id: 'p8', name: 'شاحن سريع 25W', nameFr: 'Chargeur rapide 25W', slug: 'fast-charger-25w', categoryId: 'electronics', costPrice: 700, salePrice: 1290, stockQuantity: 50, image: 'https://images.unsplash.com/photo-1583863788434-e58a36330cf0?w=800&q=80', description: 'شحن سريع وآمن مع حماية من الحرارة والجهد.', specs: { 'القدرة': '25W', 'المنفذ': 'USB-C' } },
  { id: 'p9', name: 'خيمة تخييم 4 أشخاص', nameFr: 'Tente camping 4 places', slug: 'camping-tent-4p', categoryId: 'summer', costPrice: 6500, salePrice: 9490, compareAtPrice: 11000, stockQuantity: 8, image: 'https://images.unsplash.com/photo-1504280390367-361c6d9f38f4?w=800&q=80', featured: true, description: 'خيمة عملية وسهلة التركيب للرحلات والتخييم.', specs: { 'السعة': '4 أشخاص', 'مقاومة الماء': 'نعم' } },
  { id: 'p10', name: 'كرسي رحلات قابل للطي', nameFr: 'Chaise de camping', slug: 'folding-camp-chair', categoryId: 'summer', costPrice: 1900, salePrice: 2990, stockQuantity: 20, image: 'https://images.unsplash.com/photo-1523987355523-c7b5b0dd90a7?w=800&q=80', description: 'خفيف وقابل للطي، مثالي للبحر والرحلات.', specs: { 'الحمولة': '120 كغ', 'الوزن': 'خفيف' } },
  { id: 'p11', name: 'نظارات شمسية UV400', nameFr: 'Lunettes de soleil', slug: 'uv400-sunglasses', categoryId: 'summer', costPrice: 800, salePrice: 1490, stockQuantity: 35, image: 'https://images.unsplash.com/photo-1572635196237-14b3f281503f?w=800&q=80', description: 'حماية UV400 مع تصميم عصري يناسب الجميع.', specs: { 'الحماية': 'UV400', 'النوع': 'Unisexe' } },
  { id: 'p12', name: 'حامل هاتف للسيارة مغناطيسي', nameFr: 'Support téléphone voiture', slug: 'magnetic-car-phone-holder', categoryId: 'electronics', costPrice: 450, salePrice: 890, stockQuantity: 60, image: 'https://images.unsplash.com/photo-1615526675159-e248c3021d3f?w=800&q=80', description: 'تثبيت قوي ومريح للهاتف أثناء القيادة.', specs: { 'التثبيت': 'مغناطيسي', 'التوافق': 'كل الهواتف' } },
];

export function getProductBySlug(slug: string) {
  return DEMO_PRODUCTS.find((p) => p.slug === slug) || null;
}
export function getProductsByCategory(categoryId: string) {
  return DEMO_PRODUCTS.filter((p) => p.categoryId === categoryId);
}
export function getFeaturedProducts() {
  return DEMO_PRODUCTS.filter((p) => p.featured).slice(0, 8);
}
export function searchProducts(q: string) {
  const s = q.trim().toLowerCase();
  if (!s) return DEMO_PRODUCTS;
  return DEMO_PRODUCTS.filter((p) => [p.name, p.nameFr, p.description, p.slug, ...(p.tags||[])].join(' ').toLowerCase().includes(s));
}
