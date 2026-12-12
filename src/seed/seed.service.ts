import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { AuthService } from '../auth/auth.service';
import { User, UserDocument } from '../auth/schemas/user.schema';
import { CounterService } from '../common/services/counter.service';
import { CashSession, CashSessionDocument } from '../cash/schemas/cash-session.schema';
import { InventoryItem, InventoryItemDocument } from '../inventory/schemas/inventory-item.schema';
import { MenuCategory, MenuCategoryDocument } from '../menu/schemas/menu-category.schema';
import { MenuItem, MenuItemDocument } from '../menu/schemas/menu-item.schema';
import { MenuSubcategory, MenuSubcategoryDocument } from '../menu/schemas/menu-subcategory.schema';
import { Order, OrderDocument } from '../orders/schemas/order.schema';
import { Printer, PrinterDocument } from '../printers/schemas/printer.schema';
import { Promotion, PromotionDocument } from '../promotions/schemas/promotion.schema';
import { Restaurant, RestaurantDocument } from '../restaurants/schemas/restaurant.schema';
import { AttendanceRecord, AttendanceRecordDocument } from '../staff/schemas/attendance-record.schema';
import { Staff, StaffDocument } from '../staff/schemas/staff.schema';
import { FloorTable, FloorTableDocument } from '../tables/schemas/floor-table.schema';

const MENU_ITEMS = [
  { name: 'Veg Samosa', nameHi: 'समोसा', price: 80, category: 'Starters', subcategory: 'Veg', emoji: '🥟', isVeg: true },
  { name: 'Paneer Tikka', nameHi: 'पनीर टिक्का', price: 220, category: 'Starters', subcategory: 'Veg', emoji: '🧀', isVeg: true },
  { name: 'Chicken Tikka', nameHi: 'चिकन टिक्का', price: 280, category: 'Starters', subcategory: 'Non-Veg', emoji: '🍗', isVeg: false },
  { name: 'Hara Bhara Kabab', nameHi: 'हरा भरा कबाब', price: 180, category: 'Starters', subcategory: 'Veg', emoji: '🟢', isVeg: true },
  { name: 'Fish Finger', nameHi: 'फिश फिंगर', price: 260, category: 'Starters', subcategory: 'Non-Veg', emoji: '🐟', isVeg: false },
  { name: 'Dal Makhani', nameHi: 'दाल मखनी', price: 220, category: 'Main Course', subcategory: 'Veg', emoji: '🫘', isVeg: true },
  { name: 'Butter Chicken', nameHi: 'बटर चिकन', price: 320, category: 'Main Course', subcategory: 'Non-Veg', emoji: '🍛', isVeg: false },
  { name: 'Paneer Butter Masala', nameHi: 'पनीर मसाला', price: 280, category: 'Main Course', subcategory: 'Veg', emoji: '🧆', isVeg: true },
  { name: 'Mutton Rogan Josh', nameHi: 'रोगन जोश', price: 380, category: 'Main Course', subcategory: 'Non-Veg', emoji: '🥩', isVeg: false },
  { name: 'Palak Paneer', nameHi: 'पालक पनीर', price: 240, category: 'Main Course', subcategory: 'Veg', emoji: '🥬', isVeg: true },
  { name: 'Chicken Biryani', nameHi: 'चिकन बिरयानी', price: 340, category: 'Main Course', subcategory: 'Non-Veg', emoji: '🍚', isVeg: false },
  { name: 'Veg Biryani', nameHi: 'वेज बिरयानी', price: 220, category: 'Main Course', subcategory: 'Veg', emoji: '🍱', isVeg: true },
  { name: 'Butter Naan', nameHi: 'बटर नान', price: 50, category: 'Breads', subcategory: 'Tandoor', emoji: '🫓', isVeg: true },
  { name: 'Garlic Naan', nameHi: 'गार्लिक नान', price: 60, category: 'Breads', subcategory: 'Tandoor', emoji: '🧄', isVeg: true },
  { name: 'Tandoori Roti', nameHi: 'तंदूरी रोटी', price: 30, category: 'Breads', subcategory: 'Tandoor', emoji: '🫓', isVeg: true },
  { name: 'Laccha Paratha', nameHi: 'लच्छा पराठा', price: 70, category: 'Breads', subcategory: 'Tandoor', emoji: '🥙', isVeg: true },
  { name: 'Steamed Rice', nameHi: 'उबला चावल', price: 80, category: 'Rice', subcategory: 'Plain', emoji: '🍚', isVeg: true },
  { name: 'Jeera Rice', nameHi: 'जीरा राइस', price: 100, category: 'Rice', subcategory: 'Plain', emoji: '🍙', isVeg: true },
  { name: 'Veg Pulao', nameHi: 'वेज पुलाव', price: 140, category: 'Rice', subcategory: 'Plain', emoji: '🍘', isVeg: true },
  { name: 'Sweet Lassi', nameHi: 'मीठी लस्सी', price: 90, category: 'Beverages', subcategory: 'Cold Drinks', emoji: '🥛', isVeg: true },
  { name: 'Masala Chai', nameHi: 'मसाला चाय', price: 40, category: 'Beverages', subcategory: 'Hot Drinks', emoji: '☕', isVeg: true },
  { name: 'Cold Coffee', nameHi: 'कोल्ड कॉफी', price: 120, category: 'Beverages', subcategory: 'Cold Drinks', emoji: '🧋', isVeg: true },
  { name: 'Mango Lassi', nameHi: 'मैंगो लस्सी', price: 110, category: 'Beverages', subcategory: 'Cold Drinks', emoji: '🥭', isVeg: true },
  { name: 'Gulab Jamun', nameHi: 'गुलाब जामुन', price: 80, category: 'Desserts', subcategory: 'Indian Sweets', emoji: '🍮', isVeg: true },
  { name: 'Kulfi Falooda', nameHi: 'कुल्फी फालूदा', price: 130, category: 'Desserts', subcategory: 'Indian Sweets', emoji: '🍧', isVeg: true },
  { name: 'Gajar Halwa', nameHi: 'गाजर हलवा', price: 100, category: 'Desserts', subcategory: 'Indian Sweets', emoji: '🥕', isVeg: true },
];

