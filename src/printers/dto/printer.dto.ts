import {
  IsBoolean,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';

export class CreatePrinterDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  name: string;

  @IsString()
  @IsNotEmpty()
  ip: string;

  @IsEnum(['receipt', 'kot'])
  type: 'receipt' | 'kot';

  @IsEnum(['58mm', '80mm'])
  paperSize: '58mm' | '80mm';

  @IsOptional()
  @IsBoolean()
  isDefault?: boolean;

  @IsOptional()
  @IsBoolean()
  isConnected?: boolean;
}

export class UpdatePrinterDto {
  @IsOptional()
  @IsString()
  @MaxLength(120)
  name?: string;

  @IsOptional()
  @IsString()
  ip?: string;

  @IsOptional()
  @IsEnum(['receipt', 'kot'])
  type?: 'receipt' | 'kot';

  @IsOptional()
  @IsEnum(['58mm', '80mm'])
  paperSize?: '58mm' | '80mm';

  @IsOptional()
  @IsBoolean()
  isDefault?: boolean;

  @IsOptional()
  @IsBoolean()
  isConnected?: boolean;
}
