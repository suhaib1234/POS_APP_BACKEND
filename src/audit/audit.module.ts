import { Global, Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { OrderAuditService } from './order-audit.service';
import { OrderAudit, OrderAuditSchema } from './schemas/order-audit.schema';

@Global()
@Module({
  imports: [
    MongooseModule.forFeature([
      { name: OrderAudit.name, schema: OrderAuditSchema },
    ]),
  ],
  providers: [OrderAuditService],
  exports: [OrderAuditService, MongooseModule],
})
export class AuditModule {}
