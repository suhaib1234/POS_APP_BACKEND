import { Types } from 'mongoose';
import { roundMoney } from './money.util';
import { calculatePromotionDiscount, PromoInput } from './promo.util';

export interface PricingLine {
  itemNumber: number;
  name: string;
  nameHi: string;
  price: number;
  category: string;
  emoji: string;
  isVeg: boolean;
  qty: number;
}

export interface PricingResult {
  lines: PricingLine[];
  subtotal: number;
  serviceCharge: number;
  tax: number;
  discountAmount: number;
  total: number;
  promotionId?: Types.ObjectId;
  promotionCode?: string;
}

export async function buildOrderPricing(input: {
  restaurant: {
    settings?: { gstRate?: number; serviceCharge?: number };
    taxRate: number;
  };
  menuItems: Array<{
    itemNumber: number;
    name: string;
    nameHi?: string;
    price: number;
    category: string;
    emoji: string;
    isVeg: boolean;
  }>;
  cartInput: Array<{ itemId: number; qty: number }>;
  promotion?: PromoInput & { _id: unknown; code: string } | null;
}): Promise<PricingResult> {
  const menuMap = new Map(
    input.menuItems.map((item) => [item.itemNumber, item]),
  );

  const lines: PricingLine[] = input.cartInput.map((line) => {
    const item = menuMap.get(line.itemId);
    if (!item) {
      throw new Error(`Invalid menu item: ${line.itemId}`);
    }
    return {
      itemNumber: item.itemNumber,
      name: item.name,
      nameHi: item.nameHi ?? '',
      price: item.price,
      category: item.category,
      emoji: item.emoji,
      isVeg: item.isVeg,
      qty: line.qty,
    };
  });

  const subtotal = roundMoney(
    lines.reduce((sum, line) => sum + line.price * line.qty, 0),
  );

  let promotionId: Types.ObjectId | undefined;
  let promotionCode: string | undefined;
  let discountAmount = 0;

  if (input.promotion) {
    discountAmount = calculatePromotionDiscount(
      input.promotion,
      subtotal,
      lines.map((line) => ({ price: line.price, qty: line.qty })),
    );
    promotionId = new Types.ObjectId(String(input.promotion._id));
    promotionCode = input.promotion.code;
  }

  const taxRate =
    (input.restaurant.settings?.gstRate ?? input.restaurant.taxRate * 100) /
      100 || input.restaurant.taxRate;
  const serviceChargeRate =
    (input.restaurant.settings?.serviceCharge ?? 0) / 100;
  const discountedSubtotal = roundMoney(subtotal - discountAmount);
  const serviceCharge = roundMoney(discountedSubtotal * serviceChargeRate);
  const taxableBase = roundMoney(discountedSubtotal + serviceCharge);
  const tax = roundMoney(taxableBase * taxRate);
  const total = roundMoney(taxableBase + tax);

  return {
    lines,
    subtotal,
    serviceCharge,
    tax,
    discountAmount,
    total,
    promotionId,
    promotionCode,
  };
}
