import { MigrationInterface, QueryRunner } from 'typeorm';

export class UpdateExistingAdmins1737999999999 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Update all existing admin users to have ENTERPRISE tier
    // This ensures they get all features via the backend feature access system
    await queryRunner.query(`
      UPDATE users
      SET "subscriptionTier" = 'enterprise'
      WHERE role = 'admin'
      AND "subscriptionTier" != 'enterprise'
    `);

    console.log('✅ Updated all existing admin users to ENTERPRISE tier');
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Don't downgrade admin subscriptions
    console.log('⚠️  Not downgrading admin subscriptions (no-op)');
  }
}
