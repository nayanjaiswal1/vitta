"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.seedSubscriptionPlans = seedSubscriptionPlans;
const subscription_plan_entity_1 = require("../entities/subscription-plan.entity");
const subscription_config_1 = require("../../common/config/subscription-config");
async function seedSubscriptionPlans(dataSource) {
    const planRepository = dataSource.getRepository(subscription_plan_entity_1.SubscriptionPlan);
    const existingPlans = await planRepository.count();
    if (existingPlans > 0) {
        console.log('Subscription plans already seeded. Skipping...');
        return;
    }
    const plans = [
        {
            tier: subscription_config_1.SubscriptionTier.FREE,
            name: 'Free',
            description: 'Perfect for getting started with personal finance tracking',
            monthlyPrice: 0,
            yearlyPrice: 0,
            currency: 'USD',
            limits: (0, subscription_config_1.getTierLimits)(subscription_config_1.SubscriptionTier.FREE),
            features: (0, subscription_config_1.getTierFeatures)(subscription_config_1.SubscriptionTier.FREE),
            isActive: true,
            isPopular: false,
            sortOrder: 1,
        },
        {
            tier: subscription_config_1.SubscriptionTier.BASIC,
            name: 'Basic',
            description: 'Ideal for individuals serious about managing their finances',
            monthlyPrice: 9.99,
            yearlyPrice: 99.0,
            currency: 'USD',
            limits: (0, subscription_config_1.getTierLimits)(subscription_config_1.SubscriptionTier.BASIC),
            features: (0, subscription_config_1.getTierFeatures)(subscription_config_1.SubscriptionTier.BASIC),
            isActive: true,
            isPopular: true,
            sortOrder: 2,
        },
        {
            tier: subscription_config_1.SubscriptionTier.PREMIUM,
            name: 'Premium',
            description: 'Advanced features for power users and small businesses',
            monthlyPrice: 29.99,
            yearlyPrice: 299.0,
            currency: 'USD',
            limits: (0, subscription_config_1.getTierLimits)(subscription_config_1.SubscriptionTier.PREMIUM),
            features: (0, subscription_config_1.getTierFeatures)(subscription_config_1.SubscriptionTier.PREMIUM),
            isActive: true,
            isPopular: false,
            sortOrder: 3,
        },
        {
            tier: subscription_config_1.SubscriptionTier.ENTERPRISE,
            name: 'Enterprise',
            description: 'Complete solution for businesses and organizations',
            monthlyPrice: 99.99,
            yearlyPrice: 999.0,
            currency: 'USD',
            limits: (0, subscription_config_1.getTierLimits)(subscription_config_1.SubscriptionTier.ENTERPRISE),
            features: (0, subscription_config_1.getTierFeatures)(subscription_config_1.SubscriptionTier.ENTERPRISE),
            isActive: true,
            isPopular: false,
            sortOrder: 4,
        },
    ];
    console.log('Seeding subscription plans...');
    for (const planData of plans) {
        const plan = (await planRepository.save(planRepository.create(planData)));
        console.log(`✓ Created ${plan.name} plan with ${plan.features.length} features`);
    }
    console.log('✓ Subscription plans seeded successfully!');
}
//# sourceMappingURL=subscription-plans.seed.js.map