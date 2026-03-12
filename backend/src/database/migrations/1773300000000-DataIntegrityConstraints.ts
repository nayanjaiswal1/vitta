import { MigrationInterface, QueryRunner } from 'typeorm';

export class DataIntegrityConstraints1700000000000 implements MigrationInterface {
  name = 'DataIntegrityConstraints1700000000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Task 1: Add Foreign Key Constraints (INTY-01)
    // Note: Most FKs already exist, adding the missing ones for budgets

    // First, change column types from VARCHAR to UUID (table is empty)
    await queryRunner.query(`
      ALTER TABLE "budgets" 
      ALTER COLUMN "categoryId" TYPE UUID USING "categoryId"::UUID
    `);

    await queryRunner.query(`
      ALTER TABLE "budgets" 
      ALTER COLUMN "tagId" TYPE UUID USING "tagId"::UUID
    `);

    await queryRunner.query(`
      ALTER TABLE "budgets" 
      ALTER COLUMN "groupId" TYPE UUID USING "groupId"::UUID
    `);

    // 1.5 Add FK on budgets.categoryId → categories.id
    await queryRunner.query(`
      ALTER TABLE "budgets" 
      ADD CONSTRAINT "FK_budgets_categoryId" 
      FOREIGN KEY ("categoryId") REFERENCES "categories"(id) ON DELETE SET NULL
    `);

    // 1.7 Add FK on budgets.tagId → tags.id (tags table exists but is empty)
    await queryRunner.query(`
      ALTER TABLE "budgets" 
      ADD CONSTRAINT "FK_budgets_tagId" 
      FOREIGN KEY ("tagId") REFERENCES "tags"(id) ON DELETE SET NULL
    `);

    // 1.8 Add FK on budgets.groupId → groups.id (groups table exists but is empty)
    await queryRunner.query(`
      ALTER TABLE "budgets" 
      ADD CONSTRAINT "FK_budgets_groupId" 
      FOREIGN KEY ("groupId") REFERENCES "groups"(id) ON DELETE SET NULL
    `);

    // Task 2: Add Unique Constraints (INTY-02)

    // 2.3 Add unique constraint on accounts.name + userId
    await queryRunner.query(`
      ALTER TABLE "accounts" 
      ADD CONSTRAINT "UQ_accounts_name_userId" 
      UNIQUE ("name", "userId")
    `);

    // 2.4 Add unique constraint on categories.name + userId + parentId
    // Note: Need to handle NULL parentId - use COALESCE for partial unique index
    await queryRunner.query(`
      CREATE UNIQUE INDEX "UQ_categories_name_userId_parentId" 
      ON "categories" ("name", "userId", "parentId") 
      WHERE "parentId" IS NOT NULL
    `);

    // Also add unique constraint for categories without parent (root categories)
    await queryRunner.query(`
      CREATE UNIQUE INDEX "UQ_categories_name_userId_null_parentId" 
      ON "categories" ("name", "userId") 
      WHERE "parentId" IS NULL
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Drop FK constraints
    await queryRunner.query(`ALTER TABLE "budgets" DROP CONSTRAINT "FK_budgets_categoryId"`);
    await queryRunner.query(`ALTER TABLE "budgets" DROP CONSTRAINT "FK_budgets_tagId"`);
    await queryRunner.query(`ALTER TABLE "budgets" DROP CONSTRAINT "FK_budgets_groupId"`);

    // Drop unique constraints
    await queryRunner.query(`ALTER TABLE "accounts" DROP CONSTRAINT "UQ_accounts_name_userId"`);
    await queryRunner.query(`DROP INDEX "UQ_categories_name_userId_parentId"`);
    await queryRunner.query(`DROP INDEX "UQ_categories_name_userId_null_parentId"`);
  }
}
