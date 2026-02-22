import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { CacheModule } from '@nestjs/cache-manager';
import { Household } from './entities/household.entity';
import { HouseholdMembership } from './entities/household-membership.entity';
import { HouseholdAccount } from './entities/household-account.entity';
import { TransactionPrivacyRule } from './entities/transaction-privacy-rule.entity';
import { SpendingLimit } from './entities/spending-limit.entity';
import { Allowance } from './entities/allowance.entity';
import { HouseholdInvitation } from './entities/household-invitation.entity';
import { User } from '@database/entities/user.entity';
import { Transaction } from '@database/entities/transaction.entity';
import { HouseholdService } from './services/household.service';
import { MembershipService } from './services/membership.service';
import { InvitationService } from './services/invitation.service';
import { PrivacyService } from './services/privacy.service';
import { SpendingLimitService } from './services/spending-limit.service';
import { AllowanceService } from './services/allowance.service';
import { RedisLockService } from '@common/services/redis-lock.service';
import { AuditModule } from '@modules/audit/audit.module';
import { NotificationsModule } from '@modules/notifications/notifications.module';
import { EmailModule } from '@modules/email/email.module';
import { TransactionsModule } from '@modules/transactions/transactions.module';
import { AccountsModule } from '@modules/accounts/accounts.module';
import { CategoriesModule } from '@modules/categories/categories.module';
import { HouseholdsController } from './controllers/households.controller';
import { MembersController } from './controllers/members.controller';
import { InvitationsController } from './controllers/invitations.controller';
import { HouseholdMemberGuard } from './guards/household-member.guard';
import { HouseholdAdminGuard } from './guards/household-admin.guard';

@Module({
  imports: [
    EventEmitterModule.forRoot(),
    CacheModule.register(),
    TypeOrmModule.forFeature([
      Household,
      HouseholdMembership,
      HouseholdAccount,
      TransactionPrivacyRule,
      SpendingLimit,
      Allowance,
      HouseholdInvitation,
      User,
      Transaction,
    ]),
    AuditModule,
    NotificationsModule,
    EmailModule,
    TransactionsModule,
    AccountsModule,
    CategoriesModule,
  ],
  controllers: [HouseholdsController, MembersController, InvitationsController],
  providers: [
    HouseholdService,
    MembershipService,
    InvitationService,
    PrivacyService,
    SpendingLimitService,
    AllowanceService,
    RedisLockService,
    HouseholdMemberGuard,
    HouseholdAdminGuard,
  ],
  exports: [HouseholdService, MembershipService, PrivacyService],
})
export class HouseholdsModule {}
