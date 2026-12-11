import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * When the session's refresh token was last rotated. A refresh that arrives with the token one
 * version back within a few seconds of this (lost response, two tabs at once) is a race, not theft.
 */
export class AddSessionRotatedAt1791050000000 implements MigrationInterface {
  name = 'AddSessionRotatedAt1791050000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "sessions" ADD COLUMN IF NOT EXISTS "rotated_at" timestamptz`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "sessions" DROP COLUMN IF EXISTS "rotated_at"`);
  }
}
