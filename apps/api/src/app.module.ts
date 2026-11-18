import path from 'node:path';
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { validateEnv } from './config/env.schema';
import { AuthModule } from './modules/auth/auth.module';
import { HealthModule } from './modules/health/health.module';
import { PurchaseRequestsModule } from './modules/purchase-requests/purchase-requests.module';
import { ResearchTypesModule } from './modules/research-types/research-types.module';
import { RabModule } from './modules/rab/rab.module';
import { UsersModule } from './modules/users/users.module';
import { PrismaModule } from './prisma/prisma.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: [path.resolve(__dirname, '..', '.env'), '.env'],
      validate: validateEnv,
    }),
    PrismaModule,
    HealthModule,
    AuthModule,
    ResearchTypesModule,
    UsersModule,
    PurchaseRequestsModule,
    RabModule,
  ],
})
export class AppModule {}
