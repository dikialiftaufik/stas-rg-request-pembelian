import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { RabController } from './rab.controller';
import { RabService } from './rab.service';

@Module({
  imports: [AuthModule],
  controllers: [RabController],
  providers: [RabService],
  exports: [RabService],
})
export class RabModule {}
