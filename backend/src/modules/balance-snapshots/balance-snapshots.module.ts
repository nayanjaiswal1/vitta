import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BalanceSnapshotsService } from './balance-snapshots.service';
import { BalanceSnapshotsController } from './balance-snapshots.controller';
import { AccountBalanceSnapshot } from '@database/entities/account-balance-snapshot.entity';
import { Account, Transaction } from '@database/entities';

@Module({
  imports: [TypeOrmModule.forFeature([AccountBalanceSnapshot, Account, Transaction])],
  controllers: [BalanceSnapshotsController],
  providers: [BalanceSnapshotsService],
  exports: [BalanceSnapshotsService],
})
export class BalanceSnapshotsModule {}
