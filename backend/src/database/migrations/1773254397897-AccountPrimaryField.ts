import { MigrationInterface, QueryRunner } from 'typeorm';

export class AccountPrimaryField1773254397897 implements MigrationInterface {
  name = 'AccountPrimaryField1773254397897';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "accounts" ADD "isPrimary" boolean NOT NULL DEFAULT false`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "accounts" DROP COLUMN "isPrimary"`);
  }
}
