import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Adds the global default expense category "Family Support" (money sent to family that is not
 * paid back) for databases seeded before it joined `default-categories.seed.ts`.
 */
export class AddFamilySupportCategory1791000000000 implements MigrationInterface {
  name = 'AddFamilySupportCategory1791000000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `INSERT INTO "categories" ("version", "name", "kind", "icon", "color", "is_default", "description")
       SELECT 1, 'Family Support', 'expense', 'HandHeart', '#F97316', true, 'Money sent to family that is not paid back'
        WHERE EXISTS (SELECT 1 FROM "categories" WHERE "is_default" AND "user_id" IS NULL)
          AND NOT EXISTS (
            SELECT 1 FROM "categories"
             WHERE "name" = 'Family Support' AND "is_default" AND "user_id" IS NULL AND "parent_id" IS NULL
          )`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DELETE FROM "categories"
        WHERE "name" = 'Family Support' AND "is_default" AND "user_id" IS NULL AND "parent_id" IS NULL
          AND NOT EXISTS (SELECT 1 FROM "transactions" t WHERE t."category_id" = "categories"."id")`,
    );
  }
}
