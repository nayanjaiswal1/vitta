import { MigrationInterface, QueryRunner } from 'typeorm';

export class PhoneAuth1739950000000 implements MigrationInterface {
    name = 'PhoneAuth1739950000000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        // Add phone field to users table
        await queryRunner.query(`ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "phone" character varying UNIQUE`);
        await queryRunner.query(`ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "phoneVerified" boolean NOT NULL DEFAULT false`);
        
        // Create phone_verifications table
        await queryRunner.query(`
            CREATE TABLE IF NOT EXISTS "phone_verifications" (
                "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
                "phone" character varying NOT NULL,
                "code" character varying NOT NULL,
                "type" varchar NOT NULL DEFAULT 'verification',
                "verified" boolean NOT NULL DEFAULT false,
                "userId" uuid,
                "expiresAt" TIMESTAMP NOT NULL,
                "createdAt" TIMESTAMP NOT NULL DEFAULT now()
            )
        `);

        // Create indexes
        await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_phone_verifications_phone_type" ON "phone_verifications" ("phone", "type")`);
        await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_phone_verifications_expires" ON "phone_verifications" ("expiresAt")`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        // Drop indexes
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_phone_verifications_expires"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_phone_verifications_phone_type"`);
        
        // Drop phone_verifications table
        await queryRunner.query(`DROP TABLE IF EXISTS "phone_verifications"`);
        
        // Remove phone fields from users
        await queryRunner.query(`ALTER TABLE "users" DROP COLUMN IF EXISTS "phoneVerified"`);
        await queryRunner.query(`ALTER TABLE "users" DROP COLUMN IF EXISTS "phone"`);
    }
}
