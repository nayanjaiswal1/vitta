import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * user_settings.currency is NULL until the user picks one (the app detects it from the browser on
 * first load). It used to default to USD and no screen could change it, so every 'USD' row is that
 * untouched default and is reset so detection runs for it.
 */
export class UserCurrencyUntilChosen1791012368738 implements MigrationInterface {
  name = 'UserCurrencyUntilChosen1791012368738';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "user_settings" ALTER COLUMN "currency" DROP NOT NULL`);
    await queryRunner.query(`ALTER TABLE "user_settings" ALTER COLUMN "currency" DROP DEFAULT`);
    await queryRunner.query(
      `UPDATE "user_settings" SET "currency" = NULL WHERE "currency" = 'USD'`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `UPDATE "user_settings" SET "currency" = 'USD' WHERE "currency" IS NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "user_settings" ALTER COLUMN "currency" SET DEFAULT 'USD'`,
    );
    await queryRunner.query(`ALTER TABLE "user_settings" ALTER COLUMN "currency" SET NOT NULL`);
  }
}