const CATEGORY_SEED = [
  { categoryNumber: 1, name: 'Starters', sortOrder: 1 },
  { categoryNumber: 2, name: 'Main Course', sortOrder: 2 },
  { categoryNumber: 3, name: 'Breads', sortOrder: 3 },
  { categoryNumber: 4, name: 'Rice', sortOrder: 4 },
  { categoryNumber: 5, name: 'Beverages', sortOrder: 5 },
  { categoryNumber: 6, name: 'Desserts', sortOrder: 6 },
];

const SUBCATEGORY_SEED = [
  { subcategoryNumber: 1, categoryNumber: 1, categoryName: 'Starters', name: 'Veg', sortOrder: 1 },
  { subcategoryNumber: 2, categoryNumber: 1, categoryName: 'Starters', name: 'Non-Veg', sortOrder: 2 },
  { subcategoryNumber: 3, categoryNumber: 2, categoryName: 'Main Course', name: 'Veg', sortOrder: 1 },
  { subcategoryNumber: 4, categoryNumber: 2, categoryName: 'Main Course', name: 'Non-Veg', sortOrder: 2 },
  { subcategoryNumber: 5, categoryNumber: 3, categoryName: 'Breads', name: 'Tandoor', sortOrder: 1 },
  { subcategoryNumber: 6, categoryNumber: 4, categoryName: 'Rice', name: 'Plain', sortOrder: 1 },
  { subcategoryNumber: 7, categoryNumber: 5, categoryName: 'Beverages', name: 'Hot Drinks', sortOrder: 1 },
  { subcategoryNumber: 8, categoryNumber: 5, categoryName: 'Beverages', name: 'Cold Drinks', sortOrder: 2 },
  { subcategoryNumber: 9, categoryNumber: 6, categoryName: 'Desserts', name: 'Indian Sweets', sortOrder: 1 },
];

@Injectable()
export class SeedService {
  private readonly logger = new Logger(SeedService.name);

