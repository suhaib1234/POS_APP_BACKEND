import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import {
  mapMenuCategoryToResponse,
  mapMenuItemToResponse,
  mapMenuSubcategoryToResponse,
} from '../common/mappers/response.mapper';
import { CacheService } from '../common/cache/cache.service';
import { CounterService } from '../common/services/counter.service';
import { rid } from '../common/utils/mongo.util';
import { CreateMenuItemDto } from './dto/create-menu-item.dto';
import {
  CreateMenuCategoryDto,
  CreateMenuSubcategoryDto,
  UpdateMenuCategoryDto,
  UpdateMenuSubcategoryDto,
} from './dto/menu-category.dto';
import { UpdateMenuItemDto } from './dto/update-menu-item.dto';
import {
  MenuCategory,
  MenuCategoryDocument,
} from './schemas/menu-category.schema';
import { MenuItem, MenuItemDocument } from './schemas/menu-item.schema';
import {
  MenuSubcategory,
  MenuSubcategoryDocument,
} from './schemas/menu-subcategory.schema';

@Injectable()
export class MenuService {
  constructor(
    @InjectModel(MenuItem.name)
    private readonly menuItemModel: Model<MenuItemDocument>,
    @InjectModel(MenuCategory.name)
    private readonly categoryModel: Model<MenuCategoryDocument>,
    @InjectModel(MenuSubcategory.name)
    private readonly subcategoryModel: Model<MenuSubcategoryDocument>,
    private readonly counterService: CounterService,
    private readonly cache: CacheService,
  ) {}

  private async bustMenuCache(restaurantId: string) {
    await this.cache.invalidatePrefix(`menu:${restaurantId}`);
    await this.cache.invalidatePrefix(`menu:cats:${restaurantId}`);
    await this.cache.invalidatePrefix(`menu:manage:${restaurantId}`);
  }

  private async availableCategoryNames(restaurantId: string) {
    const cats = await this.categoryModel
      .find({ restaurantId: rid(restaurantId), isAvailable: true })
      .lean()
      .exec();
    return new Set(cats.map((c) => c.name));
  }

  private async availableSubcategoryKeys(restaurantId: string) {
    const subs = await this.subcategoryModel
      .find({ restaurantId: rid(restaurantId), isAvailable: true })
      .lean()
      .exec();
    return new Set(subs.map((s) => `${s.categoryName}::${s.name}`));
  }

  private itemVisibleOnPos(
    item: { category: string; subcategory?: string; isAvailable: boolean },
    catNames: Set<string>,
    subKeys: Set<string>,
  ) {
    if (!item.isAvailable) return false;
    if (!catNames.has(item.category)) return false;
    const sub = (item.subcategory ?? '').trim();
    if (!sub) return true;
    return subKeys.has(`${item.category}::${sub}`);
  }

  async findAll(restaurantId: string, category?: string, search?: string) {
    const cacheKey = `menu:${restaurantId}:${category ?? 'all'}:${search ?? ''}`;
    const cached =
      await this.cache.get<ReturnType<typeof mapMenuItemToResponse>[]>(cacheKey);
    if (cached) return cached;

    const [catNames, subKeys] = await Promise.all([
      this.availableCategoryNames(restaurantId),
      this.availableSubcategoryKeys(restaurantId),
    ]);

    const filter: Record<string, unknown> = {
      restaurantId: rid(restaurantId),
      isAvailable: true,
    };

    if (category && category !== 'All') {
      filter.category = category;
    }

    let items = await this.menuItemModel
      .find(filter)
      .sort({ sortOrder: 1, itemNumber: 1 })
      .lean()
      .exec();

    if (search?.trim()) {
      const regex = new RegExp(search.trim(), 'i');
      items = items.filter(
        (item) =>
          regex.test(item.name) || regex.test(item.nameHi ?? ''),
      );
    }

    const mapped = items
      .filter((item) => this.itemVisibleOnPos(item, catNames, subKeys))
      .map(mapMenuItemToResponse);

    await this.cache.set(cacheKey, mapped, 120);
    return mapped;
  }

  async getCategories(restaurantId: string) {
    const cacheKey = `menu:cats:${restaurantId}`;
    const cached = await this.cache.get<string[]>(cacheKey);
    if (cached) return cached;

    const cats = await this.categoryModel
      .find({ restaurantId: rid(restaurantId), isAvailable: true })
      .sort({ sortOrder: 1, name: 1 })
      .lean()
      .exec();

    const names = cats.map((c) => c.name);
    const result = ['All', ...names];
    await this.cache.set(cacheKey, result, 120);
    return result;
  }

