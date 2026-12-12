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

export class OpenCashSessionDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  openedByStaffNumber: number;

  @IsString()
  @IsNotEmpty()
  openedByName: string;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  openingAmount: number;
}

export class CloseCashSessionDto {
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  closingAmount: number;
}

export class AddCashTransactionDto {
  @IsEnum(['cash_sale', 'cash_in', 'cash_out'])
  type: 'cash_sale' | 'cash_in' | 'cash_out';

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  amount: number;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  note?: string;

  @IsString()
  @IsNotEmpty()
  staffName: string;

  @IsOptional()
  @IsString()
  orderId?: string;
}