  constructor(
    @InjectModel(Restaurant.name) private readonly restaurantModel: Model<RestaurantDocument>,
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
    @InjectModel(Staff.name) private readonly staffModel: Model<StaffDocument>,
    @InjectModel(MenuItem.name) private readonly menuItemModel: Model<MenuItemDocument>,
    @InjectModel(MenuCategory.name) private readonly menuCategoryModel: Model<MenuCategoryDocument>,
    @InjectModel(MenuSubcategory.name) private readonly menuSubcategoryModel: Model<MenuSubcategoryDocument>,
    @InjectModel(Promotion.name) private readonly promotionModel: Model<PromotionDocument>,
    @InjectModel(FloorTable.name) private readonly tableModel: Model<FloorTableDocument>,
    @InjectModel(Order.name) private readonly orderModel: Model<OrderDocument>,
    @InjectModel(InventoryItem.name) private readonly inventoryModel: Model<InventoryItemDocument>,
    @InjectModel(Printer.name) private readonly printerModel: Model<PrinterDocument>,
    @InjectModel(CashSession.name) private readonly cashSessionModel: Model<CashSessionDocument>,
    @InjectModel(AttendanceRecord.name) private readonly attendanceModel: Model<AttendanceRecordDocument>,
    private readonly counterService: CounterService,
  ) {}

