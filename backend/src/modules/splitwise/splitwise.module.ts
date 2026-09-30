import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BullModule } from '@nestjs/bull';
import {
  Category,
  LedgerEntry,
  LedgerGroup,
  LedgerGroupMember,
  OAuthConnection,
  User,
} from '@database/entities';
import { GroupsModule } from '@modules/groups/groups.module';
import { SplitwiseController } from './splitwise.controller';
import { SplitwiseService } from './splitwise.service';
import { SplitwiseSyncService } from './splitwise-sync.service';
import { SplitwiseClient } from './splitwise.client';
import { SplitwiseCronService } from './splitwise-cron.service';
import { SplitwiseSyncProcessor } from './processors/splitwise-sync.processor';

@Module({
  imports: [
    ConfigModule,
    TypeOrmModule.forFeature([
      OAuthConnection,
      LedgerGroup,
      LedgerGroupMember,
      LedgerEntry,
      Category,
      User,
    ]),
    JwtModule.registerAsync({
      imports: [ConfigModule],
      useFactory: (configService: ConfigService) => ({
        secret: configService.get<string>('jwt.secret'),
      }),
      inject: [ConfigService],
    }),
    BullModule.registerQueue({
      name: 'splitwise',
      defaultJobOptions: {
        attempts: 3,
        backoff: { type: 'exponential', delay: 5000 },
        removeOnComplete: { age: 3600, count: 100 },
        removeOnFail: { age: 86400 },
      },
      limiter: {
        // Splitwise's own rate limit is generous, but this keeps a burst of manual "sync now"
        // clicks (or the 30-minute cron firing for many users) from hammering it at once.
        max: 30,
        duration: 60000,
      },
    }),
    GroupsModule,
  ],
  controllers: [SplitwiseController],
  providers: [
    SplitwiseService,
    SplitwiseSyncService,
    SplitwiseClient,
    SplitwiseCronService,
    SplitwiseSyncProcessor,
  ],
  exports: [SplitwiseService],
})
export class SplitwiseModule {}
