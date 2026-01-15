import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddStatementTrackingToTransactions1764385358720 implements MigrationInterface {
  name = 'AddStatementTrackingToTransactions1764385358720';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "public"."IDX_accounts_matchingConfidence"`);
    await queryRunner.query(`ALTER TABLE "transactions" ADD "statementId" character varying`);
    await queryRunner.query(
      `ALTER TABLE "transactions" ADD "isSelfTransfer" boolean NOT NULL DEFAULT false`,
    );
    await queryRunner.query(
      `ALTER TABLE "transactions" ADD "linkedTransactionId" character varying`,
    );
    await queryRunner.query(
      `ALTER TABLE "bank_statement_training_data" ADD "extendedMetadata" jsonb`,
    );
    await queryRunner.query(
      `ALTER TABLE "accounts" ALTER COLUMN "matchingConfidence" SET NOT NULL`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "accounts" ALTER COLUMN "matchingConfidence" DROP NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "bank_statement_training_data" DROP COLUMN "extendedMetadata"`,
    );
    await queryRunner.query(`ALTER TABLE "transactions" DROP COLUMN "linkedTransactionId"`);
    await queryRunner.query(`ALTER TABLE "transactions" DROP COLUMN "isSelfTransfer"`);
    await queryRunner.query(`ALTER TABLE "transactions" DROP COLUMN "statementId"`);
    await queryRunner.query(
      `CREATE INDEX "IDX_accounts_matchingConfidence" ON "accounts" ("matchingConfidence") `,
    );
  }
}