  async seed(force = false) {
    const existing = await this.restaurantModel.findOne({ slug: 'spice-route' }).lean().exec();
    if (existing && !force) {
      this.logger.log('Seed skipped — spice-route restaurant already exists');
      return { seeded: false, slug: 'spice-route' };
    }

    if (existing && force) {
      await Promise.all([
        this.userModel.deleteMany({ restaurantId: existing._id }),
        this.staffModel.deleteMany({ restaurantId: existing._id }),
        this.menuItemModel.deleteMany({ restaurantId: existing._id }),
        this.menuCategoryModel.deleteMany({ restaurantId: existing._id }),
        this.menuSubcategoryModel.deleteMany({ restaurantId: existing._id }),
        this.promotionModel.deleteMany({ restaurantId: existing._id }),
        this.tableModel.deleteMany({ restaurantId: existing._id }),
        this.orderModel.deleteMany({ restaurantId: existing._id }),
        this.inventoryModel.deleteMany({ restaurantId: existing._id }),
        this.printerModel.deleteMany({ restaurantId: existing._id }),
        this.cashSessionModel.deleteMany({ restaurantId: existing._id }),
        this.attendanceModel.deleteMany({ restaurantId: existing._id }),
        this.restaurantModel.deleteOne({ _id: existing._id }),
      ]);
    }

    const restaurant = await this.restaurantModel.create({
      name: 'Spice Route',
      slug: 'spice-route',
      email: 'hello@spiceroute.in',
      phone: '+91 11 4567 8900',
      address: '14, Connaught Place, Inner Circle',
      city: 'New Delhi',
      state: 'Delhi',
      zipCode: '110001',
      country: 'IN',
      timezone: 'Asia/Kolkata',
      currency: 'INR',
      taxRate: 0.05,
      settings: {
        tagline: 'Authentic Indian Flavours Since 2018',
        pincode: '110001',
        gstin: '07AABCS1234A1Z5',
        fssaiNo: '10020011012345',
        openTime: '11:00',
        closeTime: '23:00',
        openDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
        modes: { dineIn: true, takeaway: true, delivery: false },
        gstRate: 5,
        serviceCharge: 0,
        receiptFooter: 'Thank you for dining at Spice Route! Visit us again.',
        upiVpa: 'spiceroute@upi',
        kotEnabled: true,
        autoPrintReceipt: true,
      },
    });

    const restaurantId = String(restaurant._id);

    await this.userModel.create({
      restaurantId: restaurant._id,
      name: 'Rahul Kumar',
      email: 'manager@spiceroute.in',
      passwordHash: await AuthService.hashPassword('SpiceRoute@2026'),
      role: 'owner',
    });

    const staffSeed = [
      { staffNumber: 1, name: 'Rahul Kumar', role: 'Manager', emoji: '👨‍💼', pin: '1234', clockedIn: false, phone: '98110 12345', email: 'rahul@spiceroute.in', joinDate: '2021-03-15' },
      { staffNumber: 2, name: 'Priya Sharma', role: 'Cashier', emoji: '👩‍💻', pin: '2345', clockedIn: false, phone: '99990 23456', email: 'priya@spiceroute.in', joinDate: '2022-06-01' },
      { staffNumber: 3, name: 'Amit Singh', role: 'Waiter', emoji: '🧑‍🍳', pin: '3456', clockedIn: false, phone: '95550 34567', email: 'amit@spiceroute.in', joinDate: '2023-01-10' },
      { staffNumber: 4, name: 'Neha Patel', role: 'Waiter', emoji: '👩', pin: '4567', clockedIn: false, phone: '90010 45678', email: 'neha@spiceroute.in', joinDate: '2023-04-22' },
      { staffNumber: 5, name: 'Ravi Kumar', role: 'Kitchen', emoji: '👨‍🍳', pin: '5678', clockedIn: false, phone: '88880 56789', email: 'ravi@spiceroute.in', joinDate: '2022-09-05' },
    ];

    for (const member of staffSeed) {
      await this.staffModel.create({
        restaurantId: restaurant._id,
        ...member,
        pinHash: await AuthService.hashPin(member.pin),
      });
    }

    await this.menuCategoryModel.insertMany(
      CATEGORY_SEED.map((c) => ({ restaurantId: restaurant._id, ...c })),
    );

    await this.menuSubcategoryModel.insertMany(
      SUBCATEGORY_SEED.map((s) => ({ restaurantId: restaurant._id, ...s })),
    );

    await this.menuItemModel.insertMany(
      MENU_ITEMS.map((item, index) => ({
        restaurantId: restaurant._id,
        itemNumber: index + 1,
        ...item,
        sortOrder: index + 1,
      })),
    );

    await this.promotionModel.insertMany([
      { restaurantId: restaurant._id, name: 'Happy Hours', code: 'HAPPY20', type: 'percent', value: 20, minOrder: 300, maxDiscount: 150, expiresAt: new Date('2026-08-31'), isActive: true, usageCount: 34, totalSaved: 4200 },
      { restaurantId: restaurant._id, name: 'Flat Fifty Off', code: 'FLAT50', type: 'fixed', value: 50, minOrder: 500, expiresAt: new Date('2026-07-31'), isActive: true, usageCount: 18, totalSaved: 900 },
      { restaurantId: restaurant._id, name: 'Buy 2 Get 1', code: 'B2G1', type: 'bxgy', value: 0, buyQty: 2, getQty: 1, expiresAt: new Date('2026-09-15'), isActive: true, usageCount: 12, totalSaved: 2160 },
      { restaurantId: restaurant._id, name: 'Weekend Feast', code: 'WEEKEND15', type: 'percent', value: 15, minOrder: 400, maxDiscount: 200, expiresAt: new Date('2026-07-20'), isActive: false, usageCount: 67, totalSaved: 8900 },
    ]);

    await this.tableModel.insertMany([
      { restaurantId: restaurant._id, number: 1, seats: 4, shape: 'square', status: 'occupied', section: 'Ground Floor', x: 60, y: 60, width: 90, height: 90, guestName: 'Mehta Family', orderId: 'ORD-040' },
      { restaurantId: restaurant._id, number: 2, seats: 2, shape: 'round', status: 'available', section: 'Ground Floor', x: 200, y: 60, width: 80, height: 80, guestName: '', orderId: '' },
      { restaurantId: restaurant._id, number: 3, seats: 6, shape: 'rectangle', status: 'occupied', section: 'Ground Floor', x: 340, y: 60, width: 140, height: 80, guestName: 'Arjun & Group', orderId: 'ORD-042' },
      { restaurantId: restaurant._id, number: 4, seats: 4, shape: 'square', status: 'reserved', section: 'Ground Floor', x: 60, y: 200, width: 90, height: 90, guestName: 'Patel Party', orderId: '' },
      { restaurantId: restaurant._id, number: 5, seats: 2, shape: 'round', status: 'available', section: 'Ground Floor', x: 200, y: 200, width: 80, height: 80, guestName: '', orderId: '' },
      { restaurantId: restaurant._id, number: 6, seats: 4, shape: 'square', status: 'available', section: 'Ground Floor', x: 340, y: 200, width: 90, height: 90, guestName: '', orderId: '' },
      { restaurantId: restaurant._id, number: 7, seats: 8, shape: 'rectangle', status: 'occupied', section: 'Ground Floor', x: 490, y: 60, width: 160, height: 90, guestName: 'Sharma Party', orderId: 'ORD-041' },
      { restaurantId: restaurant._id, number: 8, seats: 4, shape: 'square', status: 'available', section: 'Ground Floor', x: 490, y: 200, width: 90, height: 90, guestName: '', orderId: '' },
      { restaurantId: restaurant._id, number: 9, seats: 2, shape: 'round', status: 'occupied', section: 'First Floor', x: 60, y: 60, width: 80, height: 80, guestName: 'Walk-in', orderId: 'ORD-039' },
      { restaurantId: restaurant._id, number: 10, seats: 6, shape: 'rectangle', status: 'available', section: 'First Floor', x: 200, y: 60, width: 140, height: 80, guestName: '', orderId: '' },
      { restaurantId: restaurant._id, number: 11, seats: 4, shape: 'square', status: 'available', section: 'First Floor', x: 60, y: 200, width: 90, height: 90, guestName: '', orderId: '' },
      { restaurantId: restaurant._id, number: 12, seats: 2, shape: 'round', status: 'reserved', section: 'First Floor', x: 200, y: 200, width: 80, height: 80, guestName: 'Singh - 8PM', orderId: '' },
    ]);

    const today = new Date().toISOString().slice(0, 10);
    await this.cashSessionModel.create({
      restaurantId: restaurant._id,
      date: today,
      openedByStaffNumber: 1,
      openedByName: 'Rahul Kumar',
      openingAmount: 2000,
      closingAmount: null,
      isOpen: true,
      transactions: [
        { type: 'cash_sale', amount: 672, note: 'Order ORD-038', time: '09:42', staffName: 'Rahul Kumar', orderId: 'ORD-038' },
        { type: 'cash_sale', amount: 340, note: 'Order ORD-037', time: '10:15', staffName: 'Priya Sharma', orderId: 'ORD-037' },
        { type: 'cash_sale', amount: 1140, note: 'Order ORD-036', time: '11:02', staffName: 'Priya Sharma', orderId: 'ORD-036' },
        { type: 'cash_out', amount: 500, note: 'Vegetable purchase', time: '11:30', staffName: 'Rahul Kumar' },
        { type: 'cash_sale', amount: 280, note: 'Order ORD-035', time: '12:05', staffName: 'Amit Singh', orderId: 'ORD-035' },
      ],
    });

    await this.inventoryModel.insertMany([
      { restaurantId: restaurant._id, itemNumber: 1, name: 'Basmati Rice', category: 'Grains', unit: 'kg', currentStock: 25, minStock: 10, costPrice: 85, supplier: 'Daawat Foods', lastUpdated: '2026-07-24' },
      { restaurantId: restaurant._id, itemNumber: 2, name: 'Chicken (Fresh)', category: 'Proteins', unit: 'kg', currentStock: 8, minStock: 5, costPrice: 240, supplier: 'Fresh Farms', lastUpdated: today },
      { restaurantId: restaurant._id, itemNumber: 3, name: 'Paneer', category: 'Dairy', unit: 'kg', currentStock: 3, minStock: 4, costPrice: 280, supplier: 'Amul Direct', lastUpdated: today },
    ]);

    await this.printerModel.insertMany([
      { restaurantId: restaurant._id, name: 'Front Counter Printer', ip: '192.168.1.101', type: 'receipt', paperSize: '80mm', isDefault: true, isConnected: true },
      { restaurantId: restaurant._id, name: 'Kitchen KOT Printer', ip: '192.168.1.102', type: 'kot', paperSize: '58mm', isDefault: false, isConnected: true },
      { restaurantId: restaurant._id, name: 'Bar Printer', ip: '192.168.1.103', type: 'kot', paperSize: '58mm', isDefault: false, isConnected: false },
    ]);

    await this.counterService.setValue(restaurantId, 'invoice', 1047);
    await this.counterService.setValue(restaurantId, 'staff', 5);
    await this.counterService.setValue(restaurantId, 'menu_item', 26);
    await this.counterService.setValue(restaurantId, 'menu_category', 6);
    await this.counterService.setValue(restaurantId, 'menu_subcategory', 9);
    await this.counterService.setValue(restaurantId, 'inventory', 3);

    this.logger.log('Database seeded successfully for Spice Route POS');
    return {
      seeded: true,
      slug: 'spice-route',
      adminEmail: 'manager@spiceroute.in',
      adminPassword: 'SpiceRoute@2026',
    };
  }
}
