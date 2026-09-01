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
Object.defineProperty(exports, "__esModule", { value: true });
exports.PromoCodeService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const entities_1 = require("../../database/entities");
const PromoCodeType = entities_1.PromoCodeKind;
let PromoCodeService = class PromoCodeService {
    constructor(promoCodeRepository, promoCodeUsageRepository) {
        this.promoCodeRepository = promoCodeRepository;
        this.promoCodeUsageRepository = promoCodeUsageRepository;
    }
    async validatePromoCode(dto) {
        const promoCode = await this.promoCodeRepository.findOne({
            where: { code: dto.code.toUpperCase() },
        });
        if (!promoCode) {
            return { isValid: false, error: 'Invalid promo code' };
        }
        if (promoCode.status !== entities_1.PromoCodeStatus.ACTIVE) {
            return { isValid: false, error: 'Promo code is not active' };
        }
        const now = new Date();
        if (promoCode.validFrom && promoCode.validFrom > now) {
            return { isValid: false, error: 'Promo code is not yet valid' };
        }
        if (promoCode.validUntil && promoCode.validUntil < now) {
            return { isValid: false, error: 'Promo code has expired' };
        }
        if (promoCode.maxUses && promoCode.currentUses >= promoCode.maxUses) {
            return { isValid: false, error: 'Promo code has reached maximum uses' };
        }
        if (promoCode.minimumPurchaseAmount && dto.amount < promoCode.minimumPurchaseAmount) {
            return {
                isValid: false,
                error: `Minimum purchase amount is $${promoCode.minimumPurchaseAmount}`,
            };
        }
        if (promoCode.applicableTiers && promoCode.applicableTiers.length > 0 && dto.subscriptionTier) {
            if (!promoCode.applicableTiers.includes(dto.subscriptionTier)) {
                return {
                    isValid: false,
                    error: 'Promo code is not applicable to this subscription tier',
                };
            }
        }
        if (promoCode.maxUsesPerUser) {
            const userUsageCount = await this.promoCodeUsageRepository.count({
                where: { promoCodeId: promoCode.id, userId: dto.userId },
            });
            if (userUsageCount >= promoCode.maxUsesPerUser) {
                return {
                    isValid: false,
                    error: 'You have already used this promo code the maximum number of times',
                };
            }
        }
        let discountAmount = 0;
        if (promoCode.kind === PromoCodeType.PERCENTAGE) {
            discountAmount = (dto.amount * Number(promoCode.discountValue)) / 100;
        }
        else if (promoCode.kind === PromoCodeType.FIXED_AMOUNT) {
            discountAmount = Math.min(Number(promoCode.discountValue), dto.amount);
        }
        else if (promoCode.kind === PromoCodeType.FREE_TRIAL) {
            discountAmount = 0;
        }
        const finalAmount = Math.max(0, dto.amount - discountAmount);
        return {
            isValid: true,
            promoCode,
            discountAmount,
            finalAmount,
        };
    }
    async applyPromoCode(dto, metadata) {
        const validation = await this.validatePromoCode(dto);
        if (!validation.isValid) {
            throw new common_1.BadRequestException(validation.error);
        }
        const usage = this.promoCodeUsageRepository.create({
            promoCodeId: validation.promoCode.id,
            userId: dto.userId,
            discountApplied: validation.discountAmount,
            originalAmount: dto.amount,
            finalAmount: validation.finalAmount,
            metadata,
        });
        await this.promoCodeUsageRepository.save(usage);
        await this.promoCodeRepository.increment({ id: validation.promoCode.id }, 'currentUses', 1);
        const updatedPromoCode = await this.promoCodeRepository.findOne({
            where: { id: validation.promoCode.id },
        });
        if (updatedPromoCode.maxUses && updatedPromoCode.currentUses >= updatedPromoCode.maxUses) {
            await this.promoCodeRepository.update({ id: validation.promoCode.id }, { status: entities_1.PromoCodeStatus.USED_UP });
        }
        return usage;
    }
    async createPromoCode(data) {
        const promoCode = this.promoCodeRepository.create({
            ...data,
            code: data.code.toUpperCase(),
            status: entities_1.PromoCodeStatus.ACTIVE,
            currentUses: 0,
        });
        return this.promoCodeRepository.save(promoCode);
    }
    async getAllPromoCodes() {
        return this.promoCodeRepository.find({
            order: { createdAt: 'DESC' },
        });
    }
    async disablePromoCode(id) {
        const promoCode = await this.promoCodeRepository.findOne({ where: { id } });
        if (!promoCode) {
            throw new common_1.NotFoundException('Promo code not found');
        }
        promoCode.status = entities_1.PromoCodeStatus.DISABLED;
        return this.promoCodeRepository.save(promoCode);
    }
    async getPromoCodeStats(id) {
        const promoCode = await this.promoCodeRepository.findOne({ where: { id } });
        if (!promoCode) {
            throw new common_1.NotFoundException('Promo code not found');
        }
        const usages = await this.promoCodeUsageRepository.find({
            where: { promoCodeId: id },
            relations: ['user'],
            order: { createdAt: 'DESC' },
        });
        const totalDiscountGiven = usages.reduce((sum, usage) => sum + Number(usage.discountApplied), 0);
        const totalRevenue = usages.reduce((sum, usage) => sum + Number(usage.finalAmount), 0);
        return {
            promoCode,
            usages,
            stats: {
                totalUses: usages.length,
                totalDiscountGiven,
                totalRevenue,
                averageDiscount: usages.length > 0 ? totalDiscountGiven / usages.length : 0,
            },
        };
    }
};
exports.PromoCodeService = PromoCodeService;
exports.PromoCodeService = PromoCodeService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(entities_1.PromoCode)),
    __param(1, (0, typeorm_1.InjectRepository)(entities_1.PromoCodeUsage)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository])
], PromoCodeService);
//# sourceMappingURL=promo-code.service.js.map