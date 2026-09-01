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
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
var AddonsService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.AddonsService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const entities_1 = require("../../database/entities");
const stripe_service_1 = require("../payments/stripe.service");
let AddonsService = AddonsService_1 = class AddonsService {
    constructor(addonRepository, addonCatalogRepository, userRepository, stripeService) {
        this.addonRepository = addonRepository;
        this.addonCatalogRepository = addonCatalogRepository;
        this.userRepository = userRepository;
        this.stripeService = stripeService;
        this.logger = new common_1.Logger(AddonsService_1.name);
    }
    async getAvailableAddons() {
        return this.addonCatalogRepository.find({
            order: { sortOrder: 'ASC', createdAt: 'DESC' },
        });
    }
    async getUserAddons(userId) {
        return this.addonRepository.find({
            where: { userId, status: entities_1.AddonStatus.ACTIVE },
            order: { createdAt: 'DESC' },
        });
    }
    async purchaseAddon(userId, dto) {
        const user = await this.userRepository.findOne({ where: { id: userId } });
        if (!user)
            throw new common_1.NotFoundException('User not found');
        const addonDetails = await this.addonCatalogRepository.findOne({
            where: { id: dto.addonId },
        });
        if (!addonDetails)
            throw new common_1.NotFoundException('Addon not found');
        try {
            let stripeCustomerId = user.stripeCustomerId;
            if (!stripeCustomerId) {
                const customer = await this.stripeService.createCustomer({
                    email: user.email,
                    name: `${user.firstName} ${user.lastName}`,
                    metadata: { userId: user.id },
                });
                stripeCustomerId = customer.id;
                user.stripeCustomerId = stripeCustomerId;
                await this.userRepository.save(user);
            }
            const now = new Date();
            const validUntil = new Date();
            validUntil.setMonth(validUntil.getMonth() + 1);
            const addon = this.addonRepository.create({
                userId,
                catalogId: dto.addonId,
                name: addonDetails.name,
                kind: addonDetails.kind,
                status: entities_1.AddonStatus.ACTIVE,
                price: addonDetails.price,
                currency: 'USD',
                isRecurring: addonDetails.isRecurring,
                quantity: dto.quantity ?? addonDetails.quantity,
                unit: addonDetails.unit,
                validFrom: now,
                validUntil,
                purchasedAt: now,
                metadata: { addonCatalogId: dto.addonId },
            });
            const savedAddon = await this.addonRepository.save(addon);
            const paymentIntent = await this.stripeService.createPaymentIntent({
                amount: Math.round(Number(addonDetails.price) * 100),
                currency: 'usd',
                customer: stripeCustomerId,
                paymentMethod: dto.paymentMethodId,
                metadata: { addonId: savedAddon.id, userId, addonCatalogId: dto.addonId },
                description: `Purchase of ${addonDetails.name} addon`,
                confirm: !!dto.paymentMethodId,
            });
            if (paymentIntent.status === 'succeeded') {
                savedAddon.status = entities_1.AddonStatus.ACTIVE;
                savedAddon.purchasedAt = new Date();
                await this.addonRepository.save(savedAddon);
            }
            else if (paymentIntent.status !== 'requires_action' &&
                paymentIntent.status !== 'requires_payment_method') {
                await this.addonRepository.remove(savedAddon);
                throw new common_1.BadRequestException(`Payment failed with status: ${paymentIntent.status}`);
            }
            return savedAddon;
        }
        catch (error) {
            this.logger.error(`Failed to purchase addon for user ${userId}`, error.stack);
            throw new common_1.BadRequestException(`Failed to purchase addon: ${error.message || 'Unknown error'}`);
        }
    }
    async cancelAddon(userId, addonId) {
        const addon = await this.addonRepository.findOne({ where: { id: addonId, userId } });
        if (!addon)
            throw new common_1.NotFoundException('Addon not found');
        if (addon.status === entities_1.AddonStatus.CANCELED)
            throw new common_1.BadRequestException('Addon is already canceled');
        addon.status = entities_1.AddonStatus.CANCELED;
        addon.canceledAt = new Date();
        return this.addonRepository.save(addon);
    }
    async getEffectiveLimits(userId, baseLimits) {
        const addons = await this.getUserAddons(userId);
        const effectiveLimits = { ...baseLimits };
        for (const addon of addons) {
            if (addon.status !== entities_1.AddonStatus.ACTIVE)
                continue;
            switch (addon.kind) {
                case entities_1.AddonKind.EXTRA_STORAGE:
                    if (effectiveLimits.maxStorageGB !== null &&
                        typeof effectiveLimits.maxStorageGB === 'number') {
                        effectiveLimits.maxStorageGB += addon.quantity ?? 0;
                    }
                    break;
                case entities_1.AddonKind.EXTRA_TRANSACTIONS:
                    if (effectiveLimits.maxTransactionsPerMonth !== null &&
                        typeof effectiveLimits.maxTransactionsPerMonth === 'number') {
                        effectiveLimits.maxTransactionsPerMonth += addon.quantity ?? 0;
                    }
                    break;
                case entities_1.AddonKind.EXTRA_API_CALLS:
                    if (effectiveLimits.maxApiCallsPerMonth !== null &&
                        typeof effectiveLimits.maxApiCallsPerMonth === 'number') {
                        effectiveLimits.maxApiCallsPerMonth += addon.quantity ?? 0;
                    }
                    break;
                case entities_1.AddonKind.EXTRA_USERS:
                    if (typeof effectiveLimits.maxUsers === 'number') {
                        effectiveLimits.maxUsers += addon.quantity ?? 0;
                    }
                    break;
                case entities_1.AddonKind.EXTRA_REPORTS:
                    effectiveLimits.maxReportsPerMonth = null;
                    break;
            }
        }
        return effectiveLimits;
    }
    async updateExpiredAddons() {
        const now = new Date();
        const expiredAddons = await this.addonRepository.find({
            where: { status: entities_1.AddonStatus.ACTIVE },
        });
        for (const addon of expiredAddons) {
            if (addon.validUntil && addon.validUntil < now) {
                addon.status = entities_1.AddonStatus.EXPIRED;
                await this.addonRepository.save(addon);
            }
        }
    }
};
exports.AddonsService = AddonsService;
exports.AddonsService = AddonsService = AddonsService_1 = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(entities_1.Addon)),
    __param(1, (0, typeorm_1.InjectRepository)(entities_1.AddonCatalog)),
    __param(2, (0, typeorm_1.InjectRepository)(entities_1.User)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        stripe_service_1.StripeService])
], AddonsService);
//# sourceMappingURL=addons.service.js.map