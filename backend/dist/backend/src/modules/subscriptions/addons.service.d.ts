import { Repository } from 'typeorm';
import { Addon, AddonKind, AddonCatalog, User } from '@database/entities';
import { StripeService } from '../payments/stripe.service';
export interface PurchaseAddonDto {
    addonId: string;
    quantity?: number;
    paymentMethodId?: string;
}
export interface CreateAddonDto {
    name: string;
    description?: string;
    kind: AddonKind;
    price: number;
    quantity?: number;
    unit?: string;
    isRecurring?: boolean;
    validityDays?: number;
}
export declare class AddonsService {
    private addonRepository;
    private addonCatalogRepository;
    private userRepository;
    private stripeService;
    private readonly logger;
    constructor(addonRepository: Repository<Addon>, addonCatalogRepository: Repository<AddonCatalog>, userRepository: Repository<User>, stripeService: StripeService);
    getAvailableAddons(): Promise<AddonCatalog[]>;
    getUserAddons(userId: string): Promise<Addon[]>;
    purchaseAddon(userId: string, dto: PurchaseAddonDto): Promise<Addon>;
    cancelAddon(userId: string, addonId: string): Promise<Addon>;
    getEffectiveLimits(userId: string, baseLimits: any): Promise<any>;
    updateExpiredAddons(): Promise<void>;
}
