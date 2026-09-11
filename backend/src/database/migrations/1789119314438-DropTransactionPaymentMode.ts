import { MigrationInterface, QueryRunner } from 'typeorm';

export class DropTransactionPaymentMode1789119314438 implements MigrationInterface {
  name = 'DropTransactionPaymentMode1789119314438';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "transactions" DROP COLUMN "payment_mode"`);
    await queryRunner.query(`DROP TYPE "public"."payment_mode"`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "public"."payment_mode" AS ENUM('cash', 'card', 'bank_transfer', 'check', 'digital_wallet', 'other')`,
    );
    await queryRunner.query(
      `ALTER TABLE "transactions" ADD "payment_mode" "public"."payment_mode" NOT NULL DEFAULT 'other'`,
    );
  }
}
