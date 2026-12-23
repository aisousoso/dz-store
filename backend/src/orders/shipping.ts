// Actual Sawa9ly home & delivery-office COD rates (DZD) and delivery ETA per wilaya,
// transcribed from the official shipping table exported at https://sawa9ly.app/shipping.
// Server-authoritative: checkout clients cannot override these fees.
// Wilayas 50, 54, 56 have no price in the table; prior estimates are kept as fallback and office pickup is unavailable.
export type DeliveryType = 'HOME' | 'OFFICE';
export type WilayaShipping = { home: number; office: number | null; eta: string };

export const WILAYA_SHIPPING: Record<string, WilayaShipping> = {
  'أدرار': { home: 1000, office: 600, eta: '3-7 ايام' },
  'الشلف': { home: 600, office: 350, eta: '1-2 ايام' },
  'الأغواط': { home: 750, office: 500, eta: '1-3 ايام' },
  'أم البواقي': { home: 700, office: 400, eta: '1-3 ايام' },
  'باتنة': { home: 650, office: 350, eta: '1-3 ايام' },
  'بجاية': { home: 550, office: 300, eta: '1-3 ايام' },
  'بسكرة': { home: 800, office: 500, eta: '2-4 ايام' },
  'بشار': { home: 1050, office: 700, eta: '3-5 ايام' },
  'البليدة': { home: 250, office: 0, eta: '24 ساعة' },
  'البويرة': { home: 600, office: 400, eta: '1-2 ايام' },
  'تمنراست': { home: 1200, office: 600, eta: '1-3 ايام' },
  'تبسة': { home: 700, office: 450, eta: '1-3 ايام' },
  'تلمسان': { home: 700, office: 400, eta: '1-3 ايام' },
  'تيارت': { home: 700, office: 400, eta: '1-3 ايام' },
  'تيزي وزو': { home: 550, office: 350, eta: '1-2 ايام' },
  'الجزائر': { home: 250, office: 100, eta: '24 ساعة' },
  'الجلفة': { home: 750, office: 500, eta: '1-2 ايام' },
  'جيجل': { home: 600, office: 400, eta: '1-3 ايام' },
  'سطيف': { home: 550, office: 350, eta: '1-3 ايام' },
  'سعيدة': { home: 750, office: 450, eta: '1-3 ايام' },
  'سكيكدة': { home: 650, office: 400, eta: '1-3 ايام' },
  'سيدي بلعباس': { home: 650, office: 400, eta: '1-3 ايام' },
  'عنابة': { home: 550, office: 350, eta: '1-3 ايام' },
  'قالمة': { home: 700, office: 400, eta: '1-3 ايام' },
  'قسنطينة': { home: 550, office: 350, eta: '1-3 ايام' },
  'المدية': { home: 600, office: 400, eta: '1-2 ايام' },
  'مستغانم': { home: 600, office: 400, eta: '1-3 ايام' },
  'المسيلة': { home: 650, office: 400, eta: '2-4 ايام' },
  'معسكر': { home: 650, office: 400, eta: '1-3 ايام' },
  'ورقلة': { home: 800, office: 500, eta: '2-4 ايام' },
  'وهران': { home: 550, office: 300, eta: '1-3 ايام' },
  'البيض': { home: 850, office: 550, eta: '2-4 ايام' },
  'إليزي': { home: 1300, office: 900, eta: '' },
  'برج بوعريريج': { home: 600, office: 400, eta: '1-3 ايام' },
  'بومرداس': { home: 500, office: 350, eta: '1-2 ايام' },
  'الطارف': { home: 700, office: 400, eta: '' },
  'تندوف': { home: 1300, office: 900, eta: '3-7  ايام' },
  'تيسمسيلت': { home: 700, office: 400, eta: '1-3 ايام' },
  'الوادي': { home: 800, office: 500, eta: '2-4 ايام' },
  'خنشلة': { home: 700, office: 450, eta: '1-3 ايام' },
  'سوق أهراس': { home: 800, office: 450, eta: '1-3 ايام' },
  'تيبازة': { home: 500, office: 350, eta: '1-2 ايام' },
  'ميلة': { home: 650, office: 400, eta: '1-3 ايام' },
  'عين الدفلى': { home: 600, office: 400, eta: '1-2 ايام' },
  'النعامة': { home: 900, office: 600, eta: '' },
  'عين تموشنت': { home: 600, office: 450, eta: '' },
  'غرداية': { home: 850, office: 500, eta: '2-4 ايام' },
  'غليزان': { home: 600, office: 450, eta: '1-3 ايام' },
  'تيميمون': { home: 1200, office: 700, eta: '' },
  'برج باجي مختار': { home: 1500, office: null, eta: '' },
  'اولاد جلال': { home: 800, office: 500, eta: '' },
  'بني عباس': { home: 1100, office: 1100, eta: '' },
  'عين صالح': { home: 1200, office: 700, eta: '' },
  'عين قزام': { home: 1600, office: null, eta: '' },
  'تقرت': { home: 850, office: 500, eta: '' },
  'جانت': { home: 1500, office: null, eta: '' },
  'المغير': { home: 900, office: 900, eta: '' },
  'المنيعة': { home: 900, office: 600, eta: '3-7  ايام' },
};

export function getShippingFeeByWilaya(wilaya: string, deliveryType: DeliveryType = 'HOME'): number {
  const rate = WILAYA_SHIPPING[(wilaya || '').trim()];
  if (!rate) return 800;
  return deliveryType === 'OFFICE' ? (rate.office ?? rate.home) : rate.home;
}

export function getDeliveryEtaByWilaya(wilaya: string): string {
  return WILAYA_SHIPPING[(wilaya || '').trim()]?.eta ?? '';
}
