import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import {
  mapOrderToResponse,
  mapPromotionToResponse,
} from '../common/mappers/response.mapper';
import {
  eachDayInRange,
  reportDateRange,
  type ReportDateRange,
} from '../common/utils/date.util';
import { rid } from '../common/utils/mongo.util';
import { roundMoney } from '../common/utils/money.util';
import { CashSession, CashSessionDocument } from '../cash/schemas/cash-session.schema';
import { CashEntry, CashEntryDocument } from '../cashier/schemas/cash-entry.schema';
import {
  CashierShift,
  CashierShiftDocument,
} from '../cashier/schemas/cashier-shift.schema';
import { Order, OrderDocument } from '../orders/schemas/order.schema';
import { Promotion, PromotionDocument } from '../promotions/schemas/promotion.schema';

type RangeQuery = { date?: string; from?: string; to?: string };

@Injectable()
export class ReportsService {
  constructor(
    @InjectModel(Order.name) private readonly orderModel: Model<OrderDocument>,
    @InjectModel(CashSession.name)
    private readonly cashSessionModel: Model<CashSessionDocument>,
    @InjectModel(CashierShift.name)
    private readonly shiftModel: Model<CashierShiftDocument>,
    @InjectModel(CashEntry.name)
    private readonly entryModel: Model<CashEntryDocument>,
    @InjectModel(Promotion.name)
    private readonly promotionModel: Model<PromotionDocument>,
  ) {}

  private resolveRange(query?: RangeQuery): ReportDateRange {
    return reportDateRange(query);
  }

  async getSummary(restaurantId: string, query?: RangeQuery) {
    const { from, to, start, end } = this.resolveRange(query);
    const restId = rid(restaurantId);

    const orders = await this.orderModel
      .find({
        restaurantId: restId,
        status: 'completed',
        completedAt: { $gte: start, $lte: end },
      })
      .lean()
      .exec();

    const totalSales = orders.reduce((sum, order) => sum + order.total, 0);
    const upiSales = orders
      .filter((order) => order.paymentMethod === 'upi')
      .reduce((sum, order) => sum + order.total, 0);
    const cashSales = orders
      .filter((order) => order.paymentMethod === 'cash')
      .reduce((sum, order) => sum + order.total, 0);
    const totalDiscount = orders.reduce(
      (sum, order) => sum + order.discountAmount,
      0,
    );

    return {
      from,
      to,
      orderCount: orders.length,
      totalSales,
      upiSales,
      cashSales,
      totalDiscount,
      averageOrderValue: orders.length
        ? Math.round((totalSales / orders.length) * 100) / 100
        : 0,
    };
  }

  async getOrdersReport(restaurantId: string, query?: RangeQuery) {
    const { start, end } = this.resolveRange(query);
    const orders = await this.orderModel
      .find({
        restaurantId: rid(restaurantId),
        status: 'completed',
        completedAt: { $gte: start, $lte: end },
      })
      .sort({ completedAt: -1 })
      .lean()
      .exec();

    return orders.map(mapOrderToResponse);
  }

  async getItemsReport(restaurantId: string, query?: RangeQuery) {
    const { start, end } = this.resolveRange(query);
    const orders = await this.orderModel
      .find({
        restaurantId: rid(restaurantId),
        status: 'completed',
        completedAt: { $gte: start, $lte: end },
      })
      .select('cart')
      .lean()
      .exec();

    const itemSales: Record<
      number,
      { id: number; name: string; emoji: string; qty: number; revenue: number }
    > = {};

    for (const order of orders) {
      for (const line of order.cart) {
        if (!itemSales[line.itemNumber]) {
          itemSales[line.itemNumber] = {
            id: line.itemNumber,
            name: line.name,
            emoji: line.emoji,
            qty: 0,
            revenue: 0,
          };
        }
        itemSales[line.itemNumber].qty += line.qty;
        itemSales[line.itemNumber].revenue += line.price * line.qty;
      }
    }

    return Object.values(itemSales).sort((a, b) => b.revenue - a.revenue);
  }

  async getPromotionsReport(restaurantId: string, query?: RangeQuery) {
    const { start, end } = this.resolveRange(query);
    const restId = rid(restaurantId);

    const [promotions, orders] = await Promise.all([
      this.promotionModel.find({ restaurantId: restId }).sort({ name: 1 }).lean().exec(),
      this.orderModel
        .find({
          restaurantId: restId,
          status: 'completed',
          completedAt: { $gte: start, $lte: end },
          promotionId: { $exists: true, $ne: null },
        })
        .select('promotionId discountAmount')
        .lean()
        .exec(),
    ]);

    const usageByPromo = new Map<string, { usageCount: number; totalSaved: number }>();
    for (const order of orders) {
      if (!order.promotionId) continue;
      const id = String(order.promotionId);
      const row = usageByPromo.get(id) ?? { usageCount: 0, totalSaved: 0 };
      row.usageCount += 1;
      row.totalSaved = roundMoney(row.totalSaved + order.discountAmount);
      usageByPromo.set(id, row);
    }

    return promotions.map((promo) => {
      const mapped = mapPromotionToResponse(promo);
      const usage = usageByPromo.get(String(promo._id));
      return {
        ...mapped,
        usageCount: usage?.usageCount ?? 0,
        totalSaved: usage?.totalSaved ?? 0,
      };
    });
  }

