"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const core_1 = require("@nestjs/core");
const app_module_1 = require("../app.module");
const typeorm_1 = require("typeorm");
const entities_1 = require("../database/entities");
async function grantPremiumSubscription() {
    const email = process.argv[2] || '219388445+nayanjaiswal1@users.noreply.github.com';
    console.log(`\n🚀 Granting premium subscription to ${email}...\n`);
    const app = await core_1.NestFactory.createApplicationContext(app_module_1.AppModule);
    const dataSource = app.get(typeorm_1.DataSource);
    try {
        const userRepository = dataSource.getRepository(entities_1.User);
        const user = await userRepository.findOne({ where: { email } });
        if (!user) {
            console.error(`❌ User with email ${email} not found`);
            await app.close();
            process.exit(1);
        }
        console.log(`✅ Found user: ${user.firstName} ${user.lastName} (${user.email})`);
        const subscriptionRepository = dataSource.getRepository(entities_1.Subscription);
        let subscription = await subscriptionRepository.findOne({
            where: { userId: user.id },
        });
        if (subscription) {
            console.log(`\n📝 Updating existing subscription from ${subscription.tier} to ${entities_1.SubscriptionTier.PREMIUM}...`);
            subscription.tier = entities_1.SubscriptionTier.PREMIUM;
            subscription.status = entities_1.SubscriptionStatus.ACTIVE;
            subscription.currentPeriodStart = new Date();
            subscription.currentPeriodEnd = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000);
        }
        else {
            console.log(`\n📝 Creating new subscription with ${entities_1.SubscriptionTier.PREMIUM}...`);
            subscription = subscriptionRepository.create({
                userId: user.id,
                tier: entities_1.SubscriptionTier.PREMIUM,
                status: entities_1.SubscriptionStatus.ACTIVE,
                currentPeriodStart: new Date(),
                currentPeriodEnd: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000),
            });
        }
        await subscriptionRepository.save(subscription);
        console.log(`\n✅ Successfully granted ${entities_1.SubscriptionTier.PREMIUM} subscription to ${email}`);
        console.log(`\n📊 Subscription Details:`);
        console.log(`   - Tier: ${subscription.tier}`);
        console.log(`   - Status: ${subscription.status}`);
        console.log(`   - Period Start: ${subscription.currentPeriodStart.toISOString()}`);
        console.log(`   - Period End: ${subscription.currentPeriodEnd.toISOString()}`);
        console.log(`\n✨ Done! User ${email} now has access to all premium features.\n`);
    }
    catch (error) {
        console.error('\n❌ Error granting subscription:', error);
        throw error;
    }
    finally {
        await app.close();
    }
}
grantPremiumSubscription()
    .then(() => process.exit(0))
    .catch((error) => {
    console.error(error);
    process.exit(1);
});
//# sourceMappingURL=grant-all-plans.js.map