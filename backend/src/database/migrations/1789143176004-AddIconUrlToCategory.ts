import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddIconUrlToCategory1789143176004 implements MigrationInterface {
  name = 'AddIconUrlToCategory1789143176004';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "categories" ADD "icon_url" text`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "categories" DROP COLUMN "icon_url"`);
  }
}