  async findAllManage(restaurantId: string) {
    const cacheKey = `menu:manage:items:${restaurantId}`;
    const cached =
      await this.cache.get<ReturnType<typeof mapMenuItemToResponse>[]>(cacheKey);
    if (cached) return cached;

    const items = await this.menuItemModel
      .find({ restaurantId: rid(restaurantId) })
      .sort({ category: 1, subcategory: 1, sortOrder: 1, itemNumber: 1 })
      .lean()
      .exec();

    const mapped = items.map(mapMenuItemToResponse);
    await this.cache.set(cacheKey, mapped, 30);
    return mapped;
  }

  async listCategoriesManage(restaurantId: string) {
    const cats = await this.categoryModel
      .find({ restaurantId: rid(restaurantId) })
      .sort({ sortOrder: 1, name: 1 })
      .lean()
      .exec();
    return cats.map(mapMenuCategoryToResponse);
  }

  async listSubcategoriesManage(restaurantId: string, categoryNumber?: number) {
    const filter: Record<string, unknown> = {
      restaurantId: rid(restaurantId),
    };
    if (categoryNumber) filter.categoryNumber = categoryNumber;

    const subs = await this.subcategoryModel
      .find(filter)
      .sort({ categoryName: 1, sortOrder: 1, name: 1 })
      .lean()
      .exec();
    return subs.map(mapMenuSubcategoryToResponse);
  }

  async createCategory(restaurantId: string, dto: CreateMenuCategoryDto) {
    const categoryNumber = await this.counterService.nextValue(
      restaurantId,
      'menu_category',
    );

    const cat = await this.categoryModel.create({
      restaurantId: rid(restaurantId),
      categoryNumber,
      name: dto.name.trim(),
      sortOrder: dto.sortOrder ?? categoryNumber,
    });

    await this.bustMenuCache(restaurantId);
    return mapMenuCategoryToResponse(cat.toObject());
  }

  async updateCategory(
    restaurantId: string,
    categoryNumber: number,
    dto: UpdateMenuCategoryDto,
  ) {
    const existing = await this.categoryModel
      .findOne({ restaurantId: rid(restaurantId), categoryNumber })
      .lean()
      .exec();
    if (!existing) throw new NotFoundException('Category not found');

    const newName = dto.name?.trim();
    if (newName && newName !== existing.name) {
      const clash = await this.categoryModel
        .findOne({
          restaurantId: rid(restaurantId),
          name: newName,
          categoryNumber: { $ne: categoryNumber },
        })
        .lean()
        .exec();
      if (clash) throw new BadRequestException('Category name already exists');

      await this.menuItemModel.updateMany(
        { restaurantId: rid(restaurantId), category: existing.name },
        { $set: { category: newName } },
      );
      await this.subcategoryModel.updateMany(
        { restaurantId: rid(restaurantId), categoryNumber },
        { $set: { categoryName: newName } },
      );
    }

    const cat = await this.categoryModel
      .findOneAndUpdate(
        { restaurantId: rid(restaurantId), categoryNumber },
        {
          $set: {
            ...(newName && { name: newName }),
            ...(dto.isAvailable !== undefined && { isAvailable: dto.isAvailable }),
            ...(dto.sortOrder !== undefined && { sortOrder: dto.sortOrder }),
          },
        },
        { new: true },
      )
      .lean()
      .exec();

    await this.bustMenuCache(restaurantId);
    return mapMenuCategoryToResponse(cat!);
  }

  async createSubcategory(restaurantId: string, dto: CreateMenuSubcategoryDto) {
    const category = await this.categoryModel
      .findOne({
        restaurantId: rid(restaurantId),
        categoryNumber: dto.categoryNumber,
      })
      .lean()
      .exec();
    if (!category) throw new NotFoundException('Category not found');

    const subcategoryNumber = await this.counterService.nextValue(
      restaurantId,
      'menu_subcategory',
    );

    const sub = await this.subcategoryModel.create({
      restaurantId: rid(restaurantId),
      subcategoryNumber,
      categoryNumber: dto.categoryNumber,
      categoryName: category.name,
      name: dto.name.trim(),
      sortOrder: dto.sortOrder ?? subcategoryNumber,
    });

    await this.bustMenuCache(restaurantId);
    return mapMenuSubcategoryToResponse(sub.toObject());
  }

