import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * `ai_display_name` becomes `name` (the title shown everywhere; falls back to the merchant, then
 * the bank's text), the bank's own text moves from `description` into `metadata.statementText`,
 * and the unused `ai_icon_key` goes. `down()` restores the columns; the icon choice is lost.
 */
export class TransactionNameAndStatementText1790990000000 implements MigrationInterface {
  name = 'TransactionNameAndStatementText1790990000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "transactions" ADD "name" character varying(500)`);
    await queryRunner.query(
      `UPDATE "transactions"
          SET "name" = COALESCE(NULLIF("ai_display_name", ''), NULLIF("merchant_name", ''), "description"),
              "metadata" = COALESCE("metadata", '{}'::jsonb) || jsonb_build_object('statementText', "description")`,
    );
    await queryRunner.query(`ALTER TABLE "transactions" ALTER COLUMN "name" SET NOT NULL`);
    await queryRunner.query(`ALTER TABLE "transactions" DROP COLUMN "description"`);
    await queryRunner.query(`ALTER TABLE "transactions" DROP COLUMN "ai_display_name"`);
    await queryRunner.query(`ALTER TABLE "transactions" DROP COLUMN "ai_icon_key"`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "transactions" ADD "ai_icon_key" character varying(64)`);
    await queryRunner.query(
      `ALTER TABLE "transactions" ADD "ai_display_name" character varying(120)`,
    );
    await queryRunner.query(`ALTER TABLE "transactions" ADD "description" character varying(500)`);
    await queryRunner.query(
      `UPDATE "transactions"
          SET "description" = COALESCE("metadata"->>'statementText', "name"),
              "ai_display_name" = LEFT("name", 120),
              "metadata" = "metadata" - 'statementText'`,
    );
    await queryRunner.query(`ALTER TABLE "transactions" ALTER COLUMN "description" SET NOT NULL`);
    await queryRunner.query(`ALTER TABLE "transactions" DROP COLUMN "name"`);
  }
}
