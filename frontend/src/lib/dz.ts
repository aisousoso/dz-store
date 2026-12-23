export { WILAYAS, getShippingFee, getDeliveryEta, getCommunesByWilaya, getWilayaByName } from './algeria-locations';
export type { Wilaya, DeliveryType } from './algeria-locations';

export const CATEGORIES: { id: string; slug: string; nameAr: string; nameFr: string; icon: string; color: string }[] = [
  { id: 'beauty', slug: 'beauty', nameAr: 'تجميل وعناية', nameFr: 'Beauté & Soins', icon: '✨', color: 'bg-pink-50 text-pink-700 border-pink-200' },
  { id: 'fashion', slug: 'fashion', nameAr: 'ملابس وأزياء', nameFr: 'Mode', icon: '👗', color: 'bg-purple-50 text-purple-700 border-purple-200' },
  { id: 'home', slug: 'home', nameAr: 'ديكور منزلي', nameFr: 'Décoration', icon: '🏠', color: 'bg-amber-50 text-amber-700 border-amber-200' },
  { id: 'electronics', slug: 'electronics', nameAr: 'هواتف وإكسسوارات', nameFr: 'Électronique', icon: '📱', color: 'bg-blue-50 text-blue-700 border-blue-200' },
  { id: 'summer', slug: 'summer', nameAr: 'مستلزمات صيفية', nameFr: 'Été & Loisirs', icon: '🏕️', color: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
];

export function isValidAlgerianPhone(phone: string) {
  return /^(?:\+?213|0)(5|6|7|2|3|4)\d{8}$/.test(phone.replace(/[\s-]/g, ''));
}
