import { OrderLineItem } from '../../orders/schemas/order.schema';
import { roundMoney } from '../utils/money.util';

export interface OrderResponse {
  id: string;
  invoiceNo: number;
  tableNo: string;
  customerName: string;
  customerPhone: string;
  cartCode?: string;
  cart: Array<{
    item: {
      id: number;
      name: string;
      nameHi: string;
      price: number;
      category: string;
      emoji: string;
      isVeg: boolean;
    };
    qty: number;
  }>;
  subtotal: number;
  serviceCharge?: number;
  tax: number;
  discountAmount: number;
  total: number;
  status: string;
  paymentStatus: string;
  paidAmount: number;
  amountDue: number;
  isPaid: boolean;
  paymentMethod?: string;
  promotionId?: string;
  promotionCode?: string;
  minutesAgo: number;
  createdAt: string;
  completedAt?: string;
  completedDate?: string;
  staffId: number;
  staffName: string;
}

export function mapOrderToResponse(order: {
  orderCode: string;
  invoiceNo: number;
  tableNo: string;
  customerName: string;
  customerPhone: string;
  cart: OrderLineItem[];
  subtotal: number;
  serviceCharge?: number;
  tax: number;
  discountAmount: number;
  total: number;
  status: string;
  paymentStatus?: string;
  paidAmount?: number;
  isPaid: boolean;
  paymentMethod?: string;
  cartCode?: string;
  promotionId?: unknown;
  promotionCode?: string;
  staffNumber: number;
  staffName: string;
  createdAt?: Date;
  completedAt?: Date;
}): OrderResponse {
  const createdAt = order.createdAt ?? new Date();
  const minutesAgo = Math.max(
    0,
    Math.floor((Date.now() - createdAt.getTime()) / 60000),
  );

  const paidAmount = roundMoney(
    order.paidAmount ?? (order.isPaid ? order.total : 0),
  );
  const amountDue = roundMoney(Math.max(0, order.total - paidAmount));
  const paymentStatus =
    order.paymentStatus ??
    (amountDue <= 0 ? 'paid' : paidAmount > 0 ? 'partial' : 'unpaid');

  return {
    id: order.orderCode,
    invoiceNo: order.invoiceNo,
    tableNo: order.tableNo,
    customerName: order.customerName,
    customerPhone: order.customerPhone,
    cart: order.cart.map((line) => ({
      item: {
        id: line.itemNumber,
        name: line.name,
        nameHi: line.nameHi,
        price: line.price,
        category: line.category,
        emoji: line.emoji,
        isVeg: line.isVeg,
      },
      qty: line.qty,
    })),
    subtotal: order.subtotal,
    serviceCharge: order.serviceCharge ?? 0,
    tax: order.tax,
    discountAmount: order.discountAmount,
    total: order.total,
    status: order.status,
    paymentStatus,
    paidAmount,
    amountDue,
    isPaid: order.isPaid || amountDue <= 0,
    paymentMethod: order.paymentMethod,
    cartCode: order.cartCode,
    promotionId: order.promotionId ? String(order.promotionId) : undefined,
    promotionCode: order.promotionCode,
    minutesAgo,
    createdAt: createdAt.toISOString(),
    completedAt: order.completedAt
      ? order.completedAt.toLocaleTimeString('en-IN', {
          hour: '2-digit',
          minute: '2-digit',
          timeZone: 'Asia/Kolkata',
        })
      : undefined,
    completedDate: order.completedAt
      ? order.completedAt.toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' })
      : undefined,
    staffId: order.staffNumber,
    staffName: order.staffName,
  };
}

export function mapMenuItemToResponse(item: {
  itemNumber: number;
  name: string;
  nameHi?: string;
  price: number;
  category: string;
  subcategory?: string;
  emoji: string;
  isVeg: boolean;
  isAvailable?: boolean;
}) {
  return {
    id: item.itemNumber,
    name: item.name,
    nameHi: item.nameHi ?? '',
    price: item.price,
    category: item.category,
    subcategory: item.subcategory ?? '',
    emoji: item.emoji,
    isVeg: item.isVeg,
    isAvailable: item.isAvailable ?? true,
  };
}

export function mapMenuCategoryToResponse(cat: {
  categoryNumber: number;
  name: string;
  isAvailable: boolean;
  sortOrder: number;
}) {
  return {
    id: cat.categoryNumber,
    name: cat.name,
    isAvailable: cat.isAvailable,
    sortOrder: cat.sortOrder,
  };
}

export function mapMenuSubcategoryToResponse(sub: {
  subcategoryNumber: number;
  categoryNumber: number;
  categoryName: string;
  name: string;
  isAvailable: boolean;
  sortOrder: number;
}) {
  return {
    id: sub.subcategoryNumber,
    categoryId: sub.categoryNumber,
    categoryName: sub.categoryName,
    name: sub.name,
    isAvailable: sub.isAvailable,
    sortOrder: sub.sortOrder,
  };
}