  async getCashReport(restaurantId: string, query?: RangeQuery) {
    const { from, to } = this.resolveRange(query);
    const restId = rid(restaurantId);

    const shifts = await this.shiftModel
      .find({ restaurantId: restId, date: { $gte: from, $lte: to } })
      .sort({ date: 1, clockInAt: 1 })
      .lean()
      .exec();

    if (shifts.length > 0) {
      const shiftIds = shifts.map((s) => s._id);
      const entries = await this.entryModel
        .find({ restaurantId: restId, shiftId: { $in: shiftIds } })
        .sort({ createdAt: 1 })
        .lean()
        .exec();

      const shiftDateById = new Map(
        shifts.map((s) => [String(s._id), s.date]),
      );

      const transactions = entries.map((entry) => {
        const createdAt = (entry as { createdAt?: Date }).createdAt;
        const shiftDate = shiftDateById.get(String(entry.shiftId)) ?? from;
        const time = createdAt
          ? createdAt.toLocaleTimeString('en-IN', {
              hour: '2-digit',
              minute: '2-digit',
              hour12: false,
              timeZone: 'Asia/Kolkata',
            })
          : '';
        return {
          type:
            entry.type === 'sale'
              ? ('cash_sale' as const)
              : (entry.type as 'cash_in' | 'cash_out'),
          amount: entry.amount,
          note: entry.note,
          date: shiftDate,
          time: from !== to ? `${shiftDate} ${time}` : time,
          staffName: entry.staffName,
          orderId: entry.orderCode,
        };
      });

      const openingAmount = shifts.reduce((sum, s) => sum + s.openingAmount, 0);
      const cashIn = roundMoney(
        shifts.reduce((sum, s) => sum + s.cashSalesTotal + s.cashInTotal, 0),
      );
      const cashOut = roundMoney(
        shifts.reduce((sum, s) => sum + s.cashOutTotal, 0),
      );
      const expectedCash = roundMoney(openingAmount + cashIn - cashOut);
      const closingAmount = shifts.every((s) => s.closingAmount != null)
        ? roundMoney(shifts.reduce((sum, s) => sum + (s.closingAmount ?? 0), 0))
        : null;

      return {
        from,
        to,
        session: {
          id: String(shifts[0]._id),
          date: from === to ? from : `${from} – ${to}`,
          openedById: shifts[0].staffNumber,
          openedByName: shifts[0].staffName,
          openingAmount,
          closingAmount,
          isOpen: shifts.some((s) => s.isOpen),
          transactions,
        },
        cashIn,
        cashOut,
        expectedCash,
      };
    }

    const days = eachDayInRange(from, to);
    const sessions = await this.cashSessionModel
      .find({ restaurantId: restId, date: { $in: days } })
      .sort({ date: 1 })
      .lean()
      .exec();

    if (sessions.length === 0) {
      return {
        from,
        to,
        session: null,
        cashIn: 0,
        cashOut: 0,
        expectedCash: 0,
      };
    }

    let cashIn = 0;
    let cashOut = 0;
    let openingAmount = 0;
    let closingAmount: number | null = 0;
    const transactions: Array<{
      type: 'cash_sale' | 'cash_in' | 'cash_out';
      amount: number;
      note: string;
      date: string;
      time: string;
      staffName: string;
      orderId?: string;
    }> = [];

    for (const session of sessions) {
      openingAmount += session.openingAmount;
      if (session.closingAmount == null) closingAmount = null;
      else if (closingAmount != null) closingAmount += session.closingAmount;

      for (const tx of session.transactions) {
        if (tx.type === 'cash_sale' || tx.type === 'cash_in') cashIn += tx.amount;
        if (tx.type === 'cash_out') cashOut += tx.amount;
        transactions.push({
          type: tx.type,
          amount: tx.amount,
          note: tx.note,
          date: session.date,
          time: from !== to ? `${session.date} ${tx.time}` : tx.time,
          staffName: tx.staffName,
          orderId: tx.orderId,
        });
      }
    }

    return {
      from,
      to,
      session: {
        id: String(sessions[0]._id),
        date: from === to ? from : `${from} – ${to}`,
        openedById: sessions[0].openedByStaffNumber,
        openedByName: sessions[0].openedByName,
        openingAmount,
        closingAmount,
        isOpen: sessions.some((s) => s.isOpen),
        transactions,
      },
      cashIn: roundMoney(cashIn),
      cashOut: roundMoney(cashOut),
      expectedCash: roundMoney(openingAmount + cashIn - cashOut),
    };
  }

  async getEodReport(restaurantId: string, query?: RangeQuery) {
    const [summary, orders, items, promotions, cash] = await Promise.all([
      this.getSummary(restaurantId, query),
      this.getOrdersReport(restaurantId, query),
      this.getItemsReport(restaurantId, query),
      this.getPromotionsReport(restaurantId, query),
      this.getCashReport(restaurantId, query),
    ]);

    return { summary, orders, items, promotions, cash };
  }
}
