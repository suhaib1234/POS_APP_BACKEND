import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { RequestUser } from '../common/decorators/current-user.decorator';
import { CreateMenuItemDto } from './dto/create-menu-item.dto';
import {
  CreateMenuCategoryDto,
  CreateMenuSubcategoryDto,
  UpdateMenuCategoryDto,
  UpdateMenuSubcategoryDto,
} from './dto/menu-category.dto';
import { UpdateMenuItemDto } from './dto/update-menu-item.dto';
import { MenuService } from './menu.service';

@Controller('menu')
export class MenuController {
  constructor(private readonly menuService: MenuService) {}

  @Get('items')
  findAll(
    @CurrentUser() user: RequestUser,
    @Query('category') category?: string,
    @Query('search') search?: string,
  ) {
    return this.menuService.findAll(user.restaurantId, category, search);
  }

  @Get('items/manage')
  async findAllManage(@CurrentUser() user: RequestUser) {
    await this.menuService.ensureCategoriesFromItems(user.restaurantId);
    return this.menuService.findAllManage(user.restaurantId);
  }

  @Get('categories')
  categories(@CurrentUser() user: RequestUser) {
    return this.menuService.getCategories(user.restaurantId);
  }

  @Get('categories/manage')
  async categoriesManage(@CurrentUser() user: RequestUser) {
    await this.menuService.ensureCategoriesFromItems(user.restaurantId);
    return this.menuService.listCategoriesManage(user.restaurantId);
  }

  @Post('categories')
  createCategory(
    @CurrentUser() user: RequestUser,
    @Body() dto: CreateMenuCategoryDto,
  ) {
    return this.menuService.createCategory(user.restaurantId, dto);
  }

  @Patch('categories/:categoryNumber')
  updateCategory(
    @CurrentUser() user: RequestUser,
    @Param('categoryNumber') categoryNumber: string,
    @Body() dto: UpdateMenuCategoryDto,
  ) {
    return this.menuService.updateCategory(
      user.restaurantId,
      Number(categoryNumber),
      dto,
    );
  }

  @Get('subcategories/manage')
  subcategoriesManage(
    @CurrentUser() user: RequestUser,
    @Query('categoryNumber') categoryNumber?: string,
  ) {
    return this.menuService.listSubcategoriesManage(
      user.restaurantId,
      categoryNumber ? Number(categoryNumber) : undefined,
    );
  }

  @Post('subcategories')
  createSubcategory(
    @CurrentUser() user: RequestUser,
    @Body() dto: CreateMenuSubcategoryDto,
  ) {
    return this.menuService.createSubcategory(user.restaurantId, dto);
  }

  @Patch('subcategories/:subcategoryNumber')
  updateSubcategory(
    @CurrentUser() user: RequestUser,
    @Param('subcategoryNumber') subcategoryNumber: string,
    @Body() dto: UpdateMenuSubcategoryDto,
  ) {
    return this.menuService.updateSubcategory(
      user.restaurantId,
      Number(subcategoryNumber),
      dto,
    );
  }

  @Post('items')
  create(@CurrentUser() user: RequestUser, @Body() dto: CreateMenuItemDto) {
    return this.menuService.create(user.restaurantId, dto);
  }

  @Patch('items/:itemNumber')
  update(
    @CurrentUser() user: RequestUser,
    @Param('itemNumber') itemNumber: string,
    @Body() dto: UpdateMenuItemDto,
  ) {
    return this.menuService.update(
      user.restaurantId,
      Number(itemNumber),
      dto,
    );
  }

  @Delete('items/:itemNumber')
  remove(
    @CurrentUser() user: RequestUser,
    @Param('itemNumber') itemNumber: string,
  ) {
    return this.menuService.remove(user.restaurantId, Number(itemNumber));
  }
}