  async updateSubcategory(
    restaurantId: string,
    subcategoryNumber: number,
    dto: UpdateMenuSubcategoryDto,
  ) {
    const existing = await this.subcategoryModel
      .findOne({ restaurantId: rid(restaurantId), subcategoryNumber })
      .lean()
      .exec();
    if (!existing) throw new NotFoundException('Subcategory not found');

    let categoryName = existing.categoryName;
    let categoryNumber = existing.categoryNumber;

    if (dto.categoryNumber && dto.categoryNumber !== existing.categoryNumber) {
      const category = await this.categoryModel
        .findOne({
          restaurantId: rid(restaurantId),
          categoryNumber: dto.categoryNumber,
        })
        .lean()
        .exec();
      if (!category) throw new NotFoundException('Category not found');
      categoryName = category.name;
      categoryNumber = category.categoryNumber;
    }

    const newName = dto.name?.trim();
    if (newName && newName !== existing.name) {
      await this.menuItemModel.updateMany(
        {
          restaurantId: rid(restaurantId),
          category: existing.categoryName,
          subcategory: existing.name,
        },
        { $set: { subcategory: newName } },
      );
    }

    const sub = await this.subcategoryModel
      .findOneAndUpdate(
        { restaurantId: rid(restaurantId), subcategoryNumber },
        {
          $set: {
            ...(newName && { name: newName }),
            ...(dto.isAvailable !== undefined && { isAvailable: dto.isAvailable }),
            ...(dto.sortOrder !== undefined && { sortOrder: dto.sortOrder }),
            ...(dto.categoryNumber && {
              categoryNumber,
              categoryName,
            }),
          },
        },
        { new: true },
      )
      .lean()
      .exec();

    await this.bustMenuCache(restaurantId);
    return mapMenuSubcategoryToResponse(sub!);
  }

  async create(restaurantId: string, dto: CreateMenuItemDto) {
    const itemNumber = await this.counterService.nextValue(
      restaurantId,
      'menu_item',
    );

    const item = await this.menuItemModel.create({
      restaurantId: rid(restaurantId),
      itemNumber,
      name: dto.name.trim(),
      nameHi: dto.nameHi?.trim() ?? '',
      price: dto.price,
      category: dto.category.trim(),
      subcategory: dto.subcategory?.trim() ?? '',
      emoji: dto.emoji ?? '🍽️',
      isVeg: dto.isVeg ?? true,
      sortOrder: dto.sortOrder ?? itemNumber,
    });

    await this.bustMenuCache(restaurantId);
    return mapMenuItemToResponse(item.toObject());
  }

  async update(
    restaurantId: string,
    itemNumber: number,
    dto: UpdateMenuItemDto,
  ) {
    const item = await this.menuItemModel
      .findOneAndUpdate(
        { restaurantId: rid(restaurantId), itemNumber },
        {
          $set: {
            ...(dto.name !== undefined && { name: dto.name.trim() }),
            ...(dto.nameHi !== undefined && { nameHi: dto.nameHi.trim() }),
            ...(dto.price !== undefined && { price: dto.price }),
            ...(dto.category !== undefined && { category: dto.category.trim() }),
            ...(dto.subcategory !== undefined && {
              subcategory: dto.subcategory.trim(),
            }),
            ...(dto.emoji !== undefined && { emoji: dto.emoji }),
            ...(dto.isVeg !== undefined && { isVeg: dto.isVeg }),
            ...(dto.isAvailable !== undefined && { isAvailable: dto.isAvailable }),
            ...(dto.sortOrder !== undefined && { sortOrder: dto.sortOrder }),
          },
        },
        { new: true },
      )
      .lean()
      .exec();

    if (!item) throw new NotFoundException('Menu item not found');
    await this.bustMenuCache(restaurantId);
    return mapMenuItemToResponse(item);
  }

  async remove(restaurantId: string, itemNumber: number) {
    const item = await this.menuItemModel
      .findOneAndUpdate(
        { restaurantId: rid(restaurantId), itemNumber },
        { $set: { isAvailable: false } },
        { new: true },
      )
      .lean()
      .exec();

    if (!item) throw new NotFoundException('Menu item not found');
    await this.bustMenuCache(restaurantId);
    return { deleted: true, id: itemNumber };
  }

  async findByItemNumbers(restaurantId: string, itemNumbers: number[]) {
    return this.menuItemModel
      .find({
        restaurantId: rid(restaurantId),
        itemNumber: { $in: itemNumbers },
        isAvailable: true,
      })
      .lean()
      .exec();
  }

  async ensureCategoriesFromItems(restaurantId: string) {
    const restId = rid(restaurantId);
    const count = await this.categoryModel.countDocuments({ restaurantId: restId });
    if (count > 0) return;

    const names = await this.menuItemModel.distinct('category', {
      restaurantId: restId,
    });

    for (const name of names.sort()) {
      const categoryNumber = await this.counterService.nextValue(
        restaurantId,
        'menu_category',
      );
      await this.categoryModel.create({
        restaurantId: restId,
        categoryNumber,
        name,
        sortOrder: categoryNumber,
      });
    }
  }
}