export function mapPromotionToResponse(promo: {
  _id?: unknown;
  id?: unknown;
  name: string;
  code: string;
  type: string;
  value: number;
  buyQty?: number;
  getQty?: number;
  minOrder?: number;
  maxDiscount?: number;
  expiresAt: Date | string;
  isActive: boolean;
  usageCount: number;
  totalSaved: number;
}) {
  return {
    id: String(promo._id ?? promo.id),
    name: promo.name,
    code: promo.code,
    type: promo.type,
    value: promo.value,
    buyQty: promo.buyQty,
    getQty: promo.getQty,
    minOrder: promo.minOrder,
    maxDiscount: promo.maxDiscount,
    expiresAt:
      promo.expiresAt instanceof Date
        ? promo.expiresAt.toISOString().slice(0, 10)
        : String(promo.expiresAt).slice(0, 10),
    isActive: promo.isActive,
    usageCount: promo.usageCount,
    totalSaved: promo.totalSaved,
  };
}

export function mapFloorTableToResponse(table: {
  _id?: unknown;
  id?: unknown;
  number: number;
  seats: number;
  shape: string;
  status: string;
  section: string;
  x: number;
  y: number;
  width: number;
  height: number;
  guestName: string;
  orderId: string;
}) {
  return {
    id: String(table._id ?? table.id),
    number: table.number,
    seats: table.seats,
    shape: table.shape,
    status: table.status,
    section: table.section,
    x: table.x,
    y: table.y,
    width: table.width,
    height: table.height,
    guestName: table.guestName,
    orderId: table.orderId,
  };
}

export function mapInventoryToResponse(item: {
  itemNumber: number;
  name: string;
  category: string;
  unit: string;
  currentStock: number;
  minStock: number;
  costPrice: number;
  supplier: string;
  lastUpdated: string;
}) {
  return {
    id: item.itemNumber,
    name: item.name,
    category: item.category,
    unit: item.unit,
    currentStock: item.currentStock,
    minStock: item.minStock,
    costPrice: item.costPrice,
    supplier: item.supplier,
    lastUpdated: item.lastUpdated,
  };
}

export function mapPrinterToResponse(printer: {
  _id?: unknown;
  id?: unknown;
  name: string;
  ip: string;
  type: string;
  paperSize: string;
  isDefault: boolean;
  isConnected: boolean;
}) {
  return {
    id: String(printer._id ?? printer.id),
    name: printer.name,
    ip: printer.ip,
    type: printer.type,
    paperSize: printer.paperSize,
    isDefault: printer.isDefault,
    isConnected: printer.isConnected,
  };
}

export function mapStaffToResponse(staff: {
  staffNumber: number;
  name: string;
  role: string;
  emoji: string;
  clockedIn: boolean;
  phone: string;
  email: string;
  joinDate: string;
}) {
  return {
    id: staff.staffNumber,
    name: staff.name,
    role: staff.role,
    emoji: staff.emoji,
    clockedIn: staff.clockedIn,
    phone: staff.phone,
    email: staff.email,
    joinDate: staff.joinDate,
  };
}

export function mapPaymentToResponse(payment: {
  _id?: unknown;
  paymentNo: number;
  orderCode: string;
  amount: number;
  method: string;
  status: string;
  cashTendered?: number;
  changeAmount?: number;
  upiReference?: string;
  staffNumber: number;
  staffName: string;
  createdAt?: Date;
}) {
  return {
    id: payment.paymentNo,
    orderCode: payment.orderCode,
    amount: payment.amount,
    method: payment.method,
    status: payment.status,
    cashTendered: payment.cashTendered,
    changeAmount: payment.changeAmount,
    upiReference: payment.upiReference,
    staffId: payment.staffNumber,
    staffName: payment.staffName,
    createdAt: payment.createdAt?.toISOString() ?? new Date().toISOString(),
  };
}

export function mapCashSessionToResponse(session: {
  _id?: unknown;
  id?: unknown;
  date: string;
  openedByStaffNumber: number;
  openedByName: string;
  openingAmount: number;
  closingAmount: number | null;
  isOpen: boolean;
  transactions: Array<{
    type: string;
    amount: number;
    note: string;
    time: string;
    staffName: string;
    orderId?: string;
  }>;
}) {
  return {
    id: String(session._id ?? session.id),
    date: session.date,
    openedById: session.openedByStaffNumber,
    openedByName: session.openedByName,
    openingAmount: session.openingAmount,
    closingAmount: session.closingAmount,
    isOpen: session.isOpen,
    transactions: session.transactions,
  };
}
