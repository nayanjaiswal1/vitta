"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.HouseholdAdminGuard = void 0;
const common_1 = require("@nestjs/common");
const household_member_guard_1 = require("./household-member.guard");
const membership_service_1 = require("../services/membership.service");
const household_membership_entity_1 = require("../entities/household-membership.entity");
let HouseholdAdminGuard = class HouseholdAdminGuard extends household_member_guard_1.HouseholdMemberGuard {
    constructor(membershipService) {
        super(membershipService);
    }
    async canActivate(context) {
        await super.canActivate(context);
        const request = context.switchToHttp().getRequest();
        const membership = request.membership;
        if (membership.role !== household_membership_entity_1.HouseholdRole.OWNER && membership.role !== household_membership_entity_1.HouseholdRole.CO_ADMIN) {
            throw new common_1.ForbiddenException('Only household owners and co-admins can perform this action');
        }
        return true;
    }
};
exports.HouseholdAdminGuard = HouseholdAdminGuard;
exports.HouseholdAdminGuard = HouseholdAdminGuard = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [membership_service_1.MembershipService])
], HouseholdAdminGuard);
//# sourceMappingURL=household-admin.guard.js.map