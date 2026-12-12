import { Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';

export class CreatePromotionDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  name: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(32)
  code: string;

  @IsEnum(['percent', 'fixed', 'bxgy'])
  type: 'percent' | 'fixed' | 'bxgy';

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  value: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  buyQty?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  getQty?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  minOrder?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  maxDiscount?: number;

  @IsString()
  @IsNotEmpty()
  expiresAt: string;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class UpdatePromotionDto {
  @IsOptional()
  @IsString()
  @MaxLength(120)
  name?: string;

  @IsOptional()
  @IsString()
  @MaxLength(32)
  code?: string;

  @IsOptional()
  @IsEnum(['percent', 'fixed', 'bxgy'])
  type?: 'percent' | 'fixed' | 'bxgy';

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  value?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  buyQty?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  getQty?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  minOrder?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  maxDiscount?: number;

  @IsOptional()
  @IsString()
  expiresAt?: string;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

class PromoCartLineDto {
  @Type(() => Number)
  @IsNumber()
  price: number;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  qty: number;
}

export class ValidatePromotionDto {
  @IsString()
  @IsNotEmpty()
  code: string;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  subtotal: number;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => PromoCartLineDto)
  cart: PromoCartLineDto[];
}
