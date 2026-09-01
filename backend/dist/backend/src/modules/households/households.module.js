"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.HouseholdsModule = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const event_emitter_1 = require("@nestjs/event-emitter");
const cache_manager_1 = require("@nestjs/cache-manager");
const household_entity_1 = require("./entities/household.entity");
const household_membership_entity_1 = require("./entities/household-membership.entity");
const household_account_entity_1 = require("./entities/household-account.entity");
const transaction_privacy_rule_entity_1 = require("./entities/transaction-privacy-rule.entity");
const spending_limit_entity_1 = require("./entities/spending-limit.entity");
const allowance_entity_1 = require("./entities/allowance.entity");
const household_invitation_entity_1 = require("./entities/household-invitation.entity");
const user_entity_1 = require("../../database/entities/user.entity");
const transaction_entity_1 = require("../../database/entities/transaction.entity");
const household_service_1 = require("./services/household.service");
const membership_service_1 = require("./services/membership.service");
const invitation_service_1 = require("./services/invitation.service");
const privacy_service_1 = require("./services/privacy.service");
const spending_limit_service_1 = require("./services/spending-limit.service");
const allowance_service_1 = require("./services/allowance.service");
const redis_lock_service_1 = require("../../common/services/redis-lock.service");
const audit_module_1 = require("../audit/audit.module");
const notifications_module_1 = require("../notifications/notifications.module");
const email_module_1 = require("../email/email.module");
const transactions_module_1 = require("../transactions/transactions.module");
const accounts_module_1 = require("../accounts/accounts.module");
const categories_module_1 = require("../categories/categories.module");
const households_controller_1 = require("./controllers/households.controller");
const members_controller_1 = require("./controllers/members.controller");
const invitations_controller_1 = require("./controllers/invitations.controller");
const household_member_guard_1 = require("./guards/household-member.guard");
const household_admin_guard_1 = require("./guards/household-admin.guard");
let HouseholdsModule = class HouseholdsModule {
};
exports.HouseholdsModule = HouseholdsModule;
exports.HouseholdsModule = HouseholdsModule = __decorate([
    (0, common_1.Module)({
        imports: [
            event_emitter_1.EventEmitterModule.forRoot(),
            cache_manager_1.CacheModule.register(),
            typeorm_1.TypeOrmModule.forFeature([
                household_entity_1.Household,
                household_membership_entity_1.HouseholdMembership,
                household_account_entity_1.HouseholdAccount,
                transaction_privacy_rule_entity_1.TransactionPrivacyRule,
                spending_limit_entity_1.SpendingLimit,
                allowance_entity_1.Allowance,
                household_invitation_entity_1.HouseholdInvitation,
                user_entity_1.User,
                transaction_entity_1.Transaction,
            ]),
            audit_module_1.AuditModule,
            notifications_module_1.NotificationsModule,
            email_module_1.EmailModule,
            transactions_module_1.TransactionsModule,
            accounts_module_1.AccountsModule,
            categories_module_1.CategoriesModule,
        ],
        controllers: [households_controller_1.HouseholdsController, members_controller_1.MembersController, invitations_controller_1.InvitationsController],
        providers: [
            household_service_1.HouseholdService,
            membership_service_1.MembershipService,
            invitation_service_1.InvitationService,
            privacy_service_1.PrivacyService,
            spending_limit_service_1.SpendingLimitService,
            allowance_service_1.AllowanceService,
            redis_lock_service_1.RedisLockService,
            household_member_guard_1.HouseholdMemberGuard,
            household_admin_guard_1.HouseholdAdminGuard,
        ],
        exports: [household_service_1.HouseholdService, membership_service_1.MembershipService, privacy_service_1.PrivacyService],
    })
], HouseholdsModule);
//# sourceMappingURL=households.module.js.map