import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuditService } from './audit.service';
import { AuditController } from './audit.controller';
import { SeedAuditLogsController } from './seed-audit-logs.controller';
import { AuditLog } from '@database/entities/audit-log.entity';

@Module({
  imports: [TypeOrmModule.forFeature([AuditLog])],
  controllers: [AuditController, SeedAuditLogsController],
  providers: [AuditService],
  exports: [AuditService],
})
export class AuditModule {}
