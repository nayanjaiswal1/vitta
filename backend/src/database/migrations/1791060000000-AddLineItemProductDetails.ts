import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * What the AI says about each purchased item: a stable product name (groups the same thing
 * bought at different places), its pack size, an icon, and whether it is bought again and again.
 */
export class AddLineItemProductDetails1791060000000 implements MigrationInterface {
  name = 'AddLineItemProductDetails1791060000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "transaction_line_items"
        ADD COLUMN IF NOT EXISTS "product" varchar(200),
        ADD COLUMN IF NOT EXISTS "unit" varchar(40),
        ADD COLUMN IF NOT EXISTS "icon" varchar(40),
        ADD COLUMN IF NOT EXISTS "repeat" varchar(10)
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "transaction_line_items"
        DROP COLUMN IF EXISTS "product",
        DROP COLUMN IF EXISTS "unit",
        DROP COLUMN IF EXISTS "icon",
        DROP COLUMN IF EXISTS "repeat"
    `);
  }
}
