import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Printer, PrinterSchema } from './schemas/printer.schema';
import { PrintersController } from './printers.controller';
import { PrintersService } from './printers.service';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: Printer.name, schema: PrinterSchema }]),
  ],
  controllers: [PrintersController],
  providers: [PrintersService],
})
export class PrintersModule {}
