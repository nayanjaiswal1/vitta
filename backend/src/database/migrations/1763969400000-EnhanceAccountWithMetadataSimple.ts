import { MigrationInterface, QueryRunner } from "typeorm";

export class EnhanceAccountWithMetadataSimple1763969400000 implements MigrationInterface {
    public async up(queryRunner: QueryRunner): Promise<void> {
        // Add new columns to accounts table
        await queryRunner.query(`
            ALTER TABLE "accounts"
            ADD COLUMN IF NOT EXISTS "alternateAccountNumbers" text,
            ADD COLUMN IF NOT EXISTS "alternateBankNames" text,
            ADD COLUMN IF NOT EXISTS "statementMetadata" jsonb,
            ADD COLUMN IF NOT EXISTS "matchingKeywords" jsonb,
            ADD COLUMN IF NOT EXISTS "matchingConfidence" integer DEFAULT 100
        `);

        // Create index for matching confidence
        await queryRunner.query(`
            CREATE INDEX IF NOT EXISTS "IDX_accounts_matchingConfidence"
            ON "accounts" ("matchingConfidence")
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        // Drop index
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_accounts_matchingConfidence"`);

        // Drop columns
        await queryRunner.query(`
            ALTER TABLE "accounts"
            DROP COLUMN IF EXISTS "matchingConfidence",
            DROP COLUMN IF EXISTS "matchingKeywords",
            DROP COLUMN IF EXISTS "statementMetadata",
            DROP COLUMN IF EXISTS "alternateBankNames",
            DROP COLUMN IF EXISTS "alternateAccountNumbers"
        `);
    }
}
