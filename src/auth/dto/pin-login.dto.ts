import { Type } from 'class-transformer';
import {
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Length,
  Min,
} from 'class-validator';

export class PinLoginDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  staffId: number;

  @IsString()
  @IsNotEmpty()
  @Length(4, 4)
  pin: string;

  /** Required when Cashier/Manager clocks in */
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  openingAmount?: number;

  /** Required when Cashier/Manager clocks out */
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  closingAmount?: number;
}
