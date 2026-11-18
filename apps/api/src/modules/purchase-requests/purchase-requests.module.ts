import { PurchaseAnalyticsService } from './purchase-analytics.service';
import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { PurchaseRequestsController } from './purchase-requests.controller';
import { PurchaseRequestsService } from './purchase-requests.service';

@Module({
  imports: [AuthModule],
  controllers: [PurchaseRequestsController],
  providers: [PurchaseRequestsService, PurchaseAnalyticsService],
  exports: [PurchaseRequestsService],
})
export class PurchaseRequestsModule {}
