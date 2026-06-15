import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AdminService } from './admin.service';
import { AdminDashboardService } from './admin-dashboard.service';
import { AdminController } from './admin.controller';
import { FeatureFlagsAdminController } from './feature-flags-admin.controller';
import { User, Transaction, Budget, Account, AuditLog, Subscription } from '@database/entities';

@Module({
  imports: [
    TypeOrmModule.forFeature([User, Transaction, Budget, Account, AuditLog, Subscription]),
  ],
  controllers: [AdminController, FeatureFlagsAdminController],
  providers: [AdminService, AdminDashboardService],
  exports: [AdminService, AdminDashboardService],
})
export class AdminModule {}
