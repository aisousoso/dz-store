import { describe, expect, it } from 'vitest';
import { WILAYA_SHIPPING, getDeliveryEtaByWilaya, getShippingFeeByWilaya } from './shipping.js';

describe('actual Sawa9ly shipping rates', () => {
  it('covers all 58 wilayas', () => {
    expect(Object.keys(WILAYA_SHIPPING)).toHaveLength(58);
  });

  it('uses the real home and office rates from the shipping table', () => {
    expect(getShippingFeeByWilaya('الجزائر', 'HOME')).toBe(250);
    expect(getShippingFeeByWilaya('الجزائر', 'OFFICE')).toBe(100);
    expect(getShippingFeeByWilaya('البليدة', 'HOME')).toBe(250);
    expect(getShippingFeeByWilaya('البليدة', 'OFFICE')).toBe(0);
    expect(getShippingFeeByWilaya('أدرار', 'HOME')).toBe(1000);
    expect(getShippingFeeByWilaya('أدرار', 'OFFICE')).toBe(600);
    expect(getDeliveryEtaByWilaya('الجزائر')).toBe('24 ساعة');
  });

  it('falls back safely for wilayas unpriced in the source table', () => {
    expect(WILAYA_SHIPPING['برج باجي مختار'].office).toBeNull();
    expect(getShippingFeeByWilaya('برج باجي مختار', 'OFFICE')).toBe(
      getShippingFeeByWilaya('برج باجي مختار', 'HOME'),
    );
  });
});
