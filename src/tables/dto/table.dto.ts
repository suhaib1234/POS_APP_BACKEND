import { Type } from 'class-transformer';
import {
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  MaxLength,
  Min,
} from 'class-validator';

export class CreateTableDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  number: number;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  seats: number;

  @IsEnum(['square', 'round', 'rectangle'])
  shape: 'square' | 'round' | 'rectangle';

  @IsString()
  @IsNotEmpty()
  @MaxLength(60)
  section: string;

  @IsOptional()
  @IsEnum(['available', 'occupied', 'reserved'])
  status?: 'available' | 'occupied' | 'reserved';

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  x?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  y?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  width?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  height?: number;
}

export class UpdateTableDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  number?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  seats?: number;

  @IsOptional()
  @IsEnum(['square', 'round', 'rectangle'])
  shape?: 'square' | 'round' | 'rectangle';

  @IsOptional()
  @IsEnum(['available', 'occupied', 'reserved'])
  status?: 'available' | 'occupied' | 'reserved';

  @IsOptional()
  @IsString()
  section?: string;

  @IsOptional()
  @Type(() => Number)
  x?: number;

  @IsOptional()
  @Type(() => Number)
  y?: number;

  @IsOptional()
  @Type(() => Number)
  width?: number;

  @IsOptional()
  @Type(() => Number)
  height?: number;

  @IsOptional()
  @IsString()
  guestName?: string;

  @IsOptional()
  @IsString()
  orderId?: string;
}
