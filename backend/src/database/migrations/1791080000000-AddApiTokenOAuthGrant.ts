import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * OAuth-issued MCP tokens get their grant, client and kind as columns instead of being parsed
 * out of the token name. Existing rows named `<app> · mcp:<clientId>:<kind>` are backfilled, one
 * grant per (user, client), and their name is cut back to the app label.
 */
export class AddApiTokenOAuthGrant1791080000000 implements MigrationInterface {
  name = 'AddApiTokenOAuthGrant1791080000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "api_tokens"
        ADD COLUMN IF NOT EXISTS "oauth_client_id" varchar(64),
        ADD COLUMN IF NOT EXISTS "oauth_grant_id" uuid,
        ADD COLUMN IF NOT EXISTS "oauth_kind" varchar(10)
    `);
    await queryRunner.query(`
      UPDATE "api_tokens" SET
        "oauth_client_id" = substring("name" from ' · mcp:(.+):(?:access|refresh)$'),
        "oauth_kind" = substring("name" from ':(access|refresh)$'),
        "oauth_grant_id" = md5("user_id"::text || ':' || substring("name" from ' · mcp:(.+):(?:access|refresh)$'))::uuid,
        "name" = regexp_replace("name", ' · mcp:.+:(access|refresh)$', '')
      WHERE "name" ~ ' · mcp:.+:(access|refresh)$' AND "oauth_kind" IS NULL
    `);
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_api_tokens_oauth_grant_id" ON "api_tokens" ("oauth_grant_id")`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_api_tokens_oauth_grant_id"`);
    await queryRunner.query(`
      UPDATE "api_tokens" SET "name" = left("name" || ' · mcp:' || "oauth_client_id" || ':' || "oauth_kind", 200)
      WHERE "oauth_kind" IS NOT NULL
    `);
    await queryRunner.query(`
      ALTER TABLE "api_tokens"
        DROP COLUMN IF EXISTS "oauth_kind",
        DROP COLUMN IF EXISTS "oauth_grant_id",
        DROP COLUMN IF EXISTS "oauth_client_id"
    `);
  }
}
