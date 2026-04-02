import { MigrationInterface, QueryRunner } from 'typeorm';

export class ApiToken1741596000000 implements MigrationInterface {
  name = 'ApiToken1741596000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`CREATE TYPE "public"."api_tokens_scopes_enum" AS ARRAY`);
    await queryRunner.query(`
      CREATE TABLE "api_tokens" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "name" character varying NOT NULL,
        "token" character varying NOT NULL,
        "scopes" text array NOT NULL,
        "userId" uuid NOT NULL,
        "expiresAt" TIMESTAMP,
        "isActive" boolean NOT NULL DEFAULT true,
        "lastUsedAt" text,
        "lastUsedIp" character varying,
        "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "UQ_api_tokens_token" UNIQUE ("token"),
        CONSTRAINT "FK_api_tokens_user" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE NO ACTION
      )
    `);
    await queryRunner.query(`CREATE INDEX "IDX_api_tokens_userId" ON "api_tokens" ("userId")`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "IDX_api_tokens_userId"`);
    await queryRunner.query(`DROP TABLE "api_tokens"`);
    await queryRunner.query(`DROP TYPE "public"."api_tokens_scopes_enum"`);
  }
}
