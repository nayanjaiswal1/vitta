'use strict';
Object.defineProperty(exports, '__esModule', { value: true });
exports.AddSettlementTransactionType1791030000000 = void 0;
class AddSettlementTransactionType1791030000000 {
  constructor() {
    this.name = 'AddSettlementTransactionType1791030000000';
  }
  async up(queryRunner) {
    await queryRunner.query(
      `ALTER TYPE "public"."transaction_type" ADD VALUE IF NOT EXISTS 'settlement'`,
    );
    await queryRunner.query(
      `ALTER TABLE "transactions" DROP CONSTRAINT IF EXISTS "ck_transactions__r5tp37"`,
    );
    await queryRunner.query(
      `ALTER TABLE "transactions" ADD CONSTRAINT "ck_transactions__3uv67y" CHECK ("amount" >= 0 OR "type"::text IN ('expense', 'settlement'))`,
    );
  }
  async down(queryRunner) {
    await queryRunner.query(`ALTER TABLE "transactions" DROP CONSTRAINT "ck_transactions__3uv67y"`);
    await queryRunner.query(
      `UPDATE "transactions" SET "type" = 'expense' WHERE "type"::text = 'settlement'`,
    );
    await queryRunner.query(
      `ALTER TABLE "transactions" ADD CONSTRAINT "ck_transactions__r5tp37" CHECK ("amount" >= 0 OR "type" = 'expense')`,
    );
  }
}
exports.AddSettlementTransactionType1791030000000 = AddSettlementTransactionType1791030000000;
