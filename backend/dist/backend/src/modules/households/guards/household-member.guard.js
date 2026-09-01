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
exports.HouseholdMemberGuard = void 0;
const common_1 = require("@nestjs/common");
const membership_service_1 = require("../services/membership.service");
const household_membership_entity_1 = require("../entities/household-membership.entity");
let HouseholdMemberGuard = class HouseholdMemberGuard {
    constructor(membershipService) {
        this.membershipService = membershipService;
    }
    async canActivate(context) {
        const request = context.switchToHttp().getRequest();
        const userId = request.user?.id;
        const householdId = request.params.householdId || request.body?.householdId;
        if (!userId) {
            throw new common_1.ForbiddenException('User not authenticated');
        }
        if (!householdId) {
            throw new common_1.ForbiddenException('Household ID not provided');
        }
        const membership = await this.membershipService.getMembership(householdId, userId);
        if (!membership) {
            throw new common_1.NotFoundException('Membership not found or you are not a member of this household');
        }
        if (membership.status !== household_membership_entity_1.MembershipStatus.ACTIVE) {
            throw new common_1.ForbiddenException(`Your membership is ${membership.status.toLowerCase()}. Only active members can access this resource.`);
        }
        request.membership = membership;
        return true;
    }
};
exports.HouseholdMemberGuard = HouseholdMemberGuard;
exports.HouseholdMemberGuard = HouseholdMemberGuard = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [membership_service_1.MembershipService])
], HouseholdMemberGuard);
//# sourceMappingURL=household-member.guard.js.map