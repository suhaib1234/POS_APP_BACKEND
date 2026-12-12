import { roundMoney } from './money.util';

export type PromoType = 'percent' | 'fixed' | 'bxgy';

export interface PromoCartLine {
  price: number;
  qty: number;
}

export interface PromoInput {
  type: PromoType;
  value: number;
  buyQty?: number;
  getQty?: number;
  minOrder?: number;
  maxDiscount?: number;
  isActive: boolean;
}

export function calculatePromotionDiscount(
  promo: PromoInput,
  subtotal: number,
  cart: PromoCartLine[],
): number {
  if (!promo.isActive) return 0;
  if (promo.minOrder && subtotal < promo.minOrder) return 0;

  if (promo.type === 'fixed') {
    return roundMoney(Math.min(promo.value, subtotal));
  }

  if (promo.type === 'percent') {
    const discount = subtotal * (promo.value / 100);
    const capped = promo.maxDiscount
      ? Math.min(discount, promo.maxDiscount)
      : discount;
    return roundMoney(capped);
  }

  if (promo.type === 'bxgy' && promo.buyQty && promo.getQty) {
    const sorted = [...cart].sort((a, b) => a.price - b.price);
    const totalQty = cart.reduce((sum, line) => sum + line.qty, 0);
    const groupSize = promo.buyQty + promo.getQty;
    const freeItems =
      Math.floor(totalQty / groupSize) * promo.getQty;

    let freeValue = 0;
    let remaining = freeItems;

    for (const line of sorted) {
      if (remaining <= 0) break;
      const take = Math.min(line.qty, remaining);
      freeValue += take * line.price;
      remaining -= take;
    }

    return roundMoney(freeValue);
  }

  return 0;
}
